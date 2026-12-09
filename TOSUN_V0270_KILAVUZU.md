# TOSUN v0.27.0 — Kararlı Bütünleşik EV Yolculuk Planlama ve Aktarım Altyapısı

## Güncelleme

v0.26.8 üzerine konsolidasyon. v0.26.9 için planlanan rota sadakati ve GEZ iyileştirmelerinin izin gerektirmeyen kısmı bu sürüme alınmıştır. Ayrı v0.26.9 paketi gerekmiyor. Firebase şeması, güvenlik kuralları, eski yolculuk kayıtlarının şema sürümü, servis/bakım/garanti kayıtları ve API anahtarları korunur. Kendi firebase-config.js dosyanızı ve kişisel depo ayarlarınızı koruyun. ZIP kökündeki uygulama dosyalarını GitHub Pages deponuzda güncelleyin. Site verisini silmeyin. PWA uygulamasını tamamen kapatıp yeniden açın ve v0.27.0 sürümünü kontrol edin. Yeni önbellek kapsamı yalnız statik kabuk için geçerlidir.

## Ortak aktarım merkezi

1. TOSUN'da başlangıç, varış, zorunlu durak, hareket SOC, güvenli rezerv, hedef SOC/tolerans ve stratejiyi belirleyin. Akıllı arama varsayılandır; hızlı ve derin arama seçenekleri korunmuştur.
2. Uygun planı oluşturun ve gerekli nihai yol/hava/SOC kontrolünü tamamlayın. HeiGIT veya OSRM planı için Rotayı haritaya / araca aktar düğmesi ortak paneli açar.
3. TomTom seçildiğinde ham TomTom rota verileri için doğrudan aktarım kısıtı devam eder. Bağımsız aktarım köprüsünde kullanıcıya ait veya TomTom'dan bağımsız kaynaktan teyit edilmiş koordinatlar ve EPDK istasyon kayıtlarıyla HeiGIT, OSRM veya ikisi üzerinden yeni bir plan oluşturun. TomTom'un otomatik durakları, geometrisi ve onlardan türetilmiş noktalar köprüye aktarılmaz. Ana TomTom planı korunur.
4. Bağımsız plan doğrulandığında **Ortak navigasyon aktarım merkezini aç** düğmesine basın. Doğrudan plan ile aynı panel açılır; ancak başlık bağımsız aktarımı, sağlayıcı ve SOC özeti ise gerçekten bağımsız hesaplanan planı gösterir.
5. Aktarım kapsamını seçin: varsayılan gerçek duraklar; varsa keşif/teknik noktalar. Google, Apple, Yandex bağlantıları ve platform sınırlarında tüm durakları koruyan etaplar; GEZ manuel hedef teyitleri; yedek EPDK DC adayları; GPX, GeoJSON, JSON ve koordinat listesi ortaktır.
6. Köprü planı yalnız aynı hesap, aynı kaynak girdileri ve 15 dk geçerlilik süresinde kullanılabilir; geçersizleştiğinde ortak panel kapanır. Yeni bir plan için köprüyü yeniden hesaplayın. Yedek DC adayları doğrulanmış alternatif EV planı değildir; müsaitlik, erişim ve SOC güvenliği ayrıca kontrol edilmelidir.

## Rota sadakati

Doğrulanmış bağımsız HeiGIT/OSRM geometrisinde teknik geçişler artık yalnız 1/3, 2/3 örnekleme yerine yolun uçları arasındaki geometrik sapma ve uzun etaplar dikkate alınarak seçilir. Gerçek geometri köşeleri kullanılır. Mevcut sabitleme/keşif noktaları varsa korunur; yeni örnekleme yapılmaz. Etap uçları/gerçek duraklar, sıra ve tam rota çizgisi değişmez. Yalnız doğrulanmış ve sağlayıcı kimliği uyuşan, geçerli sıralı etap geometrilerinde çalışır; en fazla iki yeni nokta/etap, en fazla 24 yeni teknik nokta ve toplam 100 nokta. Teknik noktalar arasında en az yaklaşık 2 km yol mesafesi gözetilir. Bu geometrik bir sezgisel yöntemdir, kavşak/şerit bazlı navigasyon garantisi değildir. Harici uygulamalar yeniden rota hesaplayabilir; her zaman şarj durağı, yol ve mesafeyi kontrol edin. GPX/GeoJSON/JSON rota koordinatlarını 6 ondalık basamakla içerir, alıcı uygulamanın izleyeceği yolu garanti etmez. JSON sağlayıcı kimliğini de belirtir.

## GEZ / Togg

Ortak aktarım panelindeki hedef listesinden sırayla koordinatı kopyalayın, park halindeyken GEZ'de hedefi ekleyin ve manuel teyit verin. GEZ'e ekledim, hedef araçta göründü ve durağa ulaştım/tamamladım durumları birbirinden ayrıdır. Aynı hesap ve aynı hareket zamanı/sıralı hedefler için tarayıcıda son beş teyitli yolculuğun kayıtları tutulur; başka cihazda otomatik eşitlenmez. Teknik geçişler gerçek şarj/mola değildir. Deneysel cihaz paylaşımı hedefin araca ulaştığını kanıtlamaz. Resmî yetkili GEZ rota API'si veya otomatik araç aktarımı bu sürümde yoktur.

## Güvenlik ve sınırlar

Mevcut tam meteoroloji, doğrulama, tarife güncelliği ve TomTom pilot kontrolleri korunmuştur. Aktarım sınırında sağlayıcı tutarlılığı, planlanan hareket SOC, nihai varış SOC, varış toleransı, rezerv ve mevcut etap/şarj SOC değerleri ek olarak kontrol edilir. Rezerv toleransı yoktur. Hedef %45, tolerans 5 ve rezerv %15 ise varış alt sınırı %40'tır. Bu model tahminidir; gerçek yol ve batarya davranışı değişebilir. Şarjsız planın mevcut ön tahmin aktarım koşulları korunur ve ekranda ayrı etiketlenir. TomTom izin cevabı gelene kadar doğrudan dışa aktarım ve arşiv kısıtı sürer. Aktif navigasyon ve sesli yönlendirme eklenmemiştir.

## Test özeti

- Node: 98/98 otomatik model/regresyon testi başarılı (95 önceki + 3 yeni). Yeni testler bağımsız geometrik geçişler, gerçek durak/rota korunması, nokta bütçesi, sağlayıcı uyumsuzluğu ve SOC sınırı ihlallerini kapsar.
- Playwright/Chromium: ortak doğrudan aktarım paneli; bağımsız HeiGIT, OSRM, otomatik sağlayıcı karşılaştırması (gerçek Worker, sentetik yol/rakım/hava yanıtları); ortak navigasyon merkezi; genel sürüm/veri koruma ve altı ekran genişliği; servis yaşam döngüsü, TomTom anahtarının hatırlanması/silinmesi, ortak cihaz konumu (sahte konum ve MapLibre); bakım merkezi testleri başarılı. GEZ yerel teyitleri tekrar açılışta korunur, hesap değişimi ortak paneli kapatır. Eski uzun dinamik doğrulama tarayıcı senaryosu ilk yol/şarj/dinamik SOC kontrolünü tamamladı; tüm senaryosu süre sınırı nedeniyle bitmedi, tam başarı sayılmadı.
- Gerçek Firebase, API anahtarları, gerçek GPS/WebGL, harici navigasyon uygulamalarının yeniden hesapladığı yollar ve Togg cihazı ile canlı test yapılmadı. Bu nedenle kararlı sürüm adayıdır; canlı kullanıcı kabulü gereklidir.

## Son kullanıcı kabulü

Önce Ankara–Sivrihisar (hareket %54, hedef %45, tolerans ±5) veya kendi doğrulanmış güzergâhınızı kullanın. HeiGIT/OSRM ile doğrudan aktarımı; TomTom ile bağımsız köprüyü; GEZ hedef sırasını ve manuel teyitlerin tekrar açılışta korunmasını; teknik noktaların gerçek duraklardan ayrı olduğunu; yedek DC listesini; iki haritada Konumumu göster/Kapat düğmelerini; önceki araç/servis/garanti kayıtlarını doğrulayın. Gerçek cihazlarda harici rotaları planla karşılaştırın. TomTom izin cevabına göre doğrudan aktarım ayrı bir sürümde değerlendirilecektir.
