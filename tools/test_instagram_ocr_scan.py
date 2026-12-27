from datetime import datetime
from unittest import TestCase

from campaign_scan import candidate, dates
from instagram_ocr import analyze_post, download_image, media_rows
from instagram_scan import sync_instagram


class InstagramOcrTest(TestCase):
    def test_compilation_table_and_conditions(self):
        text = """24–31 Aralık 2026
        Eşarj DC %20 indirim
        Yalnızca mobil uygulama ile geçerli
        Voltrun AC 9,90 TL/kWh DC 10,90 TL/kWh
        WAT Mobilite DC 2 TL/kWh indirim"""
        rows = media_rows(text, '', 2, dates)
        self.assertEqual([(r['operator'], r['kind'], r['method'], r['value']) for r in rows], [
            ('Eşarj', 'DC', 'percent', 20), ('Voltrun', 'AC', 'fixed', 9.9),
            ('Voltrun', 'DC', 'fixed', 10.9), ('wat mobilite', 'DC', 'amount', 2),
        ])
        self.assertIn('mobil uygulama', rows[0]['conditions'])
        self.assertTrue(all(r['start'] == '2026-12-24' and r['end'] == '2026-12-31' for r in rows))
        self.assertTrue(all(r['slide'] == 2 for r in rows))

    def test_ambiguous_rows_do_not_prefill_effective_prices(self):
        for line in ('Zes ve Trugo %20 ve %30', 'DC %25 nakit iade', 'DC 10,90 TL/kWh normal fiyat'):
            with self.subTest(line=line):
                self.assertTrue(all(not row['method'] for row in media_rows(line, '', 1, dates)))

    def test_live_compilation_rows_do_not_borrow_brand_or_period(self):
        rows = media_rows('''1 Trugo Togg Kullanıcılarına Özel %20 1-31 Aralik 2026
        4 Otopriz Ayın Son Günü Tüm DC'lerde %30 31 Aralik 2026
        5 ChargeMate ilk 3 Şarj indirimli %20 - %25 - %30 1-31 Aralik 2026
        6 ChargeSquare Her Pazar %25 31 Ocak 2027
        Şarj süresi (%10-%80/DC)
        ew 35 %%10 431''', '', 1, dates)
        self.assertEqual((rows[0]['operator'], rows[0]['start'], rows[0]['end']),
                         ('Trugo', '2026-12-01', '2026-12-31'))
        self.assertEqual((rows[1]['operator'], rows[1]['start'], rows[1]['end']),
                         ('Otopriz', '', '2026-12-31'))
        self.assertTrue(all(row['operator'] == '' and row['method'] == '' for row in rows[2:5]))
        self.assertEqual((rows[5]['operator'], rows[5]['end']), ('', ''))
        self.assertEqual(len(rows), 6)

    def test_carousel_cache_and_cdn_boundary(self):
        post = {'id': '10', 'media_type': 'CAROUSEL_ALBUM', 'children': {'data': [
            {'id': '11', 'media_type': 'VIDEO'},
            {'id': '12', 'media_type': 'IMAGE', 'media_url': 'https://x.cdninstagram.com/picture'},
        ]}}
        first = analyze_post(post, 'Eşarj', dates, ocr=lambda _: 'DC %20 indirim', download=lambda _: b'fixture')
        self.assertEqual(first['rows'][0]['slide'], 2)
        post['children']['data'][1]['media_url'] += '?signature=rotated'
        self.assertIs(analyze_post(post, 'Eşarj', dates, first, download=lambda _: self.fail('Downloaded again')), first)
        for url in ('http://a.fbcdn.net/image', 'https://fbcdn.net.example.org/img', 'https://127.0.0.1/image'):
            with self.subTest(url=url), self.assertRaises(ValueError):
                download_image(url)

    def test_report_retains_caption_when_image_unavailable(self):
        now = datetime.fromisoformat('2026-12-27T09:23:00+03:00')
        targets = [{'slot': 'esarj', 'label': 'Eşarj', 'operator': 'Eşarj', 'handle': 'esarj'}]
        photo = {'id': '11', 'media_type': 'IMAGE', 'timestamp': now.isoformat(),
                 'permalink': 'https://www.instagram.com/p/esarj_example/', 'caption': 'DC şarjda %20 indirim'}
        def fetch(handle, config):
            return {'business_discovery': {'username': handle, 'media': {'data': [photo]}}}

        output = sync_instagram(targets, {}, now, candidate, ('test', '1234', 'v27.0'), fetch, dates)
        item = output['items'][0]
        self.assertEqual(item['visual']['status'], 'unavailable')
        self.assertEqual(item['signal'], 'text')
        self.assertIn('%20', item['evidence'])
