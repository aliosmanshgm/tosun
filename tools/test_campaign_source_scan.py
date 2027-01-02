import unittest

from campaign_public_feeds import SHELL_CAMPAIGNS, ZES_CAMPAIGNS, shell_detail, shell_listing, zes_active_pages
from campaign_scan import CATALOG, Page, SOURCES, reconcile, scan, web_candidate

STAMP = '2027-01-02T09:23:00+03:00'


def source(name):
    return next(row for row in SOURCES if row[0] == name)


class PublicCampaignSourcesTest(unittest.TestCase):
    def test_lumicle_h5_announcement_keeps_expiration(self):
        html = """<h1>Kampanyalar</h1><h5>Tak Başlat ile %10 İndirim</h5>
                  <p>Lumicle Tak-Başlat kampanyası başladı.</p>
                  <p>31 Aralık 2026’ya kadar DC şarj istasyonlarında %10 indirim.</p>"""
        entries, partial = scan(source('Lumicle'),lambda url,host:html)
        self.assertFalse(partial)
        self.assertEqual((entries[0]['title'],entries[0]['end']),('Tak Başlat ile %10 İndirim','2026-12-31'))

    def test_relative_price_without_amount_is_review_only(self):
        html = '''<h5>Kampanyanız varr!</h5>
                  <p>Seçili istasyonlarda AC fiyatına DC şarj kampanyası yıl sonuna kadar devam ediyor.</p>'''
        entries, partial = scan(source('Varr'), lambda url, host: html)
        self.assertFalse(partial)
        self.assertEqual(len(entries), 1)
        self.assertEqual((entries[0]['benefit'], entries[0]['end'], entries[0]['terms']), ('review', '', []))

    def test_app_only_notice_is_found_after_long_page_content(self):
        article = ''.join(f'<p>İstasyon açıklaması {i}. {"Şarj ağı bilgileri. " * 10}</p>' for i in range(60))
        html = article + '<h5>Güncel ve size özel kampanyalar mobil uygulamada.</h5>'
        diagnostics = set()
        entries, partial = scan(source('ASTORŞARJ'), lambda url, host: html, diagnostics)
        self.assertTrue(partial)
        self.assertFalse(entries)
        self.assertEqual(diagnostics, {'app-only'})

    def test_generic_site_follows_one_official_section_only(self):
        origin = CATALOG['ECOBOX']['url']
        home = origin.removesuffix('/haberler') + '/'
        link = origin
        detail=home+'haberler/sarj-kampanyasi'
        pages={
          home:'<nav><a href="https://else.test/kampanyalar">Sahte</a><a href="/haberler">Haberler</a></nav>',
          link:'<a href="/haberler/sarj-kampanyasi">Şarj Kampanyası</a>',
          detail:'<h1>Şarj kampanyası</h1><p>1–31 Ocak 2027 arasında DC şarjda %15 indirim.</p>',
        }
        web=source('ECOBOX')
        entries,partial=scan((web[0],home,*web[2:]),lambda url,host:pages[url])
        self.assertFalse(partial)
        self.assertEqual([x['url'] for x in entries],[detail])

    def test_zes_uses_bounded_read_only_active_listing(self):
        calls=[]
        def fetch(url,host,payload):
            calls.append(payload)
            self.assertEqual(url,ZES_CAMPAIGNS)
            self.assertEqual(host,'zes.net')
            return '<input id="total-pages" value="4" />'
        result,capped=zes_active_pages(fetch)
        self.assertTrue(capped)
        self.assertEqual(len(calls),2)
        self.assertTrue(all(x['IsEnabled'] and not x['GetAll'] for x in calls))
        self.assertIn('total-pages',result)

    def test_shell_uses_html_terms_instead_of_plain_teaser(self):
        self.assertTrue(SHELL_CAMPAIGNS.endswith('.model.json'))
        url='https://www.shell.com.tr/suruculer/shellden-avantajli-kampanyalar/test.html'
        listing={'children':[{'model':{'title':'Shell Recharge 75 TL bonus','links':[{'value':url}]}},
                             {'model':{'title':'Akaryakıt 100 TL puan','links':[{'value':'/fuel.html'}]}}]}
        self.assertEqual(Page(shell_listing(listing)).links,[(url,'Shell Recharge 75 TL bonus')])
        payload={'model':{'title':'Shell Recharge %50 Bonus','text':'500 TL ve üzeri'},
                 'children':[{'model':{'text':'<p>1–31 Ocak 2027 arasında 600 TL ve üzeri şarja %50 Bonus.</p>'}}]}
        page=Page(shell_detail(payload))
        item=web_candidate('Shell Recharge',url,'/test','Shell Recharge %50 Bonus',page.blocks)
        self.assertEqual((item['minimum'],item['end'],item['benefit']),('600 TL','2027-01-31','reward'))
        self.assertNotIn('500 TL',item['evidence'])

    def test_unavailable_source_preserves_previous_success_and_labels_issue(self):
        row=source('Voltrun')
        previous=reconcile({},[(row[0],row[1],'ok',[])],STAMP)
        report=reconcile(previous,[(row[0],row[1],'error',[],['rate-limited'])],'2027-01-03T09:23:00+03:00')
        self.assertEqual(report['sources'][0]['issues'],['rate-limited'])
        self.assertEqual(report['sources'][0]['lastSuccessAt'],STAMP)


if __name__ == '__main__':
    unittest.main()
