from datetime import datetime
import io
import json
from pathlib import Path
from urllib.error import HTTPError
from unittest import TestCase
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from campaign_scan import candidate
from instagram_scan import apply_overrides, configuration, fetch_feed, sync_instagram

NOW=datetime.fromisoformat('2026-12-27T09:23:00+03:00')
CONFIG=('test_secret','123456789','v27.0')
TARGETS=[
    {'slot':'trugo','label':'Trugo','operator':'Trugo','handle':'trugocharging'},
    {'slot':'community1','label':'Derleme','operator':'','handle':'sarj.kampanyasi'},
]

def post(ref,caption=None):
    item={'permalink':f'https://instagram.com/p/{ref}/?ref=discard','timestamp':'2026-12-26T18:00:00+03:00'}
    if caption is not None: item['caption']=caption
    return item

def result(handle,posts):
    return {'business_discovery':{'username':handle,'media':{'data':posts}}}

class InstagramScanTest(TestCase):
    def test_setup_and_defaults(self):
        targets=json.loads((Path(__file__).resolve().parent.parent/'instagram-sources.json').read_text())
        self.assertEqual(sum(bool(row['operator']) for row in targets),12)
        self.assertEqual(len({r['handle'] for r in apply_overrides(targets,{}) if r['handle']}),14)
        self.assertEqual([r['handle'] for r in apply_overrides(targets,{}) if not r['operator']],['sarj.kampanyasi','sarjkampanyalari'])
        overrides=apply_overrides(TARGETS,{'META_IG_HANDLES_JSON':'{"trugo":"@Example.Valid"}','META_IG_COMMUNITY_1':'unsafe /?query'})
        self.assertEqual([r['handle'] for r in overrides],['example.valid',''])
        self.assertIsNone(configuration({'META_IG_TOKEN':'s','META_IG_USER_ID':'not-an-id'}))

    def test_business_discovery_request_keeps_token_in_header(self):
        def open_fixture(request, timeout):
            parsed=urlsplit(request.full_url)
            self.assertEqual(parsed.netloc,'graph.facebook.com')
            self.assertEqual(parsed.path,'/v27.0/123456789')
            self.assertNotIn(CONFIG[0],request.full_url)
            self.assertEqual(request.get_header('Authorization'),'Bearer '+CONFIG[0])
            self.assertIn('business_discovery.username(trugocharging)',parse_qs(parsed.query)['fields'][0])
            return io.BytesIO(json.dumps(result('trugocharging',[])).encode())
        with patch('instagram_scan.build_opener') as opener:
            opener.return_value.open.side_effect=open_fixture
            fetch_feed('trugocharging',CONFIG)

    def test_dedup_community_media_and_caption_changes(self):
        def fetch(handle,config):
            shared=post('promo123','DC şarjda %20 indirim. 24–31 Aralık 2026 tarihleri arasında.')
            return result(handle,[shared,post('visual123')] if handle=='trugocharging' else [shared,post('review123')])
        first=sync_instagram(TARGETS,{},NOW,candidate,CONFIG,fetch)
        self.assertEqual(len(first['items']),3)
        shared=next(r for r in first['items'] if '/promo123/' in r['url'])
        self.assertEqual(shared['operator'],'Trugo')
        self.assertEqual(shared['end'],'2026-12-31')
        community=next(r for r in first['items'] if r['category']=='community')
        self.assertEqual(community['operator'],'')
        self.assertEqual(community['signal'],'review')
        second=sync_instagram(TARGETS,first,NOW,candidate,CONFIG,
            lambda h,c:result(h,[post('promo123','Yeni oran %25 indirim')]) if h=='trugocharging' else result(h,[]))
        changed=next(r for r in second['items'] if r['id']==shared['id'])
        self.assertEqual(changed['status'],'changed')
        self.assertIn('%20',changed['priorEvidence'])
        self.assertEqual(len(second['items']),3) # absence in the bounded window is not cancellation

    def test_outage_and_cursor_are_not_followed(self):
        class TestError(HTTPError): pass
        def access_error(handle,config):
            raise TestError('https://graph.facebook.com/',400,'synthetic',{},io.BytesIO(b'{"error":{"code":190}}'))
        denied=sync_instagram(TARGETS,{},NOW,candidate,CONFIG,access_error)
        self.assertEqual({r['status'] for r in denied['sources']},{'auth'})
        disabled=sync_instagram(TARGETS,{},NOW,candidate,None,access_error)
        self.assertEqual({r['status'] for r in disabled['sources']},{'disabled'})
        def has_more(handle,config):
            data=result(handle,[post('recent1')])
            data['business_discovery']['media']['paging']={'next':'https://evil.invalid/?token=do-not-store'}
            return data
        limited=sync_instagram(TARGETS,{},NOW,candidate,CONFIG,has_more)
        self.assertEqual({r['status'] for r in limited['sources']},{'partial'})
        self.assertNotIn('do-not-store',json.dumps(limited))
