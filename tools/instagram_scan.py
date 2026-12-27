"""Read public professional feeds through Meta Business Discovery."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from hashlib import sha256
from http.client import HTTPException
import json
import os
import re
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from instagram_ocr import analyze_post

HANDLE = re.compile(r'[a-zA-Z0-9_.]{1,30}\Z')
POST = re.compile(r'/(?:p|reel|tv)/[a-zA-Z0-9_-]{3,64}/?\Z')
MARKET = re.compile(r'kampanya|indirim|tarife|fiyat|fırsat|kupon|avantaj|hediye|tl\s*/\s*kwh',re.I)
ACCOUNT_FIELDS = 'id,caption,media_type,permalink,timestamp'
IMAGE_FIELDS = ',media_url,children.limit(20){id,media_type,media_url}'
WINDOW_DAYS = 35
PAGE_SIZE = 25
MAX_RESPONSE = 1_000_000


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fingerprint(text):
    return sha256(text.encode()).hexdigest()


def metadata_time(value):
    try:
        result = datetime.fromisoformat(value)
        return result if result.utcoffset() is not None else None
    except (TypeError,ValueError,AttributeError):
        return None


def permalink(value):
    try:
        u=urlsplit(value)
        if u.scheme=='https' and u.netloc in ('instagram.com','www.instagram.com') and POST.fullmatch(u.path):
            return 'https://www.instagram.com'+u.path.rstrip('/')+'/'
    except (ValueError,TypeError):
        pass
    return ''


def configuration(env=None):
    env = os.environ if env is None else env
    token=env.get('META_IG_TOKEN','').strip()
    discovery_id=env.get('META_IG_USER_ID','').strip()
    version=env.get('META_GRAPH_VERSION','').strip() or 'v27.0'
    if not token or any(ch.isspace() for ch in token) or not re.fullmatch(r'\d{4,32}',discovery_id) or not re.fullmatch(r'v\d{1,3}\.\d{1,2}',version):
        return None
    return token,discovery_id,version


def fetch_feed(handle, config, images=False):
    token,discovery_id,version=config
    if not HANDLE.fullmatch(handle):
        raise ValueError('Geçersiz profil')
    media_fields = ACCOUNT_FIELDS + (IMAGE_FIELDS if images else '')
    fields=f'business_discovery.username({handle}){{username,media.limit({PAGE_SIZE}){{{media_fields}}}}}'
    url=f'https://graph.facebook.com/{version}/{discovery_id}?'+urlencode({'fields':fields})
    request=Request(url,headers={'Authorization':'Bearer '+token,'Accept':'application/json'})
    with build_opener(NoRedirect()).open(request,timeout=12) as response:
        data=response.read(MAX_RESPONSE+1)
        if len(data)>MAX_RESPONSE:
            raise ValueError('Yanıt boyutu sınırı')
        return json.loads(data)


def read_target(target, config, stamp, fetch, candidate, dates=None, previous=None):
    handle=target.get('handle','')
    operator=target.get('operator','')
    category='operator' if operator else 'community'
    source={'label':target['label'],'handle':handle,'operator':operator,'category':category,'status':'disabled','count':0}
    if not HANDLE.fullmatch(handle):
        source['status']='handle'
        return source,[]
    if not config:
        return source,[]
    try:
        payload=fetch(handle,config)
        account=payload['business_discovery']
        if account['username'].casefold()!=handle.casefold():
            raise ValueError('Profil eşleşmedi')
        media=account.get('media',{})
        posts=media.get('data',[])
        if not isinstance(posts,list):
            raise ValueError('Gönderi listesi okunamadı')
    except HTTPError as error:
        source['status']='auth' if error.code in (401,403) else 'error'
        # Meta sometimes reports an expired token as HTTP 400. Only read its numeric code.
        try:
            body=json.loads(error.read(16_384))
            if body.get('error',{}).get('code')==190: source['status']='auth'
        except (ValueError,OSError,HTTPException,AttributeError):
            pass
        return source,[]
    except (OSError,HTTPException,KeyError,TypeError,ValueError,AttributeError):
        source['status']='error'
        return source,[]
    cutoff=stamp-timedelta(days=WINDOW_DAYS)
    rows=[]
    malformed=False
    oldest=None
    for post in posts[:PAGE_SIZE]:
        if not isinstance(post,dict):
            malformed=True
            continue
        when=metadata_time(post.get('timestamp'))
        link=permalink(post.get('permalink',''))
        if not when or not link or not isinstance(post.get('caption',''),str):
            malformed=True
            continue
        oldest=min(oldest,when) if oldest else when
        if not cutoff<=when<=stamp:
            continue
        caption=' '.join(post.get('caption','').split())[:3500]
        is_campaign=bool(MARKET.search(caption))
        first=' '.join(caption.split()[:9])
        title=(first[:145] if is_campaign else '') or target['label']+' Instagram gönderisi'
        record=candidate(operator,link,'instagram:'+link,title,caption if is_campaign else '')
        record['id']=fingerprint('instagram:'+link)[:24]
        record['fingerprint']=fingerprint(caption) # compare caption edits even for visual candidates
        record.update(handle=handle,category=category,postedAt=when.isoformat(),signal='text' if is_campaign else 'review')
        if dates:
            old_ocr = (previous or {}).get(record['id'], {}).get('visual')
            visual = analyze_post(post, operator, dates, old_ocr)
            if visual:
                if not visual['rows'] and visual['status'] != 'ok' and old_ocr and old_ocr.get('rows'):
                    visual['rows'] = old_ocr['rows']
                record['visual'] = visual
        rows.append(record)
    more=isinstance(media.get('paging'),dict) and bool(media['paging'].get('next'))
    source['status']='partial' if malformed or len(posts)>PAGE_SIZE or (more and (not oldest or oldest>=cutoff)) else 'ok'
    source['count']=len(rows)
    return source,rows


def sync_instagram(targets, previous, scan_time, candidate, configuration_value, fetch=fetch_feed, dates=None):
    recent=scan_time-timedelta(days=WINDOW_DAYS)
    stamp=scan_time.isoformat(timespec='seconds')
    permitted={t['handle'].casefold() for t in targets if HANDLE.fullmatch(t.get('handle',''))}
    items={}
    for old in previous.get('items',[]):
        posted=metadata_time(old.get('postedAt'))
        if posted and posted>=recent and old.get('handle','').casefold() in permitted:
            items[old['id']]=old
    # A rejected media expansion must not interrupt the existing caption scan.
    def fetch_target(handle, config):
        if dates and fetch is fetch_feed:
            try:
                return fetch(handle, config, images=True)
            except HTTPError as error:
                if error.code != 400:
                    raise
                error.close()
            except ValueError:
                pass
        return fetch(handle, config)

    with ThreadPoolExecutor(max_workers=4) as pool:
        batches=list(pool.map(lambda t:read_target(t,configuration_value,scan_time,fetch_target,candidate,dates,items),targets))
    for _, rows in batches:
        for row in rows:
            old=items.get(row['id'])
            # Collaboration posts may be visible under both a brand and a community profile.
            if old and old['category']=='operator' and row['category']=='community':
                continue
            if old and old.get('visual') and not row.get('visual'):
                row['visual'] = old['visual']
            changed=bool(old and (old['fingerprint']!=row['fingerprint']
                                 or (old.get('visual') or {}).get('rows',[]) != (row.get('visual') or {}).get('rows',[])))
            status='changed' if changed else (old['status'] if old else 'new')
            items[row['id']]={**row,'status':status,'lastSeen':stamp,
                'changedAt':stamp if changed or not old else old['changedAt'],
                'priorEvidence':old['evidence'] if changed else (old or {}).get('priorEvidence',''),
                'priorTerms':old.get('terms',[]) if changed else (old or {}).get('priorTerms',[]),
                'priorStart':old['start'] if changed else (old or {}).get('priorStart',''),
                'priorEnd':old['end'] if changed else (old or {}).get('priorEnd','')}
    return {'sources':[source for source,_ in batches],
            'items':sorted(items.values(),key=lambda r:r['postedAt'],reverse=True)[:400]}


def apply_overrides(targets, env=None):
    env = os.environ if env is None else env
    slots={'community1':'META_IG_COMMUNITY_1','community2':'META_IG_COMMUNITY_2'}
    raw=env.get('META_IG_HANDLES_JSON','').strip()
    try:
        overrides=json.loads(raw) if raw else {}
        overrides=overrides if isinstance(overrides,dict) else {}
    except ValueError:
        overrides={}
    seen=set()
    output=[]
    for row in targets:
        default=row.get('handle','')
        slot=row['slot']
        handle=(env.get(slots[slot]) or default) if slot in slots else overrides.get(slot,default)
        handle=handle.strip().removeprefix('@').lower() if isinstance(handle,str) else ''
        available=HANDLE.fullmatch(handle) and handle not in seen
        output.append({**row,'handle':handle if available else ''})
        if available:
            seen.add(handle)
    return output
