# TOSUN v0.56.9 — Ankara resmî kaynak genişletmesi

Bu güncelleme v0.56.7 veya v0.56.8 üzerine uygulanabilir. ZIP’in içeriğini, `.github` ve `tools` klasörleriyle birlikte TOSUN deponuzun varsayılan dalına yükleyin. Mevcut günlük işe ait dosyanın yolu `.github/workflows/campaign-watch.yml` olarak devam eder.

## Günlük takip

- Ankara’da teyit bekleyen 74 EPDK markasının resmî web adresleri günlük taramaya eklendi. 2 Ocak 2027 EPDK özetindeki 101 marka ve 1.322 halka açık Ankara istasyonu artık bir resmî web kaynağıyla eşleşiyor. Marka, lisans numarası ve resmî site listesi `ANKARA_RESMI_WEB_KAYNAKLARI_V0569.md` dosyasındadır.
- Tarama toplam 104 resmî kaynağı kapsıyor. Trugo, Ovolt, Garanti BBVA ve Ziraat Bankası öncelikli. Diğer Ankara ağları halka açık istasyon sayılarına göre sıralanıyor. GitHub Actions çalışması her gün saat 09.23 TSİ için zamanlanıyor. İlk kontrolü **Actions → TOSUN günlük resmî kampanya kontrolü → Run workflow** yoluyla başlatabilirsiniz.
- TOSUN’da **Tarifeler → Kampanyalar → Günlük kampanya taraması** ekranını açın. **Kaynak durumu ve JSON raporu yükleme** bölümündeki **Kısmi veya okunamadı** seçeneği, otomasyonun okuyamadığı kaynakları ve nedenlerini gösterir.
- Kısmi veya başarısız tarama, önceki duyuruyu kaynaktan kaldırılmış olarak işaretlemez. Geçerli bir bitiş tarihi varsa bitiş durumu tarihe göre hesaplanır. Uygulama içi teklifler varken kamuya açık ayrıntı okunamadığında kaynak satırında uygulama bilgisi gösterilir.
- Resmî sitelerin yayım biçimi değişebilir. Kaynak erişimi ve kampanya bulguları her taramanın tarihli raporunda gösterilir. Rota fiyatlaması, mevcut liste fiyatlarını ve onaylanmış kampanyaları kullanır.

## Kaynak değişiklikleri

- [Zes](https://zes.net/tr/kampanyalar) kampanya sayfasının kendi herkese açık liste yanıtından, [Shell Recharge](https://www.shell.com.tr/suruculer/shellden-avantajli-kampanyalar.html) ise sayfasının herkese açık yayın modelinden okunuyor.
- [Lumicle](https://lumicle.com.tr/kampanyalar/) ve [Varr](https://varr.com.tr/kampanya-ve-duyurular-8) kampanya başlıkları ve görünür koşulları taranıyor. Varr’ın tutarı belirtilmeyen “AC fiyatına DC” duyurusu inceleme için gösterilir. Eksik tutar ve takvim yılı otomatik doldurulmaz.
- [Beefull](https://beefull.com/kampanyalar/), [ŞARJTAK](https://sarjtak.com/bizden-haberler) ve [ECOBOX](https://www.ecoboxsarj.com/haberler) için doğrudan duyuru sayfaları eklendi. [Garanti BBVA Bonus](https://www.bonus.com.tr/kampanyalar/sektor/akaryakit) resmî kampanya ayrıntıları yeniden kontrol edildi.
- [Eşarj](https://esarj.com/) ve [En Yakıt](https://www.enyakit.com.tr/) kaynaklarında, ana sayfa üzerinden eksik kalan duyurular için katalogda tanımlanan resmî doğrudan bağlantılar veya kampanya ortağının resmî duyurusu da kontrol ediliyor.
- Web tarayıcısı yeni kaynaklarda aynı sitedeki en çok bir duyuru listesi ve listede en çok beş kampanya ayrıntısını açar. Kullanılan sayfa sınırı ve HTTP erişim hataları kaynak durumunda görünür.

## Canlı tarama

Son canlı rapor paketteki `campaign-scan.json` dosyasında bulunur.

02.01.2027 23.25 TSİ kontrolünde 14 kaynak tam okundu, 77 kısmi kaldı ve 13 kaynağa erişilemedi. Rapor 49 duyuru kaydı içerir. Bu sayı önceki taramadan korunan, biten ve koşul teyidi gereken kayıtları da kapsar.
Kaynaklar farklı saatlerde yeniden denendiyse her satır kendi kontrol zamanını taşır.

| Önceki kaynak | v0.56.8 | Son kontrol | Son kontrolde okunan | Neden |
| --- | --- | --- | ---: | --- |
| Garanti BBVA | Kısmi | Tam | 2 | İçerik okundu |
| Zes | Okunamadı | Tam | 7 | İçerik okundu |
| NEVA ŞARJ | Okunamadı | Kısmi | 0 | Veri kaynak HTML yanıtında görünmüyor |
| Eşarj | Kısmi | Kısmi | 1 | İçerik ayrıştırılamadı |
| ASTORŞARJ | Kısmi | Kısmi | 0 | Kampanyalar operatör uygulamasında |
| solinved | Kısmi | Kısmi | 0 | Kamuya açık teklif metni bulunamadı |
| Önizşarj | Kısmi | Kısmi | 0 | Kamuya açık teklif metni bulunamadı |
| ŞARJTAK | Kısmi | Kısmi | 0 | Kamuya açık teklif metni bulunamadı |
| ECOBOX | Kısmi | Kısmi | 0 | Kamuya açık teklif metni bulunamadı |
| ERC SİSTEM | Kısmi | Kısmi | 0 | Veri kaynak HTML yanıtında görünmüyor |
| En Yakıt | Kısmi | Kısmi | 2 | İçerik ayrıştırılamadı |
| wat mobilite | Tam | Kısmi | 7 | Duyuru ayrıntısı okunamadı |
| Voltrun | Okunamadı | Okunamadı | 0 | İstek sınırı |
| EVC CHARGE | Kısmi | Kısmi | 0 | Kamuya açık teklif metni bulunamadı |
| Fast-Go | Okunamadı | Okunamadı | 0 | Servis geçici olarak kullanılamadı |
| Beefull | Kısmi | Kısmi | 7 | Sayfa sınırı |
| 5 Şarj | Kısmi | Kısmi | 0 | Veri kaynak HTML yanıtında görünmüyor |
| Shell Recharge | Kısmi | Tam | 2 | İçerik okundu |
| POWERŞARJ | Kısmi | Kısmi | 1 | Kamuya açık teklif metni bulunamadı |
| Lumicle | Okunamadı | Tam | 1 | İçerik okundu |
| Varr | Kısmi | Tam | 1 | İçerik okundu |
