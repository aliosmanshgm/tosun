# TOSUN v0.24.0a — Standart yolculuk girişi ve otomatik hesaplama

## Kurulum
Bu fark paketi v0.23.1 üzerine uygulanır. Önce mevcut JSON yedeğini alın. ZIP içindeki dosyaları aynı klasör yapısıyla GitHub deponuza yükleyin. Yeni `ev-guided-planner-model.js`, `ev-guided-planner-ui.js`, `ev-guided-planner.css` dosyalarının da yüklendiğini kontrol edin. GitHub Pages dağıtımı sonrası yenileyin; gerekirse Ctrl+F5. Alt bilgide v0.24.0a görünmelidir. Firebase ayarları, kurallar, EPDK otomasyonu, API anahtarları ve kayıt şeması değişmez. Daha önce kaydedilen yolculukların sürüm alanı değişmez. Yeni yolculuklar 0.24.0a olarak etiketlenir.

## Standart mod
Batarya & Şarj > Akıllı EV Seyahat Asistanı. İlk girişte Standart seçilir. Başlangıç, varsa ara durak ve varış için adres arama sonuçlarından doğru noktayı seçin veya koordinatla arayın. Belirsiz bir adresin ilk sonucu otomatik seçilmez. Geçiş, ziyaret (dakika) ve zorunlu DC istasyonları önceki biçimde desteklenir.

- Hareket zamanı: Şimdi seçilirse Rotamı oluştur / güncelle düğmesine basıldığı anda Türkiye saati dakika hassasiyetinde belirlenir. Belirli tarih ve saat seçeneğinde en fazla 15 gün ileriye gidilebilir; hava modelinin varış zamanı sınırı ayrıca geçerlidir.
- Kayıtlı hareket SOC ve kayıt zamanı gösterilir. Değeri doğrulayın, gerekiyorsa değiştirin ve teyit kutusunu işaretleyin. Araca canlı bağlantı yoktur. Yeni değer yazıldığında teyit kaldırılır.
- Varış SOC hedefi, rezerv sınırından aşağı olamaz. Kapasite, rezerv, maksimum SOC, CCS gücü, arama kapsamı ve diğer teknik değerler mevcut profil/oturum ayarlarından alınır. İlk oturumda otomatik koridor (500 m–10 km) tercih edilir; Gelişmiş moddan değiştirilebilir. Optimizasyon varsayılanı hızlı aramadır. Sağlayıcı listesi rota olmadan güncel EPDK verisinden gelir. Seçili veya hariç tutulan markalar planların tamamına uygulanır.
- Kişisel model otomatik seçeneği varsayılan açıktır. Yeterli kayıt varsa mevcut kişisel tüketim ve DC önerileri uygulanır; yetersizse mevcut standart tüketim referansı ve %85 DC gerçekleşme varsayımı kullanılır. Sayaç teyidi kişisel tercihler altında açıkça işaretlenebilir, otomatik kabul edilmez. Otomatik seçim kapatılırsa gelişmiş moddaki manuel/uygulanmış değerler korunur.

## Tek düğmeyle ilk plan
Sırayla HeiGIT yol geometrisi ve rakım, Open-Meteo saatlik ilk tahmin, enerji/SOC senaryoları ve mevcut EPDK istasyonlarıyla şarj optimizasyonu çalışır. İstenen strateji uygulanabilir değilse alternatif açıkça bildirilir. Tam hava kapsamı yoksa otomatik zincir durur; standart mod hava etkilerini sessizce sıfır kabul etmez. Hata sonrası aynı girdiler korunmuşsa başarısız aşamadan devam edilebilir. Gerekli önceki veri geçersiz olmuşsa daha erken aşamaya dönülür. Yeni hesapta hareket zamanı yeniden belirlenir; hata sonrası devam aynı planın zamanını korur. İptal, geciken yanıtın geri dönmesini engeller ve önceki planı temizler. Optimizasyon bekleme üst sınırı 180 saniyedir; daha fazla süre gerekiyorsa gelişmiş moddan ayrı optimizasyon kullanılabilir.

## Harita ve nihai kontrol
Haritada incele düğmesiyle mevcut v0.23.1 katmanlarını açın; önerilen veya alternatif istasyonlardan ilgili bütün planı seçin. Zorunlu istasyon eklenirse standart mod eski rota ve planı geçersiz kılar, yeni isteği siz Rotamı oluştur / güncelle ile başlatırsınız. Gelişmiş moddaki eski otomatik rota davranışı korunur. Harita kendiliğinden açılmaz (grafik ve karo yükünü kullanıcı belirler). Serbest konumda haritadan ziyaret/mola oluşturma henüz eklenmemiştir.

Son planı yol ve hava servisiyle kontrol et: seçili şarjlı güzergâhı dinamik meteorolojiyle doğrular. Standart modda tam meteoroloji kapsamı, başarılı dinamik doğrulama ve güncel optimizasyon olmadan şarjlı plan için Google Maps ve plan kaydı açılmaz. Şarjsız plan ilk yol geometrisi ve tam meteorolojiye dayanır; şarj molası olmadığı için ilave doğrulama gerekmez. Canlı trafik, doluluk, gerçek şarj gücü ve güvenli erişim garanti edilmez. Google Maps kendi rotasını hesaplar.

## Gelişmiş mod
Üstteki Gelişmiş düğmesi eski tüm ekranları gösterir. Şablonlar, bütçe, detaylı model, tarife ve EPDK yönetimi ile ayrı aşama düğmeleri korunur. Ortak girdiler tek DOM kontrolüdür; moda geçiş değerleri silmez. İleri aşamalarda haritadan mola/süre ve bağımlılık bazlı yeniden hesaplama eklenecek. Bu sürüm her yeni hesapta ilk rota, hava ve enerji zincirini yeniden çalıştırır; yalnızca hata sonrası devamda geçerli önceki aşamalar tekrar sorgulanmaz.

## Kullanıcı kabul testi
1. Standart varsayılan; Gelişmiş ve tekrar Standart geçişinde değerler korunur.
2. Adres arayıp seç, iki veya daha fazla ara nokta ekle; sıralama korunmalı.
3. SOC teyitsiz sorgu başlamamalı; teyit ardından şimdi ile hareket saati güncel olmalı.
4. Gelecek tarih/saat ve sağlayıcı kısıtı; seçilen sağlayıcılar dışındaki otomatik şarjlar planlanmamalı.
5. Kişisel model önerisini yeterli veri varken ve yokken kontrol et; sayaç teyidi açık onay olmalı.
6. Tek düğme ile dört aşama sırayla tamamlanmalı; fiyatı olmayan istasyonlarla ekonomik planın bulunamadığı açıkça bildirilmeli.
7. Harita seçimi, zorunlu istasyon ekleme, planın geçersiz kılınması ve yeni hesap.
8. Yol/hava kontrolü olmadan DC duraklı planın navigasyonu ve kaydı kapalı olmalı. Başarılı dinamik kontrol sonrası açılmalı.
9. Ağ/429 hatasında zincir durmalı. Aynı girdilerle devam et; rota tekrar sorgulanmamalı (önceki aşama geçerliyse).
10. Hesap sırasında iptal veya farklı menü; geciken yanıtlar eski planı geri getirmemeli.
11. Tarife veya SOC değişiminde eski sonuçla navigasyon yapılamamalı. Gerçek iPhone ve bilgisayar ekranlarını, yedekleme ve Firebase senkronizasyonunu ayrıca kontrol edin.

## Teknik test sınırları
Birim/regresyon testleri yerel Node.js ile, tarayıcı testleri gerçek hesaplama kodu ve taklit ORS, Open-Meteo, MapLibre ve Worker taşıma katmanıyla yapıldı. Canlı servisler, gerçek WebGL, gerçek cihaz ve Firebase eşitlemesi kabul testi gerektirir. HGM alternatif rotaları bu sürüme dahil değildir.
