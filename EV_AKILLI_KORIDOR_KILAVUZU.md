# TOSUN v0.22.3b2 – Akıllı koridor ve rota sapma yönetimi

## Kurulum

Bu paket v0.22.3b1 üzerine fark paketidir. Önce araç/EPVYS verilerinizi yedekleyin. ZIP içindeki dosyaları aynı yollarla GitHub deponuza aktarın. GitHub Pages dağıtımı sonrası Ctrl+F5 ile yenileyin. Alt bilgide v0.22.3b2 görünmelidir. iPhone ana ekran uygulamasında eski servis işçisi önbelleği varsa sayfayı kapatıp yeniden açın. Firebase yapılandırması, güvenlik kuralları, EPDK otomasyonu ve araç kayıtları değişmez. Yeni API anahtarı gerekmez.

## Koridor seçimi

Akıllı Şarj Durağı Optimizasyonu ve Rota üzerindeki EPDK istasyonları bölümlerinde aynı koridor seçeneği bulunur; değişiklik iki alanı eşitler. Sabit seçenekler: 100 m, 250 m, 500 m, 1 km (varsayılan), 2, 3, 5, 10 ve 20 km. Yarıçap kuş uçuşu mesafedir; yol ağına erişim değildir. Örneğin 100 m'lik arama her iki yandaki 100 m'yi kapsar. İstasyon koordinatı ve yol geometrisinin doğruluğu sonucu etkiler.

Otomatik: 500 m → 1 km → 2 km → 3 km → 5 km → 10 km. Her aşamada mevcut enerji, rezerv, asgari CCS gücü, zorunlu durak ve varsa toplam sapma bütçesi aynı kalır. İlk uygun ön planın bulunduğu aşamada arama durur; daha geniş koridorun daha hızlı plan üretmeyeceği anlamına gelmez. Hızlı mod örnekleyebilir, derin mod uygun adayları örnekleme nedeniyle elemez. Hiç plan yoksa son aşama ve neden gösterilir. Başlangıç SOC rezervin altındaysa genişletme yapılmaz. Otomatik arama yeni EPDK veya rota API sorgusu yapmaz; Web Worker mevcut EPDK verisinden adayları hesaplar. Son koridor haritaya ve etap bazlı istasyon seçimine yansır. Rota, enerji, istasyon veya ayarlar değişince plan geçersiz kılınır; otomatik görüntüleme 500 m'ye döner. Sabit modda kendiliğinden genişleme olmaz.

## Azami toplam ilave yol

İsteğe bağlı 0–50 km (0,1 km adımla) sınır. Boş = sınırsız. Sınır bütün otomatik şarj duraklarının tahmini gidiş-dönüş mesafelerinin toplamıdır; zorunlu manuel şarj durakları ilk rotaya zaten dahil olduğundan tekrar eklenmez. İstasyon başına tahmin = 2 × (kuş uçuşu mesafe × tek yön sapma çarpanı + 0,25 km). Varsayılan çarpan 1,5'tir. Bu 0,25 km tek yön erişim payı ölçüm değildir. İstasyon başına bütçe payı 100 m yukarı yuvarlanır; bu nedenle örneğin 0,74 + 2,75 = 3,49 km tahmini sapmanın bütçe karşılığı 0,8 + 2,8 = 3,6 km'dir. Bu bilinçli muhafazakâr ayrıklaştırma sınırdaki bazı planları eleyebilir. SOC hedefleri de 5 puanlık basamaklarda aranır. Bütçeyi aşan aday/plan, optimizasyonun içinde elenir; algoritma aynı SOC ve durak sayısında süre/sapma açısından baskın olmayan durumları saklar. Derin arama kesin yol ağı optimumu değildir.

## Yol doğrulaması

Planın ön hesaplamasında tahmini toplam sapma ve her otomatik istasyon için tahmini gidiş-dönüş yol gösterilir. Duraklı rotayı yol servisiyle doğrula düğmesi mevcut HeiGIT servisine sıralı tüm durakları gönderir. Yol servisi ile ilk rotanın net mesafe ve sürüş süresi farkı ayrıca gösterilir; bu fark tek tek istasyonlara kesin olarak paylaştırılamaz. Net fark negatif de olabilir (servis farklı yol seçerse). Örneğin ilk rota 400 km, duraklı rota 404 km ise net fark +4 km'dir. Seçilen sınır 3 km ise SOC koşulları uygun olsa bile plan reddedilir ve optimizasyona ait Google Maps bağlantısı açılmaz. Başka planı seçin veya ayarları yeniden hesaplayın; otomatik olarak sınır yükseltilmez ve doğrulama için ek sorgular döngü halinde gönderilmez. Sınır ve SOC koşulları sağlanınca navigasyon aktarımı yeniden mümkündür. İlk rota bağlantısı ayrı bir bağlantıdır, otomatik şarjları içermez. Müsaitlik, gerçek erişim, yol yönü, şarj paylaşımı ve trafik operatörden/haritadan kontrol edilmelidir.

## Kabul testi

1. Aynı güzergâhta 100 m, 500 m, 1 km için aday sayılarını karşılaştırın. 100 m'de bazı istasyonların koordinat hatası yüzünden dışarıda kalabileceğini unutmayın.
2. Otomatik + derin aramayı çalıştırıp denenen koridorları inceleyin; kullanılan koridorun etap istasyon seçiminde de güncellendiğini kontrol edin.
3. 5 km ilave yol sınırı belirleyip plan oluşturun ve yol doğrulaması yapın. Ön tahmin ve yol kontrollü net farkı karşılaştırın. Sınırın altında kalmak tek başına güvenli SOC veya istasyon müsaitliği garantisi değildir.
4. Sınırı veya koridoru değiştirin; eski planın silindiğini kontrol edin. Zorunlu durak sırasının ve Google Maps aktarımının korunduğunu teyit edin.

## Test kapsamı

29 JavaScript test dosyasında kontroller başarılı; ilk EPDK otomasyon testi zaman aşımından sonra gerçek veriyle başarıyla tekrarlandı. Firebase taklit testi başarı mesajı üretti, normal çıkış gözlenmedi. Kontrollü 450 km örnekte 500 m koridorda 1 adayla plan yok, 1 km'de 2 adayla uygun plan var. 7 bütçe değerinde bağımsız tüm kombinasyon hesabı ile karşılaştırma yapıldı. 400→404 km yol kontrolü 3 km sınırında reddedildi. 1440 ve 390 piksel Chromium testlerinde gerçek Worker hesap kodu yerel Blob içinde, taklit EPDK ve HeiGIT yanıtları ile çalıştırıldı; normal HTTP navigasyonu bu ortamda engellendi. Gerçek EPDK verileri sentetik geometriyle ayrıca işlendi. Canlı servis/GitHub Pages ve iPhone kabul testi yapılmadı.
