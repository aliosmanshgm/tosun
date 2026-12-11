# TOSUN v0.27.4a — Logo kaynak erişimi ve toplu aktarım düzeltmesi

## Neden Failed to fetch?

Önceki sürüm, üçüncü taraf logo adresinden tarayıcıda fetch() ile dosya almaya çalışıyordu. Kaynağın CORS izni olmaması, ağ erişiminin kesilmesi veya sunucunun erişimi engellemesi bu hataya neden olabilir. Canlı kaynağın HTTP başlıkları doğrulanamadığı için kesin sebep belirlenmemiştir. v0.27.4a ağ/CORS, HTTP hatası ve zaman aşımı durumlarını ayırır. Kaynak izin veriyorsa doğrudan indirme sürer. Tarayıcı güvenliği kapatılmaz, açık CORS proxy'si kullanılmaz.

## Bir defada toplu logo aktarımı

1. Mevcut TOSUN hesabınızda logo JSON yedeğini indirin. Tarayıcı verisini silmeyin.
2. v0.27.4a paketini mevcut GitHub Pages projenize yükleyin. Güncellenen sürümü kontrol edin; gerekiyorsa Ctrl+F5 ile yeniden yükleyin.
3. Chrome veya Edge ile https://tumsarjlar.com/index.php adresini açın ve sayfanın yüklenmesini bekleyin. Ctrl+S, **Web sayfası, tamamı** türünü seçin (yalnız HTML veya MHTML değil). Tarayıcı bir HTML dosyası ve aynı isimli yardımcı dosya klasörü oluşturur. Site görsellerinin kaydedilmesi tarayıcı ve kaynak erişimine bağlıdır.
4. TOSUN > Şarj Tarifeleri > Sağlayıcı logoları ve harita simgeleri > Toplu logo kaynağı eşleştirmesi bölümünde HTML dosyasını seçin.
5. **Kaydedilmiş sayfanın görsel klasörü** alanından tarayıcının oluşturduğu yardımcı klasörü seçin. Sistem ilk sütun logo dosyalarını ve bilinen hazır katalog adlarını eşleştirir; ilgisiz dosyaları, dış kaynak bağlantılarını ve belirsiz yinelenen dosya adlarını ayıklar. HTML kodu çalıştırılmaz. HTML olmadan yalnız bilinen kaynak dosya adları eşleştirilebilir.
6. EPDK marka önerilerini tek tek kontrol edin; belirsiz satırları atlayın veya doğru markayı seçin. **Seçilen logoları topluca kaydet** düğmesi ve onaydan sonra Firebase'e kaydedilir. Önceden kayıtlı veya silinmiş markalar otomatik değiştirilmez. Dosya başına 2 MB ve toplam 200 aday sınırı korunur. Büyük aktarımlarda mevcut Firebase logo kitaplığı boyut sınırını aşmayacak alt gruplar seçin.
7. Gerekirse **Eksik logoları Drive'a arşivle** işlemini aynı cihazda başlatın. Orijinaller arşivlenene dek kaynak dosyalarını saklayın. Başka cihazlarda aynı hesapla logo senkronizasyonunu kontrol edin.

## Tek logo

Hazır kaynak eşleşmelerinde **Logoyu al** düğmesi kaynak izin veriyorsa doğrudan çalışır. Hata olursa satırdaki **Görseli aç** bağlantısını yeni sekmede açın, görseli bilgisayara kaydedin, aynı satırda açılan dosya alanından seçin ve marka eşlemesini onaylayın. Kaynak görüntüye erişilemiyorsa yetkili marka kaynağından bir PNG/JPG/WebP dosyası edinip normal yükleme yolunu kullanın. Kullanım haklarını kontrol edin.

## Kabul testi

Önceki 114 Node otomatik testinin tamamı başarılı. Kontrollü Chromium testi (`python tools/test-logo-catalog-browser.py`): simüle edilmiş Failed to fetch, satırdan yerel dosya yükleme, kaydedilmiş HTML ve klasörden marka eşleştirme, ilgisiz görsellerin dışlanması, eski kayıtların korunması, onaylı toplu yazma, HTTP 404 ayrımı ve izinli resim yanıtı başarılı. Gerçek TümŞarjlar sayfasının tarayıcıdan tam sayfa kaydı, canlı Firebase/Drive erişimi ve logo kullanım izinleri bu ortamda doğrulanmamıştır. Bu sürüm logoları paketlemez. Firebase/Drive şeması, güvenlik kuralları, tarife/kampanya ve araç kayıtları değiştirilmemiştir.
