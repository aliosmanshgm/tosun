# TOSUN v0.27.4b – Logo kütüphanesi kapasite düzeltmesi

## Sorun ve çözüm

v0.27.4a `brand-logo-library.js` dosyasında tüm logo kütüphanesine uygulanan 750.000 karakter PNG veri sınırı ve 1.200.000 karakter JSON sınırı vardı. Bu sınır aşıldığında toplu işlem atomik olarak reddediliyordu; Firebase/Drive hesap kotasının dolduğunu göstermez.

Yeni sürümde:

- Toplam base64 PNG görsel verisi 6.000.000 ASCII bayt, tüm JSON verisi 7.000.000 UTF-8 bayt; 300 marka (silinmiş kayıtlar dahil) ve toplu seçim başına 200 görsel sınırı vardır. Bu, Firebase'in hesap kotası değil, TOSUN uygulama sınırıdır. Yeni limit SDK'nın 16 MB tek yazma sınırının altındadır. Özel Firebase kuralları, Cloud Functions tetikleyicileri ve hesabın gerçek kullanım kotaları ayrıca geçerlidir. Kaynak: https://firebase.google.com/docs/database/usage/limits
- Yeni yüklenen görseller en çok 14.000 karakterlik 96×96 PNG önizleme olarak hazırlanır. İlk PNG zaten sınır içindeyse renkler olduğu gibi kalır; gerektiğinde renk hassasiyeti ve efektif çözünürlük azaltılır. Bu harita önizlemesinde küçük kalite kaybı oluşturabilir; orijinal dosya değişmez ve mevcut Drive arşivleme mekanizması ile saklanabilir. Eski 96×96 PNG kayıtları yeniden sıkıştırılmaz, sürüm kimliği ve kaynakları korunur. Eski yedekler ve eski yerel kayıtlar okunabilir.
- Logo durum satırında aktif logo sayısı, toplam görsel veri kullanımı ve marka kayıt kapasitesi gösterilir. Aşım durumunda sayısal gerekçe ile bütün işlem reddedilir; önceki logolar silinmez.
- Yeni UID kapsamlı IndexedDB önbelleği (`tosun-brand-library-cache-v1/libraries`) kullanılır; eski localStorage önbelleği yalnız yedek okuma için korunur. Yeni büyük kütüphane localStorage'a yazılmaz. Cihazdaki eski logo kaynağı ve arşiv bekleyen orijinal dosyaların ayrı IndexedDB deposu değişmez. Tarayıcı önbellek yazması başarısız olsa da buluttaki logo kayıtları korunur. Oturum kapatıldığında gösterim belleği temizlenir; çevrimdışı kayıtlar yalnız ilgili UID için yüklenir. Uygulamanın mevcut oturum kapısı çevrimdışı giriş davranışını belirler.
- Yedek geri yükleme ve Drive yedek dosyası için 9 MB sınırına geçildi. 4,5 MB üzerindeki Drive JSON yedeklerinde yükleme oturumu açılır; bağlantı hatasında kullanıcı yerel JSON yedeği alıp yeniden deneyebilir. Drive arşiv referansı ekleme işlemi yalnız ilgili marka alt kaydında sürüm kontrollü transaction ile yapılır, bütün kütüphane yeniden yazılmaz. Normal toplu logo yazma işlemi bütünlük için atomik olarak kalır.

## Güncelleme ve tekrar deneme

1. Mevcut tarayıcı verilerini temizlemeden logo JSON yedeğini indir. Kaydettiğin HTML ve görsel klasörünü sakla.
2. ZIP'i aç, bütün uygulama dosyalarını GitHub Pages köküne yükle. Mevcut `firebase-config.js` dosyanı ve Firebase güvenlik kurallarını koru. Sayfa/PWA sürümünün v0.27.4b olduğunu doğrula. Diğer cihazları da güncelle; eski sürüm genişlemiş kütüphaneyi okuyamaz.
3. Şarj Tarifeleri > Sağlayıcı logoları ve harita simgeleri > Toplu logo kaynağı eşleştirmesi bölümünde önceki HTML ve görsel klasörünü yeniden seç. Marka eşleşmelerini kontrol et ve topluca kaydet. Mevcut veya silinmiş bulut kaydı olan markalar otomatik üzerine yazılmaz.
4. Firebase senkronize durumu ve kullanılan kapasiteyi kontrol et. Ardından istersen aynı cihazda **Eksik logoları Drive'a arşivle** ile orijinalleri sakla. Eski ve yalnız küçük kopyası bulunan logolar için 96×96 arşiv seçeneği geçerlidir.
5. Başka cihazda aynı Firebase hesabıyla logo gösterimini doğrula. Drive arşivlemesi için ayrı kullanıcı onayı gerekir.

## Testler ve sınırlamalar

- Node test: 116/116 başarılı. 4,5 MB üstü gerçek PNG verili yapay kütüphane, eski kayıtların korunması, kapasite hatasında atomik ret, yedek geri yükleme, büyük Drive JSON yükleme oturumu ve geçersiz oturum adresi reddi, marka bazında Drive arşiv referansı güncelleme.
- Kontrollü Chromium logo katalog regresyonu başarılı: CORS hata yolu, yerel dosya ve kayıtlı sayfa klasörü, mevcut markanın korunması.
- Kontrollü Chromium kapasite testi başarılı: 1 eski + 176 yeni sentetik marka, 2.287.322 karakter görsel verisi, 2.318.080 UTF-8 bayt JSON, en büyük yeni PNG 12.994 karakter. Bir atomik yazma, eski sürüm korunmuş, yeni kütüphane önbellekten yeniden okunmuş, orijinal dosya korunmuş, farklı UID ayrımı doğrulanmış.
- Bu testlerde Firebase, Drive ve IndexedDB taklitleri kullanılmıştır. Gerçek tarayıcı depolamasını sınamak için sayfa navigasyonu çalışma ortamında engellendi. Gerçek kullanıcı Firebase ve Google OAuth izinleri/kotaları, büyük Drive yükleme oturumunun gerçek HTTP yanıtı, canlı EPDK/TümŞarjlar logosu, WebGL saha testi doğrulanmadı. Eski logo yedeğini saklayın ve gerçek kullanımdaki sonucu kontrol edin.
