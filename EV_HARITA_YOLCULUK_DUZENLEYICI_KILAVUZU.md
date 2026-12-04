> **v0.25.0c1:** Hesaplanmış rota olmadan, koridor dışında serbest nokta seçimi ve soru-cevap tabanlı taslak için [Durak Sihirbazı](EV_DURAK_SIHIRBAZI_KILAVUZU.md) kullanılabilir. Aşağıdaki etap bazlı düzenleyici ayrı seçenek olarak korunmuştur.

> **v0.24.0d güncellemesi:** Sabit süre/SOC, eş zamanlı/ardışık mola ve şarj dışı yardımcı tüketim için [yeni kullanım kılavuzu](EV_SURE_MOLA_KILAVUZU.md) geçerlidir. Aşağıdaki önceki sürüm açıklamalarındaki sınırlamalar, yeni kılavuzun kapsadığı özellikler için güncellenmiştir.

# TOSUN v0.24.0b — Harita üzerinden mola ve şarj planlama

## Kurulum

Bu fark paketi v0.24.0a üzerine uygulanır. Önce kişisel JSON yedeğinizi alın. ZIP içindeki dosyaları aynı dizin yapısıyla GitHub deponuza yükleyin. Yeni `ev-map-editor-model.js`, `ev-map-editor-ui.js`, `ev-map-editor.css` dosyalarını kontrol edin. GitHub Pages dağıtımı sonrasında yenileyin (gerekirse Ctrl+F5). Alt bilgide v0.24.0b görünmelidir. Firebase yapılandırması, kurallar, EPDK otomasyonu, API anahtarları ve veri şeması değiştirilmemiştir. Yeni yolculuk kayıtlarında sürüm 0.24.0b olur; eski kayıtlar değiştirilmez.

## Standart kullanıcı akışı

1. Başlangıç, ara durak ve varışı seçin. Hareket zamanını belirleyin, SOC değerini teyit edin, sağlayıcı tercihinizi seçin ve **Rotamı oluştur / güncelle** düğmesini kullanın.
2. İlk plan hazır olunca **Haritada mola ve şarj düzenle** düğmesini kullanın. Aynı düğme hesaplanmış ana güzergâhın harita bölümünde de bulunur. Mavi çizgi, düzenleme sırasında önceki ana yol geometrisini gösterir; taslak henüz yönlendirilmiş yeni rota değildir. Diğer hesaplama, kayıt ve navigasyon kontrolleri geçici olarak kullanılamaz.
3. Hangi **ilk rota etabına** durak eklemek istediğinizi seçin. Özellikle gidiş-dönüşte aynı fiziksel istasyon farklı geçişlere ait olabilir. Harita görünümünü Önerilen DC durakları veya Rota koridorundaki DC adayları olarak seçebilirsiniz. Türkiye geneli görünümü düzenleyici açıkken kapalıdır.
4. Mola için haritaya dokunun veya enlem, boylam girin. Geçiş ya da ziyaret/mola türünü seçin, örneğin "Yemek molası" adını yazın ve 0–1440 tam dakika girin. Konum, seçilen ilk rota etabından en fazla 2 km kuş uçuşu uzak olabilir. Başlangıç/bitiş yakınına mükerrer durak eklemek yerine mevcut durağı düzenleyin. Bu sınır gerçek yol erişimi garantisi değildir.
5. DC için istasyon işaretine dokunun veya **Zorunlu DC şarj** türünü seçerek etap listesinden bir istasyon belirleyin. Adaylar güncel EPDK REST kayıtları, seçili koridor, CCS gücü ve sağlayıcı filtresine göre oluşturulur. İstasyona ulaşılabilirlik ve SOC uygunluğu ancak yeniden hesaplama ile belirlenir; anlık müsaitlik bilinmez. İstasyon seçildiğinde zorunlu durak olarak taslağa eklenir. Şarj hedefi ve süresi algoritma tarafından hesaplanır.
6. **Noktayı taslağa ekle** düğmesini kullanın. Durak sırası ilk rota üzerindeki ilerleme mesafesine göre belirlenir. Birden fazla yeni durak eklenebilir. Mor işaretler zorunlu DC, turkuaz ziyaret/mola, gri geçiş; turuncu geçici serbest konum işaretidir. Rota üzerinde bir taslak noktasına dokunarak veya alttaki listeden Düzenle ile geçiş/ziyaret türünü, adı ve mola süresini değiştirebilirsiniz. Sil ile ara durağı kaldırabilirsiniz. DC değiştirmek için eski zorunlu durağı silip yenisini ekleyin. Başlangıç ve varış giriş ekranından değişir. En fazla 10 manuel ara durak vardır.
7. Taslak değişiklikleri tamamlandığında **Değişiklikleri uygula ve planı güncelle** düğmesine basın. Bütün noktalar doğrulanır; eski rota, enerji ve şarj planı temizlenir. Standart mod, v0.24.0a hesaplama zincirini baştan çalıştırır: rota/rakım, saatlik meteoroloji, enerji/SOC ve şarj optimizasyonu. Gelişmiş modda yalnızca ana rota otomatik hesaplanır; sonraki işlemler gelişmiş ekrandan kullanıcı tarafından başlatılır. Haritada düzenleme sırasında yeni rota/meteoroloji isteği yapılmaz (harita karoları ayrı isteklerdir).
8. Yeni planı kontrol edin. Zorunlu istasyonların sırada olduğunu, mola sürelerinin toplam süreye ve tahmini hava geçiş saatlerine yansıdığını doğrulayın. Şarjlı planı dinamik yol ve hava kontrolünden geçirin; bundan sonra navigasyona aktarın veya yolculuk defterine kaydedin.

## İptal ve hata durumları

Taslağı iptal etmek veya haritayı kapatmak (kullanıcı onaylı kapatma) değişiklikleri atar; uygulanmış eski planı değiştirmez. Menü değişikliği, oturum kapanması, rota veya EPDK kaydının değişmesi taslağı geçersiz kılar. Taslak cihaz belleğinde tutulur, Firebase'e yazılmaz. Uygulama sırasında gerekli istasyon veya sağlayıcı koşulları değişirse taslak uygulanmaz. Uygulanmış yeni girdilerde hesaplama hatası oluşursa eski plan geri gelmez; standart ekranda başarısız aşamadan devam edilebilir. Uygula öncesi araç SOC teyidinin geçerli olması gerekir; geçersiz ise teyit sonrası tekrar hesaplayın.

## Sınırlar ve tasarım kararları

- v0.24.0b, eski rota üzerinde taslak nokta düzenler. Geometri ve gerçek yol sapması uygulama sonrasında hesaplanır. Özellikle aynı etapta çok kez kesişen/tekrarlanan yollar için en yakın geometrik izdüşüm yaklaşık bir sıralama sağlar; doğru etabı/konumu ve son güzergâhı kontrol edin.
- Otomatik şarj istasyonları taslağa zorunlu olarak kopyalanmaz. Seçerek sabitlediğiniz istasyonlar korunur; diğerleri yeni optimizasyonda değişebilir.
- Serbest mola, geçiş ve zorunlu DC desteği mevcut veri modeline dayanır. Kullanıcının belirlediği DC şarj süresi veya hedef SOC, yemek ve şarjın eş zamanlı yapılması, mola sırasında klima tüketimi bu sürümde yoktur; v0.24.0d aşaması içindir.
- Değişiklik türüne göre önbellekli/akıllı tekrar hesaplama v0.24.0c aşamasına bırakılmıştır. Bu sürümde uygulama sonrası standart zincir baştan çalışır; her tıklamada hesaplama yapılmaz.
- Harita gerçek rota seçimi için MapLibre ve OpenStreetMap kullanır. Canlı servis, WebGL, Firebase ve iPhone kabul testi kullanıcı ortamında yapılmalıdır.

## Kullanıcı kabul testi

- İlk planı oluştur; düzenleyiciyi aç; önceki planın navigasyon ve kayıt düğmelerinin erişilemez olduğunu kontrol et.
- İkinci etaba 30 dk yemek molası ekle; ilk etaba bir geçiş noktası ekle; sırayı kontrol et.
- Seçilen molayı 60 dk yap; yeni rota/meteoroloji sorgusu henüz olmamalı. İptal et, eski plan korunmalı.
- Yeniden aç; bir EPDK DC istasyonunu seç; sağlayıcı filtresini ve etap seçimini doğrula.
- Gidiş-dönüş rotasında aynı istasyonu farklı etaplarda seçmeyi dene; yanlış etaba veya aynı geçişe mükerrer eklemeyi kontrol et.
- Birden fazla durak ekleyip topluca uygula. Tüm durakların yeni rotada olması, mola süresi, geçiş saati, enerji ve şarj hedeflerinin değişmesi gerekir.
- Yol ve dinamik hava kontrolünü yap. Google Maps bağlantısındaki bütün durakları kontrol et ve yolculuğu kaydet.
- Mobil cihazda harita sürükleme, yakınlaştırma, taslak seçimi ve kapatma sonrası akıcılığı kontrol et.

## Teknik test

37 JavaScript test dosyası başarılı (gerçek EPDK REST ve önceki kayıt verileri dahil). Yerel Chromium testinde gerçek rota, enerji ve optimizasyon kodu; taklit MapLibre, Worker taşıma katmanı, yol ve hava servisleri ve uygulama veri kaynağı kullanılmıştır. Kontrollü testte 60 dk mola ve zorunlu DC durağı doğru sıraya eklenmiştir; taslakta yol/hava isteği sıfır, uygulama sonrasında bir rota ve bir hava isteği kaydedilmiştir. Canlı API, Firebase, gerçek WebGL ve iPhone performansı doğrulanmamıştır.
