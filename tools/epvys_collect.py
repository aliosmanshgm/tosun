"""Optional guided collection; normal EPVYS UI only, no quota circumvention.
Install: py -m pip install playwright; py -m playwright install chromium
Run: py tools/epvys_collect.py
"""
from pathlib import Path
from datetime import datetime
from playwright.sync_api import sync_playwright
URL='https://lisans.epdk.gov.tr/epvys-web/faces/pages/lisans/elektrikSarjAgiIsletmeci/sarjIstasyonuOzetSorgula.xhtml'
folder=Path('EPVYS_raporlar')/datetime.now().strftime('%Y%m%d_%H%M%S');folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=False)
    ctx=browser.new_context(accept_downloads=True)
    page=ctx.new_page()
    count=[0]
    def save(download):
        suffix=Path(download.suggested_filename).suffix.lower()
        if suffix not in ('.xls','.xlsx'):
            print('Excel olmayan indirme atlandi:',download.suggested_filename);return
        count[0]+=1
        target=folder/f'rapor_{count[0]:03d}{suffix}'
        download.save_as(target)
        print('Kaydedildi:',target,flush=True)
    page.on('download',save)
    try:
        page.goto(URL,timeout=60000)
        print('Normal web ekraninda sorgulayin, 500 kayit secin. Her sayfada Raporla ve Sonraki dugmelerini kullanin. Dosyalar otomatik numaralanir. Kota veya hata olursa durun. Bitince tarayiciyi kapatin.',flush=True)
        while not page.is_closed():
            try: page.wait_for_timeout(500)
            except Exception: break
    finally:
        browser.close()
print('Toplam indirilen rapor:',count[0], 'Klasor:',folder)
