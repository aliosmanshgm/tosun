> **c5-r1:** GEZ’de doğrulanan manuel koordinat aktarımı ana yöntemdir. [GEZ Manuel Aktarım kılavuzu](EV_GEZ_MANUEL_AKTARIM_KILAVUZU.md).

> **c5 güncellemesi:** Tekil GEZ hedefleri, standart paylaşım URL’si, manuel araç/varış teyidi ve yedek DC paylaşımı için [GEZ köprüsü kılavuzuna](EV_TRUMORE_GEZ_KOPRUSU_KILAVUZU.md) bakın. Toplu koordinat metni ve JSON, GEZ içe aktarma biçimi değildir.

> **v0.25.0c4-r2 güncellemesi:** Navigasyon aktarımı varsayılan olarak gerçek yolculuk noktalarını içerir. Keşif geçişi veya bütün teknik sabitlemeler isteğe bağlıdır. Yedek EPDK CCS adayları ayrı listelenir; otomatik aktarılmaz. Ayrıntılar: [sade aktarım ve yedek istasyonlar](EV_SADE_AKTARIM_KILAVUZU.md).

# TOSUN v0.25.0a — Çoklu Platform Navigasyon Aktarım Motoru

## Amaç ve kurulum

v0.24.0 üzerine fark paketidir. ZIP içindeki dosyaları depo kökünde aynı yollarına yükleyin (tests/ dizinini koruyun). Önce araç kayıtlarınızı JSON olarak yedekleyin. Mevcut Firebase yapılandırması, güvenlik kuralları, EPDK otomasyonu, API anahtarları, tarife ve seyahat kayıtları değiştirilmez. PWA önbellek kimliği güncellenir. GitHub Pages dağıtımından sonra sayfayı yenileyin; iPhone PWA'yı kapatıp tekrar açın. Ekranda v0.25.0a görünmelidir. Eski plan kayıtlarının sürüm etiketi değiştirilmez; yeni planlar v0.25.0a olarak kaydedilir.

## Kullanım

1. Akıllı EV Seyahat Planlayıcı'da mevcut standart veya gelişmiş mod ile bir rota ve şarj planı hazırlayın.
2. DC duraklı plan için dinamik yol ve meteoroloji kontrolünü tamamlayın. Standart modda hareket SOC teyidi gerekir. Hava kapsamı tam olmalı; ekonomik hesap bayatlamışsa tekrar optimize edin. Şarjsız plan tam hava kapsamıyla model tahmini olarak aktarılabilir (dinamik yol doğrulaması yapılmış gibi gösterilmez).
3. Nihai sonuçtaki **Rotayı haritaya / araca aktar** düğmesine basın. Aynı panel Gelişmiş modun seyahat asistanı ve şarj optimizasyonu bölümünde de bulunur. Önceki Google Maps hızlı bağlantıları geriye uyumluluk için korunur; yeni ortak panel daha sıkı uygunluk kontrolü yapar.
4. İstediğiniz platformu seçin. Sıralı yolculuk noktaları bölümünden bütün başlangıç, ziyaret, geçiş, otomatik/zorunlu DC şarj ve varış noktalarını kontrol edin. Tekrarlanan fiziksel istasyon farklı bir geçiş olarak kalır. Aynı konumdaki birleşik faaliyetler mevcut yolculuk motorunun temsilini korur.
5. Harici navigasyon kendi yol geometrisini hesaplar. TOSUN'un zaman, SOC, fiyat, hava ve enerji modelini harici uygulamaya dayatamaz. Yola çıkmadan önce bütün durakların ve seçilen yolun korunup korunmadığını kontrol edin. Hareket halinde ekrana müdahale etmeyin.

## Platformlar ve sınırlar

| Platform | Yeni paneldeki seçenek | Sınır / durum |
|---|---|---|
| Google Maps | HTTPS tek rota, uygulama bölümleri, mobil uyumlu bölümler | Tek URL en çok 9 ara nokta (mobil tarayıcı 3), 2048 karakter. Sınır aşılırsa durak kesilmez; her bölümün bitişi sonraki bölümün başlangıcıdır. |
| Apple Haritalar | Unified Maps URL, tekrar eden `waypoint`, eski cihaz için iki noktalı etaplar | iOS 18.4 / macOS 15.4 ve sonrası yeni standart. TOSUN bu sürümde 8 ara nokta ve 2048 karakterlik ihtiyatlı kendi sınırını kullanır; Apple'ın belgelenmiş kesin platform sınırı olduğu iddia edilmez. |
| Yandex Maps | HTTPS `rtext` / `rtt=auto`, iki noktalı etap bağlantıları | İki noktalı web bağlantısı belgelenmiştir. Birleşik web rotası 8 ara noktaya kadar deneme olarak sunulur; gerçek cihazda tüm noktaların kabulü doğrulanmamıştır. Etaplar veri kaybını önleyen yedektir. |
| Yandex Navigasyon | Yetkili entegrasyon için motorun `yandexNavigatorRequest()` fonksiyonu | Doğrudan `yandexnavi://` aktarımı erişim anahtarı ve `client`/`signature` gerektirir. Anahtar yok; bu sürümde unsigned link çalıştırılmaz ve gizli anahtar tarayıcıya konmaz. |
| Trumore Gez / Togg | Koordinat listesi, telefon paylaşım menüsü, TOSUN JSON | Doğrudan araca gönderim veya Trumore'un JSON içe aktarımı doğrulanmadı. JSON yalnızca TOSUN'a ait genel dışa aktarım şemasıdır. Telefon paylaşım menüsünde Trumore'un görünmesi/konum kabulü gerçek cihaz testi gerektirir. |

Apple ve Google URL oluşturma için yeni API anahtarı kullanılmaz. Yandex web bağlantısı üretimi bir rota API sorgusu değildir. Doğrudan Navigator için ayrı yetkilendirme gerekir. Yeni panel açıldığında otomatik ağ sorgusu yapılmaz; kullanıcı harici bir bağlantıyı açtığında o hizmete koordinatları gönderir.

## Sıradaki hedef ve dosyalar

Sıradaki hedef seçicisinden yolculuk sırasındaki bir hedefi seçin. Bağlantılar planlanan önceki noktadan seçili hedefe olan etabı açar; canlı konum izlenmez ve uygulama otomatik etap ilerletmez. Hedefin koordinatını ayrı kopyalayabilirsiniz.

- **Pano:** Tüm noktalar isimleri ve sıralarıyla `enlem,boylam` biçiminde, altı ondalık basamakla paylaşılır. Bu yuvarlama konum doğruluğu garantisi değildir. Pano izni yoksa metin seçilir ve elle kopyalanabilir.
- **Paylaşım:** Web Share API destekli cihazda sistem paylaşım menüsü açılır; desteklenmezse panoya kopyalama denenir. Hedef uygulamanın içe aktarımı garanti edilmez.
- **JSON:** `tosun-navigation-export/1` şeması, sıralı `points`, `lat`, `lng`, mola ve DC bilgileri. Trumore'a özel protokol değildir; fiyat/hesap anahtarı/Firebase kimlik bilgisi içermez.
- **GPX:** Sıralı `rtept` ve mevcut yol geometrisinin `trkpt` noktaları; XML olarak güvenli yazılır. **GeoJSON:** LineString ve sıralı Point özellikleri; koordinatlar `[boylam,enlem]` biçimindedir. Geometri dinamik kontrol tamamlandıysa onun rotasından, şarjsız tahminde ilk rotadan gelir. Dosya, navigasyonun içe aktarma desteğine bağlıdır; c4 doğrulaması tamamlandıysa teknik sabitleme noktaları ayrıca aktarılır; gerçek mola veya şarj değildir.

## Veri güvenliği ve güncellik

Ortak motor mevcut `orderedEvents()` ve yolculuk snapshot'ını kullanır. Eksik veya tutarsız koordinat, eksik şarj durağı, doğrulanmamış DC planı, eksik hava kapsamı veya güncel olmayan tarife optimizasyonu reddedilir. Hesap/harita taslağı sürerken panel kapalıdır. Plan seçimi, girdiler veya oturum değişince açık panel kapanır ve koordinat/bağlantılar bellekten temizlenir. Her tıklamadan önce aktif plan yeniden kontrol edilir. Daha önce kullanıcının indirdiği/kopyaladığı dosya ve bağlantıları geri almak mümkün değildir. Aktarım motoru Firebase'e veri yazmaz veya yeni bir kişisel kayıt alanı açmaz.

## Kabul testi (gerçek cihaz)

- Sürüm, önceki kayıtlar, EPDK ve mevcut seyahat planlama akışı korunuyor mu?
- Şarjlı ön planda panel kapalı mı? Dinamik kontrol sonrası açılıyor mu? SOC teyidi kaldırıldığında kapanıyor mu?
- Ankara–Germencik gibi 5 ara noktalı bir plan: Google tek bağlantıda bütün 5 noktayı içeriyor mu? Mobil yedek bölümler eksiksiz mi?
- Google 10+ ara noktada tek bağlantı yerine bütün sıralı bölümleri gösteriyor mu?
- Apple güncel iPhone'da bütün ara noktaları alıyor mu? Eski cihaz etap bağlantıları doğru mu?
- Yandex web çok noktalı denemede tüm noktalar korunuyor mu? Değilse iki noktalı etaplarla kontrol edin. Doğrudan Navigator yetkilendirmesi beklemede.
- Trumore için pano kopyalama ve telefon paylaşım menüsü: Trumore listeleniyor mu? Konum/metin kabul ediyor mu? Kabul edilmediğinde manuel koordinat girişi kullanılabilir mi?
- Gidiş-dönüşte aynı istasyon iki ayrı geçiş olarak korunuyor mu?
- GPX ve GeoJSON dışa aktarıldığında rota çizgisi ve durak sırası doğru mu? JSON'da lat/lng ters çevrilmemiş mi?
- Plan değiştirme, yeniden hesaplama, başarısız doğrulama, harita taslağı ve çıkışta panel kapanıyor mu?
- iPhone dikey/yatay görünüm, açık/koyu tema, PWA ve masaüstünde kaydırma ve Kapat düğmesi doğru mu?

## Teknik kaynaklar ve sonraki aşama

- Google Maps URLs: https://developers.google.com/maps/documentation/urls/get-started
- Apple Unified Maps URLs: https://developer.apple.com/documentation/mapkit/unified-map-urls
- Yandex Maps web: https://yandex.com/dev/yandex-apps-launch-maps/doc/en/concepts/yandexmaps-web
- Yandex Navigator yetkilendirme: https://yandex.com/dev/yandex-apps-launch/navigator ve https://yandex.com/dev/navigator/doc/ru/concepts/navigator-commercial-use-signature

Bu aşama sadece aktarım motorudur. Alternatif yol güzergâhları, OSRM sağlayıcı katmanı ve güzergâh koruma/sabitleme noktaları v0.25.0b–f için beklemektedir. Canlı Google/Apple/Yandex/Trumore ve iPhone PWA kabulü henüz yapılmadı. Otomatik testler ve Chromium arayüz testi sentetik planlar, gerçek motor ve taklit uygulama durumuyla yürütülmüştür.
