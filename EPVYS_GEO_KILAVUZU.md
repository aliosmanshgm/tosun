# TOSUN v0.22.1c — Toplu coğrafi kodlama ve koordinat kalitesi

## Kurulum
- v0.22.1b üzerine bu paketin dosyalarını aynı dizin yapısıyla kopyalayın. Önce araç ve EPVYS JSON yedeklerini alın; site verilerini temizlemeyin.
- Firebase EPVYS bulut durumunu kontrol edin. Önceki aktarım tamamlanmadıysa aynı cihazdan gönderin, diğer cihazlarda bulut kopyasını doğrulayın.
- EPDK Excel dosyalarını tekrar yüklemek gerekmez. Mevcut kullanıcıya ait IndexedDB deposu, Firebase yolu ve veri şeması korunur. Yeni alanlar istasyon satırlarında bulunur.
- Ayarlar > API ve Servis Ayarları bölümünde kendi HeiGIT anahtarınızı kaydedin. Yeni anahtar gerekmiyor.

## Kullanım
1. Akıllı EV Rota Planlayıcı > EPVYS Excel istasyon veritabanı. Henüz kabul edilmemiş kayıt varsa mevcut toplu kabul / OCM eşleştirmeyi kullanın. OCM verisi varsa önce onu kullanmak API isteği sayısını azaltır.
2. İl, marka ve soket filtresini seçin. Örneğin Ankara, DC, 120 kW. Konum filtresini Tümü veya Bekliyor bırakın. Yalnızca kabul edilmiş halka açık, konumsuz ve yeterli adres bilgisi olan kayıtlar işlenir. DC istasyonları önceliklidir.
3. HeiGIT kullanım koşullarını, veri gönderme ve saklama izinlerini ve gerçek hesabın kotasını kontrol edin. Onay kutusunu seçin. 25 sorguyla başlayın, gerekirse 1–100 arasında değiştirin.
4. Seçili kapsamı sorgula. Her kayıt için en fazla bir adres isteği yapılır; başarılı sonuçlar beş kayıtta bir ve parti sonunda IndexedDB'ye yazılır. Duraklat mevcut isteğin tamamlanmasını bekler. Tarayıcı kapatılırsa son kontrol noktasından sonraki en fazla dört tamamlanmış sonuç kaybolabilir; kota sayacı istek öncesi yazılır. Tek cihaz/sekme kullanın.
5. Konum filtresiyle coğrafi kodlama incelemesi veya sonuç yok kayıtlarını görüntüleyin. İncele / konum ekranında sağlayıcı etiketi, koordinat, katman ve güven skoru görünür. Güven skoru doğrulanmış istasyon olasılığı değildir. OSM haritasında ve mümkünse işletmecinin uygulamasında gerçek cihazı doğrulayın.
6. Güçlü sonuçları topluca onayla: yalnızca seçili kapsamdaki, tek adaylı, tam isim, il, adres sözcükleri, bina numarası, venue katmanı ve >=0.95 servis güveni olan, başka istasyonla kimlik/koordinat çakışması bulunmayan kayıtlar uygulanır. Bu eşik bilinçli olarak sıkıdır ve az sayıda sonuç çıkabilir. Adres, yol, ilçe merkezi gibi yaklaşık sonuçlar otomatik rota adayı olmaz. Kullanıcı bağımsız kaynaktan doğruladıysa tekil aday onaylanabilir. Başarısız/sonuçsuz sorguları tekrar deneme seçeneği varsayılan kapalıdır.
7. Parti tamamlandığında / duraklatıldığında ve toplu onaydan sonra mevcut Firebase eşitleme mekanizması çalışır. Yeni bir cihaz açmadan önce bulut eşitleme durumunu kontrol edin. Çakışmada yerel ve bulut kopyaları korunur, mevcut gönder/al işlevleri kullanılır. API anahtarları buluta yazılmaz.

## Kota ve güvenlik
- Uygulamanın cihaz/hesap başına UTC gününde 100 istek sınırı, sorgular arasında en az 3 saniye, varsayılan 25 istek/parti. Bunlar HeiGIT'in resmi kota değerleri değil, başlangıç güvenlik sınırlarıdır. Diğer HeiGIT sorguları ve cihazları bu sayaçta yer almaz. Kota sınırı nedeniyle farklı hesap/cihazla engeli aşmaya çalışmayın.
- HTTP 429 durumunda Retry-After varsa dikkate alınır (en az bir saat), yoksa bir saat bekleme kaydedilir; otomatik yeniden deneme yapılmaz. Yetki, ağ ve sunucu hatalarında da parti durur. Daha sonra servis kotasını doğrulayarak elle devam edin.
- Kayıtlarda yalnızca istasyon adı/adresi gönderilir. Kişisel araç geçmişi, Firebase anahtarı ve kullanıcı kimliği gönderilmez. API anahtarı Authorization başlığında kullanılır. Servis koşullarına aykırıysa toplu sorgu kullanmayın.
- Adres/isim/marka/işletmeci değişirse eski koordinat ve sorgu önerileri geçersiz kılınır. Rota adayları için mevcut kurallar korunur. Fiyat, canlı müsaitlik ve gerçek yol erişimi bu sürümde doğrulanmaz.
- Veri kaynağı: HeiGIT / Pelias, kaynak sağlayıcı ve CC BY-SA 4.0 atfı. Alttaki kaynakların lisans koşullarını da kontrol edin; yeniden yayımlama yetkisi varsayılmaz. https://api.heigit.org/ ; https://giscience.github.io/openrouteservice/api-reference/endpoints/geocoder/ ; https://giscience.github.io/openrouteservice/frequently-asked-questions

## Test kapsamı
15 Node test dosyası; gerçek 500 istasyon / 1.024 soket XLS; sentetik büyük bulut verisi; yeni sorgu modeli, çakışma, 429, kota, adres değişiminde iptal ve bulut JSON dönüşümü. Gerçek API anahtarı ve canlı Firebase ile kabul testi kullanıcı tarafından yapılmalıdır.
