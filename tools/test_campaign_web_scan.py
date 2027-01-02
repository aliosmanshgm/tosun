import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from campaign_scan import CATALOG, Page, SOURCES, reconcile, scan, web_candidate
from campaign_web_directory import prioritize, refresh_registry

STAMP = '2027-01-02T09:23:00+03:00'
NEXT = '2027-01-03T09:23:00+03:00'


def source(operator):
    return next(entry for entry in SOURCES if entry[0] == operator)


class CampaignWebTest(unittest.TestCase):
    def test_bank_accrual_period_is_separate_from_spending_period(self):
        name = 'Garanti BBVA'
        listing = CATALOG[name]['url']
        link = 'https://www.bonus.com.tr/kampanyalar/ovolt-bonus'
        pages = {
            listing: '''<a href="/kampanyalar/ovolt-bonus">Ovolt 75 TL bonus</a>
                        <a href="/kampanyalar/petrol">Petrol Ofisi 500 TL bonus</a>''',
            link: '''<h1>Ovolt'ta 75 TL Bonus</h1>
                     <p>Ovolt şarj istasyonunda 350 TL ve üzeri ödemeye 75 TL bonus.</p>
                     <h2>KAMPANYA BAŞLANGIÇ VE BİTİŞ</h2><p>1 - 31 Ocak 2027</p>
                     <h2>BONUS GEÇERLİLİK TARİHİ</h2><p>5 Şubat - 5 Mart 2027</p>
                     <h2>Diğer kampanyalar</h2><p>Market bonusu 300 TL.</p>''',
        }
        items, partial = scan(source(name), lambda url, host: pages[url])
        self.assertFalse(partial)
        self.assertEqual(len(items), 1)
        result = items[0]
        self.assertEqual((result['start'], result['end']), ('2027-01-01', '2027-01-31'))
        self.assertEqual((result['benefit'], result['minimum'], result['networks']), ('reward','350 TL',['Ovolt']))
        self.assertNotIn('Market', result['evidence'])

    def test_ovolt_exposes_coupon_threshold_and_reward(self):
        html = '''<h3>Yeni yıla özel Voltpuan</h3>
                  <p>29 Aralık 2026 – 3 Ocak 2027 arasında “ovolt27” kampanya kodu
                  ile 400 TL ve üzeri şarja 50 TL Voltpuan kazanılır.</p>
                  <h3>Yeni Üyelere Özel 50 TL VoltPuan Kampanyası</h3>
                  <p>Kampanya Süresi: 15 Ekim – 31 Aralık 2026 geçerlidir.</p>
                  <p>Voltpuan son kullanma tarihi 31 Ocak 2027’ye kadar.</p>'''
        entries, partial = scan(source('Ovolt'),lambda url,host:html)
        self.assertFalse(partial)
        self.assertEqual(len(entries),2)
        first,second = entries
        self.assertEqual((first['end'],first['coupon'],first['minimum'],first['benefit']),
                         ('2027-01-03','ovolt27','400 TL','reward'))
        self.assertEqual(second['end'],'2026-12-31')

    def test_trugo_fingerprint_and_marketing_filter(self):
        name = 'Trugo'
        base = CATALOG[name]['url']
        clean_url = base+'individual/news/renewable'
        offer_url = base+'individual/news/offer'
        pages = {
            base: '''<a href="/individual/news/renewable">Enerji avantajı</a>
                     <a href="/individual/news/offer">%20 indirim</a>''',
            clean_url: '<h1>Temiz enerji fırsatı</h1><p>Trugo ile %100 yenilenebilir enerji.</p>',
            offer_url: '<h1>%20 indirim</h1><p>Togg sahiplerine DC şarjda %20 indirim.</p>',
        }
        items,_ = scan(source(name),lambda url, host:pages[url])
        self.assertEqual([item['url'] for item in items],[offer_url])
        first = items[0]
        with_header=Page('<header><p>Yeni menü %45 yatırım</p></header>'+pages[offer_url])
        clean=web_candidate(name,offer_url,'/individual/news/offer','%20 indirim',with_header.blocks)
        self.assertEqual(first['fingerprint'],clean['fingerprint'])
        limited=web_candidate(name,offer_url,'/individual/news/offer','%20 indirim',
            Page('<h1>%20 indirim</h1><p>Yalnız Togg sahiplerine Ankara’da DC şarjda %20 indirim.</p>').blocks)
        old = reconcile({},[(name,base,'ok',[first])],STAMP)
        same = reconcile(old,[(name,base,'ok',[clean])],NEXT)
        self.assertEqual(same['items'][0]['changedAt'],STAMP)
        change = reconcile(old,[(name,base,'ok',[limited])],NEXT)
        self.assertEqual(change['items'][0]['status'],'changed')
        failed = reconcile(old,[(name,base,'error',[])],NEXT)
        self.assertEqual(failed['sources'][0]['lastSuccessAt'],STAMP)
        self.assertEqual(failed['items'][0]['lastSeen'],STAMP)

    def test_registry_excludes_private_rows_and_prioritizes_ankara(self):
        def row(number, brand, address, service='HALKA_ACIK'):
            return {'sarjIstasyonuNo': f'ŞRJ/{number}', 'hizmetSekli': service,
                    'adres': address, 'marka': brand, 'soketler': []}
        raw = {'statusCode': 200, 'numRows': 4, 'data': [
            row(1,'ovolt','ÇANKAYA / ANKARA'),row(2,'Ovolt','ALTINDAĞ / ANKARA'),
            row(3,'Trugo','BOLU / BOLU'),row(4,'Gizli Marka','ÇANKAYA / ANKARA','OZEL'),
        ]}
        with TemporaryDirectory() as directory:
            filename=Path(directory)/'epdk.json'
            filename.write_text(json.dumps(raw),encoding='utf-8')
            registry=refresh_registry({},STAMP,filename)
        self.assertEqual(registry['status'],'ok')
        order, result=prioritize(CATALOG,registry)
        self.assertLess(order.index('Ovolt'),order.index('Trugo'))
        self.assertEqual(result['operators'][0],{'brand':'Ovolt','national':2,'ankara':2,'source':'Ovolt'})
        self.assertNotIn('Gizli Marka',str(result))
        self.assertNotIn('ÇANKAYA',str(result))
        with patch('campaign_web_directory.subprocess.run') as runner:
            self.assertEqual(refresh_registry(registry,NEXT),registry)
            stalled={'status':'error','attemptedAt':STAMP,'brands':[]}
            self.assertEqual(refresh_registry(stalled,STAMP),stalled)
        runner.assert_not_called()


if __name__ == '__main__':
    unittest.main()
