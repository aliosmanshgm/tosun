"""Collect public operator campaign evidence for human review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from hashlib import sha256
from html.parser import HTMLParser
from http.client import HTTPException
import json
from pathlib import Path
import re
import unicodedata
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zoneinfo import ZoneInfo
from tariff_scan import collect_rates
from instagram_scan import apply_overrides, configuration, sync_instagram
from instagram_ocr import image_ocr_available

SOURCES = [
    ('Trugo', 'https://www.trugo.com.tr/', r'/individual/news/', None),
    ('wat mobilite', 'https://www.watmobilite.com/kampanyalar.html', r'/kampanyalar/', None),
    ('Otopriz', 'https://otopriz.com.tr/kampanyalar', r'/kampanyalar/[^/]+/kampanya-detay', None),
    ('Zes', 'https://zes.net/tr/kampanyalar', r'/tr/kampanyalar/', None),
    ('Aksa Şarj', 'https://www.aksasarj.com.tr/tr/kampanyalar', None, r'kampany|indirim|durağ|başladı'),
    ('Lumicle', 'https://lumicle.com.tr/kampanyalar/', None, r'tak.başlat|kampany|indirim'),
    ('Oncharge', 'https://oncharge.com.tr/fiyatlar', None, r'florentia|özel fiyat|kampany|indirim'),
    ('GIOEV', 'https://gioev.com/fiyatlandirma', None, r'yılbaş|kampany|indirim'),
    ('POWERŞARJ', 'https://tr.linkedin.com/company/powersarj', None, r'yıl sonu|kampany|indirim'),
    ('Eşarj', 'https://esarj.com/', r'/[^?]*kampanya', None),
    ('En Yakıt', 'https://www.enyakit.com.tr/', r'^/(starbucks|milesandsmiles|shopandmiles|kampanyalar/[^/]+)', None),
    ('Voltrun', 'https://www.voltrun.com/tr/kampanyalar', r'/tr/kampanyalar/', None),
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
SKIP = {'script','style','noscript','nav','footer','svg','template'}
LIMIT = 4_000_000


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


def get(url, host):
    request = Request(url,headers={'User-Agent':'TOSUN-CampaignReview/0.55.5','Accept':'text/html'})
    with build_opener(SameOperator(host)).open(request,timeout=12) as response:
        if response.headers.get_content_type() not in ('text/html','application/xhtml+xml'):
            raise ValueError('HTML sayfası alınamadı')
        body = response.read(LIMIT+1)
        if len(body)>LIMIT:
            raise ValueError('Sayfa boyutu sınırı aşıldı')
        return body.decode(response.headers.get_content_charset() or 'utf-8',errors='replace')


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.stack=[]
        self.blocks=[]
        self.links=[]
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        hidden=tag in SKIP or 'hidden' in attrs or attrs.get('aria-hidden')=='true'
        if tag in VOID:
            if tag=='img' and not any(x[1] for x in self.stack) and attrs.get('alt'):
                self.handle_data(attrs['alt'])
            return
        self.stack.append((tag,hidden,attrs.get('href',''),[]))

    def handle_data(self, data):
        if not data.strip() or any(x[1] for x in self.stack):
            return
        for tag,_,_,parts in reversed(self.stack):
            if tag in ('a','h1','h2','h3','h4','p','li','dd','dt','summary','td','div','span'):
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


def scan(source, fetch=get):
    operator,url,link_pattern,inline=source
    host=urlsplit(url).hostname.removeprefix('www.')
    page=Page(fetch(url,host))
    rows=[]
    partial=False
    if link_pattern:
        links={}
        for href,label in page.links:
            target=safe_url(href,url,host)
            if target and target!=url and re.search(link_pattern,urlsplit(target).path):
                if target not in links or TERM.search(label):
                    links[target]=label
        # Keep the weekly request budget bounded. A capped result cannot declare a link missing.
        partial=len(links)>18
        for target,label in list(links.items())[:18]:
            try:
                detail=Page(fetch(target,host))
                title=next((v for tag,v in detail.blocks if tag=='h1'),label)
                body=evidence_text(detail.blocks)
                if len(body)<45:
                    partial=True
                    continue
                if (TERM.search(title) or TERM.search(label)) and VALUE.search(title+' '+body):
                    rows.append(candidate(operator,target,urlsplit(target).path.rstrip('/'),title,body))
            except (OSError,ValueError,HTTPException):
                partial=True
    else:
        pattern=re.compile(inline,re.I)
        ignored=re.compile(r'^(kampanya (koşulları|detayları|kapsamı)|geçerli istasyonlar|kampanyalar)$',re.I)
        matches=[]
        oncharge_campaigns=False
        for i,(tag,title) in enumerate(page.blocks):
            if tag not in ('h2','h3','h4') or ignored.fullmatch(title):
                continue
            if operator=='Oncharge' and tag=='h2':
                oncharge_campaigns=bool(re.search(r'özel fiyatlar ve kampanyalar',title,re.I))
                if oncharge_campaigns:
                    continue
            if pattern.search(title) or (oncharge_campaigns and tag=='h3'):
                matches.append(i)
        for i in matches[:45]:
            tag,title=page.blocks[i]
            next_heading=next((j for j in range(i+1,len(page.blocks)) if page.blocks[j][0] in ('h1','h2','h3','h4') and page.blocks[j][0]<=tag and not ignored.fullmatch(page.blocks[j][1])),len(page.blocks))
            # Use sections with actual benefit evidence, skipping generic headings when a child has its own section.
            first_child=next((j for j in matches if i<j<next_heading),next_heading)
            body=evidence_text(page.blocks[i:first_child])
            if VALUE.search(body) and TERM.search(body):
                rows.append(candidate(operator,url,urlsplit(url).path+'#'+fold(title),title,body))
        if operator=='POWERŞARJ' and not rows:
            for _,line in page.blocks:
                if re.search(r'yıl sonu|kampany|indirim',line,re.I) and VALUE.search(line):
                    title=clean(line.split('⚡')[0])[:120]
                    rows.append(candidate(operator,url,'announcement#'+fold(title),title,line[:2400]))
    if not rows:
        # Empty extraction may be a redesign, blocked request or true empty catalogue.
        # Only an explicit empty state can retire a set of previously visible results.
        if re.search(r'aktif kampanyamız bulunmamaktadır|güncel kampanya bulunmamaktadır',evidence_text(page.blocks),re.I):
            return [],partial
        raise ValueError('Kampanya içeriği ayrıştırılamadı')
    return list({row['id']:row for row in rows}.values()),partial


def reconcile(previous, outcomes, stamp):
    today=date.fromisoformat(stamp[:10])
    history={r['id']:r for r in previous.get('items',[])}
    items=dict(history)
    sources=[]
    for operator,url,status,found in outcomes:
        sources.append({'operator':operator,'url':url,'status':status,'count':len(found)})
        seen=set()
        for actual in found:
            key=actual['id']
            seen.add(key)
            old=history.get(key)
            if not old:
                event='new'
            elif old['fingerprint']!=actual['fingerprint'] or old['status']=='missing':
                event='changed'
            else:
                event=old['status']
            ended=bool(actual['end'] and actual['end']<today.isoformat())
            if ended:
                event='ended'
            elif event=='ended':
                event='changed'
            diff=event in ('new','changed') and (not old or old['fingerprint']!=actual['fingerprint'] or old['status'] in ('missing','ended'))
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


EXTRA_CAMPAIGNS = {
    'Eşarj': ['https://www.allianz.com.tr/tr_TR/faaliyetlerimiz/kampanyalar/elektrikli-arac-sarj-kampanyasi.html'],
    'En Yakıt': ['https://www.enyakit.com.tr/starbucks','https://www.enyakit.com.tr/milesandsmiles'],
    'Voltrun': ['https://www.voltrun.com/tr/kampanyalar/evim-isyerim-indirimi-kampanyamiz-yenilendi'],
}

def collect(source):
    operator,url,*_=source
    try:
        entries,partial=scan(source)
    except (OSError,ValueError,HTTPException) as error:
        print(f'{operator}: {error}')
        entries,partial=[],True
    known_paths={urlsplit(row['url']).path.rstrip('/') for row in entries}
    for target in EXTRA_CAMPAIGNS.get(operator,[]):
        path=urlsplit(target).path.rstrip('/')
        if path in known_paths:
            continue
        try:
            detail=Page(get(target,urlsplit(target).hostname.removeprefix('www.')))
            title=next(v for tag,v in detail.blocks if tag=='h1')
            evidence=evidence_text(detail.blocks)
            if not (TERM.search(evidence) or VALUE.search(evidence)):
                partial=True
                continue
            entries.append(candidate(operator,target,path,title,evidence))
        except (OSError,ValueError,HTTPException,StopIteration):
            partial=True
    return operator,url,('partial' if partial else 'ok') if entries else ('error' if partial else 'ok'),entries


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=Path('campaign-scan.json'))
    args=parser.parse_args()
    previous=json.loads(args.output.read_text(encoding='utf-8')) if args.output.exists() else {}
    with ThreadPoolExecutor(max_workers=5) as executor:
        outcomes=list(executor.map(collect,SOURCES))
    scan_time=datetime.now(ZoneInfo('Europe/Istanbul'))
    stamp=scan_time.isoformat(timespec='seconds')
    report=reconcile(previous,outcomes,stamp)
    catalog=json.loads((Path(__file__).resolve().parent.parent/'tariff-sources.json').read_text(encoding='utf-8'))
    report['tariffs']=collect_rates(catalog,previous.get('tariffs',[]),stamp,get,Page)
    ig_catalog=json.loads((Path(__file__).resolve().parent.parent/'instagram-sources.json').read_text(encoding='utf-8'))
    report['instagram']=sync_instagram(apply_overrides(ig_catalog),previous.get('instagram',{}),scan_time,candidate,
                                      configuration(),dates=dates if image_ocr_available() else None)
    temp=args.output.with_suffix('.tmp')
    temp.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    temp.replace(args.output)
    for source in report['sources']:
        print(f"{source['operator']}: {source['status']} ({source['count']})")
    for source in report['instagram']['sources']:
        print(f"Instagram {source['label']}: {source['status']} ({source['count']})")


if __name__=='__main__':
    main()
