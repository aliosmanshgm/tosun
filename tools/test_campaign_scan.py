from datetime import datetime
import unittest

from campaign_scan import candidate, dates, reconcile, scan, safe_url

TODAY = '2026-12-27T09:23:00+03:00'
NEXT = '2027-01-03T09:23:00+03:00'
SOURCE = ('Otopriz','https://otopriz.com.tr/kampanyalar',r'/kampanyalar/[^/]+/kampanya-detay',None)
URL = 'https://otopriz.com.tr/kampanyalar/yil-sonu/kampanya-detaylari'

def outcome(status, *rows):
    return ('Otopriz',SOURCE[1],status,list(rows))

def row(evidence, key='first'):
    return candidate('Otopriz',URL,key,'Yıl sonu indirimi',evidence)

class CampaignScanTest(unittest.TestCase):
    def test_explicit_dates_and_midnight(self):
        self.assertEqual(dates('24–31 Aralık 2026 tarihleri arasında geçerli.'),('2026-12-24','2026-12-31'))
        self.assertEqual(dates('15.12.2026–31.01.2027 tarihleri arasında.'),('2026-12-15','2027-01-31'))
        self.assertEqual(dates('10 Aralık 2026 saat 00.00’dan 2 Ocak 2027 saat 00.00’a kadar.'),('2026-12-10','2027-01-01'))
        self.assertEqual(dates('31 Aralık 2026’ya kadar indirim.'),('','2026-12-31'))
        self.assertEqual(dates('Kod 31 Aralık 2026’ya kadar.'),('',''))
        self.assertEqual(dates('31.02.2026–31.03.2026'),('',''))
        self.assertEqual(dates('10–12 Aralık 2026 ve 15–19 Aralık 2026'),('',''))

    def test_links_and_following_only_official_domains(self):
        pages={
            SOURCE[1]:'''<nav><a href="/kampanyalar/ignored/kampanya-detay">Menu</a></nav>
                          <a href="/kampanyalar/yil-sonu/kampanya-detaylari?x=2">Yıl sonu kampanyası</a>
                          <a href="https://bad.example/kampanyalar/foo/kampanya-detay">Kampanya</a>''',
            URL:'''<h1>Yıl sonu indirimi</h1><p>24–31 Aralık 2026 tarihleri arasında
                   tüm DC şarj işlemlerinde %30 indirim.</p><script>bad()</script>''',
        }
        entries,partial=scan(SOURCE,lambda url,host:pages[url])
        self.assertFalse(partial)
        self.assertEqual([(r['url'],r['end']) for r in entries],[(URL,'2026-12-31')])
        self.assertNotIn('bad()',entries[0]['evidence'])
        self.assertEqual(safe_url('https://otopriz.com.tr@evil.test/',URL,'otopriz.com.tr'),'')
        self.assertEqual(safe_url('http://otopriz.com.tr/',URL,'otopriz.com.tr'),'')

    def test_inline_offer_and_detail_failure(self):
        inline=('GIOEV','https://gioev.com/fiyatlandirma',None,r'yılbaş|kampany')
        html='''<h1>Fiyatlar</h1><h2>Yılbaşı kampanyası</h2>
                <p>DC fiyatı 10,99 TL/kWh. 24–31 Aralık 2026 tarihleri arasında geçerli.</p>'''
        entries,partial=scan(inline,lambda url,host:html)
        self.assertFalse(partial)
        self.assertEqual(entries[0]['start'],'2026-12-24')
        def fetch(url,host):
            if url==SOURCE[1]:
                return '<a href="'+URL+'">Yeni kampanya</a><a href="/kampanyalar/x/kampanya-detay">Kampanya</a>'
            if url==URL:
                return '<h1>Yıl sonu indirimi</h1><p>24–31 Aralık 2026 tarihleri arasında %30 indirim tüm DC soketlerde.</p>'
            raise OSError('synthetic')
        self.assertTrue(scan(SOURCE,fetch)[1])
        with self.assertRaises(ValueError):
            scan(SOURCE,lambda url,host:'<h1>Giriş yapın</h1>')

    def test_weekly_transition_and_unavailable_source(self):
        weekly=reconcile({},[outcome('ok',row('24–31 Aralık 2026 %30 indirim'),row('%20 indirim','second'))],TODAY)
        self.assertEqual({r['status'] for r in weekly['items']},{'new'})
        outage=reconcile(weekly,[outcome('error')],'2026-12-28T09:23:00+03:00')
        self.assertEqual({r['status'] for r in outage['items']},{'new'})
        change=reconcile(outage,[outcome('ok',row('24–31 Aralık 2026 %25 indirim'))],'2026-12-29T09:23:00+03:00')
        self.assertEqual({r['status'] for r in change['items']},{'changed','missing'})
        changed=next(r for r in change['items'] if r['status']=='changed')
        self.assertIn('%30',changed['priorEvidence'])
        ended=reconcile(change,[outcome('partial')],NEXT)
        self.assertEqual({r['status'] for r in ended['items']},{'ended','missing'})
        self.assertEqual({r['lastSeen'] for r in ended['items']},{TODAY,'2026-12-29T09:23:00+03:00'})
        datetime.fromisoformat(ended['scannedAt'])

if __name__=='__main__':
    unittest.main()
