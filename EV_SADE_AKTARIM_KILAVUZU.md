> **c5-r1:** Yedek DC için tekil koordinat kopyalama ana yöntemdir; deneysel paylaşım ayrıca bulunur. [GEZ Manuel Aktarım kılavuzu](EV_GEZ_MANUEL_AKTARIM_KILAVUZU.md).

> **c5:** Yedek adaylar tekil GEZ paylaşımı için seçilebilir ancak plana otomatik eklenmez; [GEZ köprüsü](EV_TRUMORE_GEZ_KOPRUSU_KILAVUZU.md).

# TOSUN v0.25.0c4-r2 — Sade navigasyon aktarımı ve yedek DC istasyonları

## Kurulum ve kullanım

c4-r1 üzerine fark güncellemesidir; ZIP içindeki dosyaları depo kökünde mevcut yollarına yükleyin. Önce araç verilerini JSON olarak yedekleyin. Alt bilgi v0.25.0c4-r2 olmalı; site verilerini silmeyin. Güzergâh sabitleme, etap sınırı ve nihai EV doğrulaması değişmedi. Başarısız doğrulamada aktarım hâlâ kapalıdır.

- **Rotayı haritaya / araca aktar** düğmesini doğrulanmış plandan açın. Başlangıç, varış, kullanıcı tarafından belirlenen ara noktalar ve seçilmiş zorunlu/otomatik DC durakları varsayılan listeye dahildir. Otomatik teknik sabitlemeler ile alternatif keşif geçişi gerçek durak değildir.
- Aktarım kapsamını isteğe bağlı olarak **Gerçek noktalar + seçilen keşif geçişi** (keşif varsa) veya **Gerçek noktalar + tüm teknik sabitlemeler** yapın. Mod değişimi harici bağlantıları, sıradaki hedefi, koordinat metnini ve dışa aktarımları birlikte yeniler. Panel her açılışta sade moda döner. Google Maps hızlı bağlantısı yalnız gerçek noktaları kullanır.
- GPX track ve GeoJSON LineString her modda tam hesaplanan yol geometrisini taşır; sıralı rota noktaları seçili kapsama göre değişir. JSON TOSUN formatıdır. Google/Apple/Yandex ve telefon paylaşım hedefi kendi rotasını hesaplayabilir; teknik noktalar dahil edilse bile aynı yol garanti değildir. GEZ doğrudan aktarım protokolü bu sürümde eklenmedi.
- **Rota üzerindeki yedek DC şarj istasyonları** bölümünü açın. Yerel EPDK verilerinden planlamaya uygun, koordinatı kabul edilmiş CCS istasyonları hesaplanan son yolun (şarjsız tahminde kullanılan yolun) 1/3/5/10 km kuş uçuşu koridorunda listelenir. Varsayılan 5 km; mevcut minimum CCS güç tercihi uygulanır. Tüm markalar gösterilir; maliyet stratejisi filtreleri yedek listeyi kısıtlamaz. Planlı istasyon kimliği veya 5 m yakınındaki kayıtlar listeden çıkarılır, aynı kimlik ve koordinat tekrarları birleştirilir. Yaklaşık güzergâh kilometresi en yakın izdüşümün geometrik uzunluk oranından hesaplanır; döngülü/tekrarlanan güzergâhlarda yalnız en yakın geçiş temsil edilir. Bu gerçek yol sapması veya erişim mesafesi değildir.
- Yedek liste ilk 50 satırı gösterir; sonraki 50 düğmesiyle devam eder. Yerel koordinat görünümü hesaplanan yolu (ekran için örneklenmiş), planlı DC ve tüm filtrelenmiş yedek noktaları çizer. Şehir/yol altlığı yoktur. İstasyon konum bağlantısı yalnız kullanıcı tıkladığında Google Maps'e koordinatı gönderir.
- Yedekler şarj planı, navigasyon hedefleri veya dışa aktarılan rota noktaları değildir. SOC, güç gerçekleşmesi, gerçek erişim, müsaitlik ve tarife doğrulaması yapılmaz. İstasyon değiştirmek için TOSUN'da yeni planlama ve gerekli doğrulama yapılmalı. Canlı müsaitlik bilinmiyor.

## Kabul ve regresyon

- Gerçek başlangıç/varış, manuel ziyaret/geçiş ve DC duraklarının sırası değişmemeli. Sade modda teknik nokta yok, keşif modunda varsa tekil keşif geçişi, tam modda tüm teknik noktalar olmalı. Gidiş-dönüşte gerçek tekrarlanan DC durakları korunmalı.
- Modları değiştirdiğinizde Google/Apple/Yandex bağlantıları, sıradaki hedef, pano ve JSON/GPX/GeoJSON noktaları uyumlu olmalı. GPX track her modda aynı kalmalı.
- Yedek liste ve koridor değişikliği gerçek durakları, koordinat metnini veya mevcut planı etkilememeli. Yeni yol/rakım/hava isteği oluşmamalı. Plan değişince ve çıkışta panel kapanmalı.
- `node --test tests/*.test.js` ve `python tools/test-road-alternatives-browser.py` (Chromium, gerçek uygulama ve Worker, taklit servis yanıtı). Canlı navigasyon uygulamaları, istasyon müsaitliği, gerçek cihaz/iPhone GEZ kabulü bu çalışmada yapılmadı.

Firebase, araç veri şeması ve API/önbellek anahtarları değiştirilmedi.
