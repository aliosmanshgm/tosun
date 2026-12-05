> **v0.25.0c4-r1 güncellemesi:** OSRM etap sınırı kontrolü, metre bazlı sınırlı uzlaştırma ve çakışan isteğe bağlı teknik nokta için tek kontrollü tekrar. Ayrıntılar: [OSRM etap düzeltme kılavuzu](EV_OSRM_ETAP_DUZELTME_KILAVUZU.md).

> **v0.25.0b3 güncellemesi:** OSRM ile bağımsız Open-Meteo rakımı ve EV planlama artık kullanılabilir. Bu dokümanın eski sürüm açıklamaları tarihsel kapsamı yansıtır. Güncel kurulum, kısıtlar ve kabul testi için [Bağımsız rakım kılavuzu](EV_BAGIMSIZ_RAKIM_KILAVUZU.md).

# TOSUN v0.25.0b2 — OSRM rota sağlayıcı entegrasyonu

## Kapsam ve kurulum

Bu fark paketi v0.25.0b1-r1 üzerine hazırlanmıştır. Mevcut GitHub deponuza klasör yapısını koruyarak kopyalayın, commit/push yapın. Yeni dosyalar (`tests/ev-osrm.test.js`, `tools/test-osrm-browser.py`, bu kılavuz) da eklenmelidir. Firebase yapılandırması, kuralları ve araç kayıt şeması değişmez. Kurulum öncesi araç JSON yedeği önerilir. GitHub Pages yayımlandığında uygulamayı kapatıp açın; alt bilgide v0.25.0b2 görünmelidir. Eski sürüm kalırsa sayfayı yeniden yükleyin; araç verilerini veya site depolamasını silmeyin. PWA önbellek adı değişmiştir.

## Kullanım

1. Akıllı EV Seyahat Asistanı > **Rota servisi ve API ayarları** bölümünü açın.
2. **Yol rota sağlayıcısı** alanında OSRM (anahtarsız · deneysel) seçin. HeiGIT varsayılan olarak kalır; seçim açık oturum içindir, çıkışta HeiGIT'e döner.
3. Başlangıç/varış koordinatlarını `enlem, boylam` biçiminde girin ve seçin. Örnek başlangıç `39.92077, 32.85411` (Ankara), varış `37.845, 27.839` (Aydın). Metin adres araması için eski HeiGIT/Pelias anahtarı hâlâ gerekir.
4. İsteğe bağlı olarak Afyonkarahisar civarında `38.756, 30.538` koordinatıyla 30 dakikalık ziyaret durağı ekleyin.
5. Standart modda **Yalnız OSRM rotasını hesapla**, Gelişmiş modda **Rota hesapla** düğmesini kullanın. Hareket SOC teyidi gerekmez. Rota ve istasyon ayrıntıları bölümünde yol mesafesi, sürüş ve ziyaret süresi, etaplar görüntülenir; haritada rota ve uygun EPDK CCS adayları gösterilebilir.
6. Rakım b3 aşamasına kadar bilinmez. Rakım KPI'ları boş, enerji/SOC tahmini, otomatik şarj optimizasyonu, nihai EV doğrulaması, EV planının kaydedilmesi ve doğrulanmış plan aktarımı kapalıdır. Gelişmiş moddaki sıradan harita bağlantıları, yalnız girilen yol noktalarını harici uygulamaya iletir; doğrulanmış bir EV planı değildir.
7. Aynı noktalar ve sağlayıcı için önbellek kullanılır; yalnız mola süresi değiştiğinde yeni OSRM çağrısı yapılmaz. **OSRM rotasını yeniden sorgula** ile gerçek yeni çağrı yapılabilir. Önbellek oturum içidir; sağlayıcı değişince temizlenir.
8. HeiGIT'e geri döndüğünüzde noktalar korunur, mevcut rota/hesaplamalar iptal edilir. Yeniden hesaplayınca rakımlı EV iş akışı kullanılabilir.

## API ve veri doğrulama

- `GET https://router.project-osrm.org/route/v1/driving/{lon,lat;lon,lat;...}?overview=full&geometries=geojson&steps=true&alternatives=false&generate_hints=false`
- API anahtarı, Authorization başlığı, gövde veya Firebase kimliği OSRM'ye gönderilmez. Koordinatlar dış hizmete gönderilir ve sunucu günlüklerine kaydedilebilir.
- `code=Ok`, GeoJSON LineString, pozitif mesafe ve süre, sıralı waypoint/leg sayıları ve toplamlar doğrulanır. Etap sınırları adım geometrileri üzerinden belirlenir; aynı koordinatın daha önce geçtiği döngülerde yanlış durak indeksi kullanılmaz. Adım geometrisi bütün rota ile karşılaştırılır; uyumsuz yanıt reddedilir. Mevcut 300 metre yola eşleme sınırı korunur. OSRM koordinatları yalnız 2 boyutludur; yapay sıfır rakım eklenmez.
- `tosun-road-v1` şeması korunur: sağlayıcı kimliği, endpoint, profil, kaynak, geometri, sıralı durak indeksleri, mesafe/süre ve etaplar. `elevationSource=null`. HeiGIT'ten gelen rakımlı sonuçla OSRM'nin sonucu karıştırılmaz.
- Bağlantı merkezi OSRM testini ayrı kaydeder; HeiGIT anahtarını değiştirmek OSRM'nin geçerli rotasını etkilemez.
- Kamu demo servisi için aynı sayfada 1,1 saniye asgari çağrı aralığı ve en çok bir eşzamanlı çağrı. Bağlantı testi ve planlayıcı aynı sınırlayıcıyı paylaşır. Çoklu sekmeler/cihazlar arasında küresel kota uygulanmaz. Otomatik retry, arka plan sorgusu veya otomatik sağlayıcı değiştirme yoktur. HTTP 429, ağ/CORS, geçersiz rota ve 25 saniye zaman aşımı durumları gösterilir.
- Kaynak: [OSRM HTTP API](https://project-osrm.org/docs/v26.5.0/http), [demo servis kullanım koşulları](https://routing.openstreetmap.de/about.html), [OpenStreetMap lisansı](https://www.openstreetmap.org/copyright). Uygun kaynak gösterimi ve harita düzeltme bağlantısı uygulamada bulunur. Demo hizmeti kişisel hafif kullanım içindir; hizmet veya güncellik garantisi yoktur, canlı trafik sağlanmaz. Seri testleri çok sayıda gerçek servis isteğiyle çalıştırmayın.

## Gerçek cihaz kabul testi

| Adım | Beklenen sonuç |
|---|---|
| Ayarlar > API ve Servis Ayarları > OSRM bağlantı testi | Başarılı; 2 etap ve rakım eksik bilgisi. Bağlantı hatasında gerçek hata mesajı. |
| Ankara–Aydın, OSRM seçili | Rota, yol mesafesi ve süre; anahtar veya SOC teyidi gerekmiyor. |
| Afyon ziyaret durağı ekle | 2 etap; 30 dk ziyaret süresi, sürüş süresine ekleniyor. |
| Mola 30→60 dk, normal yeniden hesaplama | Aynı yol geometrisi; 30 dk ek süre; yeni OSRM isteği yok (geçerli önbellekte). |
| Gelişmiş mod / Enerji | Rakım KPI'ları boş; enerji ve şarj hesaplama kapalı. |
| HeiGIT seç, mevcut noktalarla yeniden hesapla | Rota değişebilir; rakım ve normal enerji hesaplaması yeniden etkin. |
| OSRM seç, oturum kapatıp tekrar aç | Geçici yol verileri temizlenir, HeiGIT varsayılan seçili; araç kayıtları yerinde. |

## Yerel doğrulama

- `node --test tests/*.test.js` — 43/43 test dosyası başarılı.
- `python tools/test-routing-provider-browser.py` — Chromium'da taklit HeiGIT yanıtları ile b1 gerileme kontrolü başarılı.
- `python tools/test-osrm-browser.py` — Chromium'da taklit OSRM/HeiGIT yanıtları ile standart mod anahtarsız/soc'siz rota, çok durak, önbellek, kota, ayrı API testi, sağlayıcı değişiminde istek iptali, 429, rakım emniyeti, oturum temizliği başarılı. Tarayıcı JS hatası yok.
- Canlı OSRM HTTP çağrısı bu çalışma ortamında DNS çözümleme hatası nedeniyle doğrulanamadı. Gerçek GitHub Pages ve telefon testi yukarıdaki kabul adımları ile yapılmalıdır. Simülasyon mesafe/süre değerleri gerçek yol ölçümü değildir.

## Sıradaki adım: v0.25.0b3

Bağımsız rakım sağlayıcısı; örnekleme, veri kaynağı ve doğrulaması, gerçek yükselti profili ve enerji/SOC motoruna entegrasyon. OSRM tam EV planı ancak bu veri doğrulanınca etkinleşecektir.
