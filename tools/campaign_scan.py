"""Collect public operator campaign evidence for human review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from hashlib import sha256
from html.parser import HTMLParser
from http.client import HTTPException
import socket
import json
from pathlib import Path
import re
import unicodedata
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zoneinfo import ZoneInfo
from tariff_scan import collect_rates
from campaign_web_directory import ROOT, load_catalog, prioritize, refresh_registry
from campaign_public_feeds import SHELL_CAMPAIGNS, shell_detail, shell_listing, zes_active_pages

CATALOG = load_catalog()
SOURCES = [
    (operator, source['url'], source.get('links'), source.get('inline'))
    for operator, source in CATALOG.items()
]
TERM = re.compile(r'indirim|kampanya|fırsat|avantaj|hediye|\bpuan\b|tl\s*/\s*kwh', re.I)
TERMS = re.compile(r'%\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)*\s*(?:%|TL\s*/\s*kWh|TL|kWh|puan)(?![\w/])',re.I)
VALUE = re.compile(r'%\s*\d|\d\s*%|\d[,.]?\d*\s*(?:tl|kwh|puan)|₺', re.I)
MONTHS = 'ocak şubat mart nisan mayıs haziran temmuz ağustos eylül ekim kasım aralık'.split()
MONTH = r'(?:'+'|'.join(MONTHS)+r')'
DATE = r'(?:\d{1,2}[./]\d{1,2}[./]20\d{2}|\d{1,2}\s+'+MONTH+r'\s+20\d{2})'
PART = r'(?:\d{1,2}(?:\s+'+MONTH+r'(?:\s+20\d{2})?)?|'+DATE+r')'
SEP = r"\s*(?:[–—-]|ile|[’']?(?:dan|den|tan|ten)\s+)\s*"
CLOCK = r'(?:\s+(?:saat\s*)?\d{1,2}[:.]\d{2}(?!\d))?'
RANGE = re.compile(r'(?<![\d./])('+DATE+'|'+PART+')'+CLOCK+SEP+'('+DATE+')('+CLOCK+')', re.I)
END = re.compile(r'('+DATE+r')\s*(?:[’\x27]?\s*(?:a|e|ya|ye)\s+)?kadar', re.I)
VOID = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
HEADINGS = ('h1','h2','h3','h4','h5','h6')
SKIP = {'script','style','noscript','nav','header','footer','aside','svg','template'}
LIMIT = 4_000_000
RATE_LIMITED = set()


def clean(value):
    return ' '.join(unicodedata.normalize('NFKC', value).split())


def fold(value):
    return value.lower().replace('ı','i').replace('i\u0307','i')


def digest(value):
    return sha256(value.encode()).hexdigest()


def day(value, inherit=None):
    value = clean(value).lower()
    try:
        if '.' in value or '/' in value:
            d,m,y = map(int,re.split(r'[./]',value))
        else:
            parts = value.split()
            d = int(parts[0])
            m = MONTHS.index(parts[1]) + 1 if len(parts)>1 else inherit.month
            y = int(parts[2]) if len(parts)>2 else inherit.year
        return date(y,m,d)
    except (ValueError, IndexError, AttributeError):
        return None


def dates(evidence):
    periods = set()
    for match in RANGE.finditer(evidence):
        start_raw, end_raw, end_clock = match.groups()
        end = day(end_raw)
        start = day(start_raw, end)
        if start and end and start <= end and (end-start).days <= 366:
            if clean(end_clock) in ('00.00','00:00','saat 00.00','saat 00:00'):
                end -= timedelta(days=1)
            if start <= end:
                periods.add((start.isoformat(),end.isoformat()))
    if periods:
        return next(iter(periods)) if len(periods)==1 else ('','')
    # A coupon redemption deadline can differ from the offer's last day.
    if re.search(r'kod|kupon|puan',evidence,re.I):
        return '',''
    m = END.search(evidence)
    end = day(m[1]) if m else None
    return '',end.isoformat() if end else ''


def safe_url(value, base, allowed_host):
    try:
        parts = urlsplit(urljoin(base,value))
        if (parts.scheme!='https' or parts.username or parts.password or parts.port not in (None,443)
                or not parts.hostname or parts.hostname.removeprefix('www.')!=allowed_host):
            return ''
        return urlunsplit(('https',parts.netloc,parts.path or '/','',''))
    except ValueError:
        return ''


class SameOperator(HTTPRedirectHandler):
    def __init__(self, host):
        self.host = host

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not safe_url(newurl,req.full_url,self.host):
            raise HTTPError(req.full_url,code,'Başka alan adına yönlendirildi',headers,fp)
        return super().redirect_request(req,fp,code,msg,headers,newurl)


def get(url, host, *, payload=None, structured=False):
    if host in RATE_LIMITED:
        raise HTTPError(url,429,'Bu turda kaynağın istek sınırına ulaşıldı',{},None)
    headers = {'User-Agent':'TOSUN-CampaignReview/0.56.9',
               'Accept':'application/json' if structured else 'text/html',
               'Accept-Language':'tr-TR,tr;q=0.9'}
    data = None
    if payload is not None:
        headers['Content-Type'] = 'application/json'
        data = json.dumps(payload).encode()
    request = Request(url, data=data, headers=headers)
    try:
        with build_opener(SameOperator(host)).open(request,timeout=12) as response:
            content = response.headers.get_content_type()
            permitted = ('application/json',) if structured else ('text/html','application/xhtml+xml')
            if content not in permitted:
                raise ValueError('Kampanya yanıt türü ayrıştırılamadı')
            body = response.read(LIMIT+1)
            if len(body)>LIMIT:
                raise ValueError('Sayfa boyutu sınırı aşıldı')
            decoded = body.decode(response.headers.get_content_charset() or 'utf-8',errors='replace')
            return json.loads(decoded) if structured else decoded
    except HTTPError as error:
        if error.code == 429:
            RATE_LIMITED.add(host)
        error.close()
        raise


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.stack=[]
        self.blocks=[]
        self.links=[]
        self.references=[]
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='a' and attrs.get('href'):
            self.references.append(attrs['href'])
        hidden=(tag in SKIP or 'hidden' in attrs or attrs.get('aria-hidden')=='true'
                or re.search(r'cookie-(?:banner|consent|settings)|onetrust-(?:banner|pc)|cc-window',
                             (attrs.get('id') or '')+' '+(attrs.get('class') or ''), re.I))
        if tag in VOID:
            if tag=='img' and not any(x[1] for x in self.stack) and attrs.get('alt'):
                self.handle_data(attrs['alt'])
            return
        self.stack.append((tag,hidden,attrs.get('href',''),[]))

    def handle_data(self, data):
        if not data.strip() or any(x[1] for x in self.stack):
            return
        for tag,_,_,parts in reversed(self.stack):
            if tag in HEADINGS or tag in ('a','p','li','dd','dt','summary','td','div','span'):
                parts.append(data)
                if tag in ('div','span'):
                    continue
                if tag!='a' and not any(x[0]=='a' for x in self.stack):
                    break

    def handle_endtag(self, tag):
        while self.stack and any(x[0]==tag for x in self.stack):
            name,hidden,link,parts=self.stack.pop()
            value=clean(' '.join(parts))
            if not hidden and value:
                if name=='a' and link:
                    self.links.append((link,value[:180]))
                elif name not in ('div','span') or len(value)<=300:
                    if not self.blocks or self.blocks[-1]!=(name,value):
                        self.blocks.append((name,value))
            if name==tag:
                break


def evidence_text(blocks):
    return clean(' '.join(dict.fromkeys(value for tag,value in blocks if tag not in ('a','button'))))[:8000]


def candidate(operator, url, key, heading, evidence):
    start,end=dates(evidence)
    sentences = re.split(r'(?<=[.!?])\s+',evidence)
    selected = [clean(line) for line in sentences if TERM.search(line) or VALUE.search(line) or RANGE.search(line)]
    relevant = ' '.join(selected) or evidence
    display = ' '.join(relevant.split()[:25])
    if len(relevant.split()) > 25:
        display += '…'
    return {
        'id':digest(operator+'\n'+key)[:24], 'operator':operator,'title':heading[:155],
        'url':url,'evidence':display[:480],'start':start,'end':end,
        'terms':list(dict.fromkeys(clean(m.group()) for m in TERMS.finditer(relevant)))[:12],
        'fingerprint':digest(fold(heading+' '+relevant)),
    }


EV_NOTICE = re.compile(r'şarj|elektrikli araç|ovolt|shell recharge|varr|trugo|eşarj|otowatt', re.I)
SPECIFIC = re.compile(r'indirim|kupon|kampanya|promosyon|avantaj|bonus|puan|iade|ücretsiz|tarihleri arasında', re.I)
REWARD = re.compile(r'volt\s*puan|bankkart lira|jest lira|\bbonus\b|puan kazan|para iadesi|nakit iade', re.I)
OFFER = re.compile(r'indirim|\bbonus\b|jest lira|volt[ ]*puan|puan kazan|hediye|ücretsiz|kampanyalı|özel fiyat|tl\s*/\s*kwh', re.I)
RELATED = re.compile(r'ilginizi çekebilecek|diğer kampanyalar|çerez tercihleri|benzer (?:duyurular|kampanyalar)', re.I)
REWARD_PERIOD = re.compile(r'(?:bonus|puan|lira|ödül).*?(?:geçerlilik tarihi|son kullanma|kullanım|yüklenecek|geri alın)', re.I)
DURATION_LABEL = re.compile(r'kampanya (?:başlangıç ve bitiş|tarihleri?|süresi|geçerlilik)', re.I)
COUPON = re.compile(r'["“”‘’\']([a-zA-Z0-9][a-zA-Z0-9_-]{2,28})["“”‘’\']\s*(?:kampanya|kupon)\s*kodu', re.I)
MINIMUM = re.compile(r'(?<![\d.,])([\d.]+(?:,\d+)?)\s*TL\s*(?:ve üzeri|üzeri|ya da üzeri)', re.I)
EMPTY = re.compile(r'aktif kampanyamız bulunmamaktadır|güncel kampanya bulunmamaktadır|aktif bir .{1,100} kampanyası bulunmamaktadır', re.I)


def campaign_period(blocks, evidence):
    for i, (_, value) in enumerate(blocks):
        if DURATION_LABEL.search(value):
            explicit = dates(value)
            if explicit != ('', ''):
                return explicit
            if len(value) <= 60 and i+1 < len(blocks):
                explicit = dates(blocks[i+1][1])
                if explicit != ('', ''):
                    return explicit
    return dates(' '.join(v for _, v in blocks if not REWARD_PERIOD.search(v)) or evidence)


def web_candidate(operator, url, key, title, blocks):
    evidence = evidence_text(blocks)
    result = candidate(operator, url, key, title, evidence)
    result['start'], result['end'] = campaign_period(blocks, evidence)
    signals = [value for tag, value in blocks
               if tag in ('p','li','dd','dt','td',*HEADINGS[1:])
               and len(value) >= 22 and (SPECIFIC.search(value) or VALUE.search(value) or RANGE.search(value)
                                        or re.search(r'yalnız|hariç|geçerli|katılım|asgari|minimum|kart|günlük|en fazla', value, re.I))]
    material = list(dict.fromkeys(clean(value) for value in signals))
    if not material:
        material = [value for tag, value in blocks if not tag.startswith('h')
                    and len(value) >= 30 and SPECIFIC.search(value)
                    and (VALUE.search(value) or RANGE.search(value))][:12]
    material = [part for part in material if not re.search(
        r'hakk[ıi] sakl[ıi]d[ıi]r|hak.{0,12} sakl[ıi] tutar|çerez|hangi sayfaların ne kadar',part,re.I)]
    title_contains_offer = bool(SPECIFIC.search(title) and VALUE.search(title))
    result['evidence'] = (' '.join(material) or (title if title_contains_offer else result['evidence']))[:2200]
    useful = ' '.join([title, *material])
    result['terms'] = list(dict.fromkeys(clean(m.group())[:40] for m in TERMS.finditer(useful)))[:12]
    spec = CATALOG.get(operator, {})
    result['kind'] = spec.get('kind', 'network')
    result['benefit'] = ('reward' if REWARD.search(useful) else
                         'direct' if result['kind'] != 'bank' and re.search(r'indirim|tl\s*/\s*kwh', useful, re.I)
                         else 'review')
    result['minimum'] = next((m.group(1) + ' TL' for m in MINIMUM.finditer(useful)), '')
    result['coupon'] = next((m.group(1) for m in COUPON.finditer(useful)), '')
    brand_text = fold(useful)
    result['networks'] = ([operator] if result['kind']=='network' else [
        name for name in ('Trugo','Ovolt','Shell Recharge','Varr','Eşarj','Otowatt','Zes','wat mobilite')
        if re.search(r'(?<!\w)'+re.escape(fold(name))+r'(?!\w)',brand_text)
    ])
    # Keep eligibility, period and reward text stable across header/menu changes.
    result['fingerprint'] = digest(fold(json.dumps(
        [title, result['start'], result['end'], result['terms'], result['minimum'], result['coupon'], material],
        ensure_ascii=False)))
    result['signatureVersion'] = 2
    return result


def campaign_body(page, heading):
    first = next((i for i, (tag, value) in enumerate(page.blocks) if tag == 'h1' and value == heading), 0)
    last = next((i for i, (tag,value) in enumerate(page.blocks)
                 if i>first and tag in HEADINGS and RELATED.search(value)), len(page.blocks))
    return page.blocks[first:last]


SECTION = re.compile(r'/(?:kampanyalar(?:ımız|imiz)?|kampanya-ve-duyurular(?:-\d+)?|duyurular|(?:bizden-)?haberler|news)/?$', re.I)
DETAIL = r'/(?:kampanya(?:lar)?|duyuru(?:lar)?|haber(?:ler)?|news)/[^/]+'
RELATIVE_PRICE = re.compile(r'AC fiyat[ıi]na DC|ücret ödemeden.{0,80}şarj|ücretsiz şarj',re.I)
APP_ONLY = re.compile(r'(?:kampanyalar|kampanyaları).{0,35}(?:mobil uygulamada|uygulamamızda|uygulama üzerinden)',re.I)
SCRIPT_RENDERED = re.compile(r'doesn.t work properly without JavaScript|please enable javascript',re.I)


def issue_for(error):
    if isinstance(error, HTTPError):
        return {401:'denied',403:'denied',429:'rate-limited',
                502:'unavailable',503:'unavailable',504:'timeout'}.get(error.code,'http')
    reason = getattr(error,'reason',error)
    if isinstance(reason,socket.timeout) or 'timed out' in str(reason).lower():
        return 'timeout'
    return 'parse' if isinstance(error,ValueError) else 'network'


def scan(source, fetch=get, diagnostics=None, follow_section=True):
    operator,url,link_pattern,inline=source
    host=urlsplit(url).hostname.removeprefix('www.')
    issues = diagnostics if diagnostics is not None else set()
    page=Page(fetch(url,host))
    rows=[]
    partial=False
    spec = CATALOG.get(operator, {})
    bank = spec.get('kind') == 'bank'
    discover = spec.get('discover', False)
    if discover:
        link_pattern = link_pattern or DETAIL
        inline = inline or r'kampany|indirim|avantaj|yılbaş'
    if link_pattern:
        links={}
        for href,label in page.links:
            target=safe_url(href,url,host)
            if (target and target.rstrip('/')!=url.rstrip('/') and re.search(link_pattern,urlsplit(target).path)
                    and (not bank or EV_NOTICE.search(label+' '+urlsplit(target).path.replace('-',' ')))
                    and (operator!='Beefull' or OFFER.search(label) or 'kampanya' in target.lower())):
                if target not in links or TERM.search(label):
                    links[target]=label
        # Generic pages get a smaller detail budget than curated campaign listings.
        cap = 5 if discover else 18
        partial=len(links)>cap
        if partial:
            issues.add('limited')
        for target,label in list(links.items())[:cap]:
            try:
                detail=Page(fetch(target,host))
                title=next((v for tag,v in detail.blocks if tag=='h1'),label)
                if operator=='Zes' and title==label:
                    title=RANGE.sub('',label,count=1).strip() or label
                blocks=campaign_body(detail,title)
                body=evidence_text(blocks)
                if len(body)<45:
                    partial=True
                    issues.add('detail')
                    continue
                specific = body
                if bank and not EV_NOTICE.search(title+' '+specific):
                    partial=True
                    continue
                has_offer = (not discover and operator != 'Trugo') or OFFER.search(title+' '+specific) or RELATIVE_PRICE.search(body)
                if (has_offer and (TERM.search(title) or TERM.search(label) or bank)
                        and (VALUE.search(title+' '+specific) or RELATIVE_PRICE.search(body))):
                    if operator == 'Zes' and RANGE.search(label):
                        blocks = [*blocks, ('p',RANGE.search(label).group())]
                    rows.append(web_candidate(operator,target,urlsplit(target).path.rstrip('/'),title,blocks))
            except (OSError,ValueError,HTTPException) as error:
                partial=True
                issues.add(issue_for(error) if isinstance(error,HTTPError) else 'detail')
    if inline and (discover or not link_pattern):
        linked_titles = {fold(item['title']) for item in rows}
        pattern=re.compile(inline,re.I)
        ignored=re.compile(r'^(kampanya (koşulları|detayları|kapsamı)|geçerli istasyonlar|kampanyalar)$',re.I)
        matches=[]
        oncharge_campaigns=False
        for i,(tag,title) in enumerate(page.blocks):
            if tag not in HEADINGS[1:] or ignored.fullmatch(title) or fold(title) in linked_titles:
                continue
            if operator=='Oncharge' and tag=='h2':
                oncharge_campaigns=bool(re.search(r'özel fiyatlar ve kampanyalar',title,re.I))
                if oncharge_campaigns:
                    continue
            if pattern.search(title) or (oncharge_campaigns and tag=='h3'):
                matches.append(i)
        for i in matches[:45]:
            tag,title=page.blocks[i]
            next_heading=next((j for j in range(i+1,len(page.blocks)) if page.blocks[j][0] in HEADINGS and page.blocks[j][0]<=tag and not ignored.fullmatch(page.blocks[j][1])),len(page.blocks))
            # Use sections with actual benefit evidence, skipping generic headings when a child has its own section.
            first_child=next((j for j in matches if i<j<next_heading),next_heading)
            body=evidence_text(page.blocks[i:first_child])
            has_value = VALUE.search(body) or RELATIVE_PRICE.search(body)
            has_offer = OFFER.search(title+' '+body) or RELATIVE_PRICE.search(body)
            if has_value and TERM.search(body) and (not discover or has_offer):
                rows.append(web_candidate(operator,url,urlsplit(url).path+'#'+fold(title),title,page.blocks[i:first_child]))
    if not rows:
        body = evidence_text(page.blocks)
        if EMPTY.search(body):
            return [],partial
        if discover and follow_section:
            candidates = set()
            for reference in page.references:
                target = safe_url(reference,url,host)
                if target and target.rstrip('/') != url.rstrip('/') and SECTION.search(urlsplit(target).path):
                    candidates.add(target)
            if candidates:
                section = min(candidates,key=lambda value:('kampanya' not in value.lower(),value))
                try:
                    return scan((operator,section,link_pattern,inline),fetch,issues,False)
                except (OSError,ValueError,HTTPException) as error:
                    issues.add(issue_for(error))
        if (discover or (bank and any('/kampanyalar/' in href for href,_ in page.links))):
            issues.add('app-only' if any(APP_ONLY.search(value) for _, value in page.blocks) else
                       'javascript' if SCRIPT_RENDERED.search(body) or len(body)<55 else 'no-offer')
            return [],True
        raise ValueError('Kampanya içeriği ayrıştırılamadı')
    return list({row['id']:row for row in rows}.values()),partial


def reconcile(previous, outcomes, stamp):
    today=date.fromisoformat(stamp[:10])
    history={r['id']:r for r in previous.get('items',[])}
    items=dict(history)
    sources=[]
    old_sources = {r['operator']: r for r in previous.get('sources', [])}
    for operator,url,status,found,*scan_details in outcomes:
        old_source = old_sources.get(operator, {})
        if old_source.get('url') != url:
            old_source = {}
        last_success = old_source.get('lastSuccessAt', '')
        if not last_success and old_source.get('status') == 'ok':
            last_success = previous.get('scannedAt', '')
        sources.append({'operator':operator,'url':url,'status':status,'count':len(found),
                        'kind':CATALOG.get(operator, {}).get('kind','network'),
                        'lastSuccessAt':stamp if status=='ok' else last_success,
                        'checkedAt':stamp,'issues':scan_details[0] if scan_details else []})
        seen=set()
        for actual in found:
            key=actual['id']
            seen.add(key)
            old=history.get(key)
            changed = bool(old and old['fingerprint'] != actual['fingerprint'])
            if old and not old.get('signatureVersion') and actual.get('signatureVersion') == 2:
                fields = ('start','end','terms')
                changed = any(old.get(key) != actual.get(key) for key in fields)
            if not old:
                event='new'
            elif changed or old['status']=='missing':
                event='changed'
            else:
                event=old['status']
            ended=bool(actual['end'] and actual['end']<today.isoformat())
            if ended:
                event='ended'
            elif event=='ended':
                event='changed'
            diff=event in ('new','changed') and (not old or changed or old['status'] in ('missing','ended'))
            changed_on=stamp if diff or not old or old['status']!=event else old['changedAt']
            items[key]={**actual,'status':event,'changedAt':changed_on,'lastSeen':stamp,
                        'priorEvidence':old['evidence'] if diff and old else (old or {}).get('priorEvidence',''),
                        'priorTerms':old.get('terms',[]) if diff and old else (old or {}).get('priorTerms',[]),
                        'priorStart':old['start'] if diff and old else (old or {}).get('priorStart',''),
                        'priorEnd':old['end'] if diff and old else (old or {}).get('priorEnd','')}
        for key,old in history.items():
            if old['operator']!=operator or key in seen:
                continue
            if old['end'] and old['end']<today.isoformat():
                if old['status']!='ended':
                    items[key]={**old,'status':'ended','changedAt':stamp}
            elif status=='ok' and old['status']!='missing':
                items[key]={**old,'status':'missing','changedAt':stamp}
    recent=(today-timedelta(days=90)).isoformat()
    items=[r for r in items.values() if (not r['end'] or r['end']>=recent) and
           (r['status']!='missing' or r['changedAt'][:10]>=recent)]
    return {'version':1,'scannedAt':stamp,'sources':sources,
            'items':sorted(items,key=lambda r:(r['changedAt'],r['lastSeen'],r['title']),reverse=True)[:600]}


def collect(source):
    operator,url,*_ = source
    spec = CATALOG[operator]
    responses = {}
    issues = set()

    def fetch(target, host):
        identity = (host, urlsplit(target).path.rstrip('/'))
        if identity in responses:
            response = responses[identity]
            if isinstance(response, Exception):
                raise response
            return response
        try:
            if spec.get('feed') == 'zes-active' and target == url:
                response, capped = zes_active_pages(get)
                if capped:
                    issues.add('limited')
            elif spec.get('feed') == 'shell-promotions' and target == url:
                response = shell_listing(get(SHELL_CAMPAIGNS,host,structured=True))
            elif spec.get('feed') == 'shell-promotions' and target.endswith('.html'):
                model = target.removesuffix('.html') + '.model.json'
                response = shell_detail(get(model,host,structured=True))
            else:
                response = get(target,host)
        except (OSError, ValueError, HTTPException) as error:
            responses[identity] = error
            raise
        responses[identity] = response
        return response

    entries = []
    partial = True
    reachable = False
    for listing in (url, spec.get('alternate')):
        if not listing:
            continue
        try:
            entries, partial = scan((operator, listing, *source[2:]), fetch,issues)
            partial = partial or listing!=url or bool(issues)
            reachable = True
            if entries or not partial:
                break
        except (OSError, ValueError, HTTPException) as error:
            issues.add(issue_for(error))
            print(f'{operator}: {error}')
    known_paths = {urlsplit(row['url']).path.rstrip('/') for row in entries}
    base_host = urlsplit(url).hostname.removeprefix('www.')
    for target in spec.get('extras', []):
        path = urlsplit(target).path.rstrip('/')
        if path in known_paths:
            continue
        try:
            host = urlsplit(target).hostname.removeprefix('www.')
            detail = Page(fetch(target, host))
            title = next((v for tag,v in detail.blocks if tag=='h1'), '')
            blocks = campaign_body(detail, title)
            evidence = evidence_text(blocks)
            if not title or not (VALUE.search(title+' '+evidence) or RELATIVE_PRICE.search(evidence)) or (spec['kind']=='bank' and not EV_NOTICE.search(evidence)):
                # A general official information page is supplementary.
                if host == base_host:
                    partial = True
                    issues.add('detail')
                continue
            if operator=='Trugo' and not (EV_NOTICE.search(title+' '+evidence) and OFFER.search(title+' '+evidence)):
                continue
            entries.append(web_candidate(operator,target,path,title,blocks))
        except (OSError, ValueError, HTTPException) as error:
            partial = True
            issues.add(issue_for(error))
    if not reachable and not entries:
        return operator,url,'error',[],sorted(issues)
    return operator,url,'partial' if partial else 'ok',entries,sorted(issues)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=Path('campaign-scan.json'))
    parser.add_argument('--epdk-file', type=Path, help='Mevcut resmî JSON; yeni EPDK isteği göndermez.')
    args = parser.parse_args()
    previous = json.loads(args.output.read_text(encoding='utf-8')) if args.output.exists() else {}
    scan_time = datetime.now(ZoneInfo('Europe/Istanbul'))
    stamp = scan_time.isoformat(timespec='seconds')
    registry = refresh_registry(previous.get('epdk', {}), stamp, args.epdk_file)
    order, directory = prioritize(CATALOG, registry)
    source_by_name = {source[0]:source for source in SOURCES}
    with ThreadPoolExecutor(max_workers=8) as executor:
        outcomes = list(executor.map(collect, (source_by_name[name] for name in order)))
    report = reconcile(previous, outcomes, stamp)
    # Preserve the original spelling of brands for future catalogue matches.
    report['epdk'] = {**registry, **directory}
    catalog = json.loads((ROOT / 'tariff-sources.json').read_text(encoding='utf-8'))
    report['tariffs'] = collect_rates(catalog, previous.get('tariffs', []), stamp, get, Page)
    temp = args.output.with_suffix('.tmp')
    temp.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    temp.replace(args.output)
    for source in report['sources']:
        print(f"{source['operator']}: {source['status']} ({source['count']})"
              + (" · " + ", ".join(source['issues']) if source['issues'] else ""), flush=True)
    return report


if __name__=='__main__':
    main()
