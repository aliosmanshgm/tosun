# TOSUN v0.26.5 — Servis yaşam döngüsü, konum ve TomTom anahtarı

## Kurulum

Tam ZIP içeriğini GitHub Pages deponuza uygulayın. Önce mevcut araç JSON yedeğinizi alın. Kendi Firebase yapılandırmanız farklıysa koruyun. Veri şeması sürümü ve Firebase güvenlik kuralları değiştirilmedi. PWA statik önbelleği v0.26.5 olarak yenilenir. Açık sekme/PWA kapatılıp yeniden açılabilir; site verilerini silmek gerekli değildir.

## 1. Servis dosyası

Servis & Bakım → Dosyalar & gelişmeler → Dosyayı Aç / Gelişme Ekle. Dosya özetinde bildirim tarihi, güncel durum, bağlı randevular, müdahaleler, görüşmeler, açık takipler, bekleyen parçalar ve varsa önceki/tekrarlayan arıza bağlantıları gösterilir. Randevu ve açık bağımlılık kayıtları doğrudan açılabilir.

Dosya durumunu değiştir / gerekçe kaydet bölümünde açık, takipte veya çözüldü durumuna geçilebilir. Gerekçe zorunludur; mevcut gelişme kayıtları dizisine tarihli ve saatli bir durum değişikliği kaydı eklenir. Çözüldü seçilirse mevcut bağımsız açık randevu, parça ve takipler otomatik kapatılmaz; kullanıcı onayı istenir. Yeniden açma eski kayıtları silmez. Eski tarihli randevu kararının yeni tarihli randevu kararını veya daha sonra kaydedilen açık durum değişikliğini geri çevirmesi engellenir. Aynı gün birden fazla karar varsa mevcut karar tarihleri esas alınır; eski kayıtlarda eksik saat bilgisi geriye dönük olarak üretilmez. Yeni alanlar mevcut gelişme kayıtlarının içinde isteğe bağlıdır.

## 2. Cihaz konumu

Yolculuk haritasını açın, sağ üstteki hedef/konum simgesine dokunun. HTTPS ve tarayıcı konum izni gerekir. Konum kontrolü MapLibre GeolocateControl kullanır; mavi cihaz konumu ve yaklaşık doğruluk çemberi gösterilir. Kontrol takibi açıp kapatabilir. Haritayı kapatmak veya oturumdan çıkmak harita kontrolünü kaldırır. Konum yalnız harita üzerinde gösterilir, rota başlangıcını veya SOC'yi otomatik değiştirmez. Başlangıcı ayarlamak için mevcut Cihaz konumum işlemini ayrıca kullanın. Bu konum aracın canlı telemetrisi değildir; telefonu veya bilgisayarı gösterir. Harita sağlayıcısına görünür harita alanının karo istekleri gönderilebilir. TOSUN konumu araç kaydına, JSON'a veya Firebase'e yazmaz.

## 3. TomTom anahtarını hatırlama

Ayarlar → API ve Servis Ayarları → TomTom. Kendi anahtarınızı girin, pilot kullanım koşullarını teyit edin, Bu tarayıcıda hatırla seçeneğini işaretleyin ve Pilot sağlayıcıyı etkinleştir düğmesine basın. Aynı tarayıcıda sayfa yenileme ve yeniden giriş sonrasında anahtar, kaydedilmiş pilot onayıyla otomatik kullanılabilir. Bağlantı testi otomatik başlatılmaz. Hatırlamayı kaldırmak, kaydı diskten kaldırır fakat mevcut açık oturumda kullanmaya devam eder; Kapat / anahtarı temizle anahtarı hem bellekten hem diskten siler. Tarayıcı deposu hatası ekranda bildirilir.

Anahtar GitHub kaynak koduna, Firebase'e, araç yedeğine veya rota arşivine eklenmez; bu tarayıcının siteye özgü localStorage alanında açık metin olarak bulunur. Bu bir şifre kasası değildir. Aynı tarayıcı profiline ve siteye erişen kişiler/komut dosyaları anahtara erişebilir; ortak cihazda hatırlamayın. Farklı cihaz ve tarayıcıda ayrı kurulum gerekir. Site verisi temizlendiğinde kayıt silinir. Sağlayıcı hesabınızda mümkün olan ürün/alan adı kısıtlarını ve kota/harcama korumasını ayarlayın. Pilot rota verisinin saklama ve aktarım kısıtları değişmedi.

## 4. Kabul testleri

- Tamamlanmış eski randevu ve açık muayene uyarısının v0.26.4 ile uyumlu kalması.
- Bir dosyadan bağlı randevuya erişilmesi; gerekçeli kapanış ve yeniden açılışın zaman çizelgesinde görünmesi.
- Kapanış sonrasında gerçekten açık parça/takip kaydının korunması; tarihsel bir randevu kararının yeni durumu değiştirmemesi.
- TomTom anahtarının hatırlanması, sayfa yenilenip yeniden giriş yapılması, silme ve hatırlamama işlemleri.
- Telefon veya bilgisayarda konum izni, mavi konum noktası, doğruluk çemberi ve harita kapatıldığında takibin durması.
- Mevcut yolculuk planlaması ve sağlayıcı seçimi.

77 Node.js test dosyası başarılı. Yeni birleşik tarayıcı testi (sahte depolama, kayıtlar ve MapLibre kontrolü) ile mevcut sürüm tarayıcı regresyonu başarılı. Gerçek GPS, WebGL, TomTom API ve kişisel Firebase kayıtları ile canlı kabul testi yapılmadı.
