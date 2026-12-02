> v0.22.3b2 güncellemesi: dar/otomatik koridor, 1 km varsayılan ve toplam ilave yol sınırı için `EV_AKILLI_KORIDOR_KILAVUZU.md` dosyasına bakın. Aşağıdaki eski sürüm koridor örnekleri güncel varsayılanı belirtmez.

> **v0.22.3b1:** Hesaplanmış güzergâhtan zorunlu DC durağı seçimi ve en çok 9 ara noktalı tam Google Maps aktarımı için `EV_GUZERGAH_DC_KILAVUZU.md` geçerlidir. Eski üç nokta sınırı yalnızca mobil tarayıcı yedek bölümlerinde kullanılır.

> **v0.22.3b:** Çok duraklı rota, zorunlu EPDK CCS, planlı ziyaret süresi ve birleşik yol doğrulaması için `EV_COK_DURAK_KILAVUZU.md` güncel kılavuzunu kullanın. Aşağıdaki eski sürüm açıklamaları tarihsel olarak korunmuştur.

> v0.22.2: Akıllı Şarj Durağı Optimizasyonu ve çok noktalı yol doğrulama için `EV_SARJ_DURAGI_KILAVUZU.md` dosyasını okuyun.

> v0.22.1: Rakım, meteoroloji ve enerji/SOC hesabı artık mevcut; güncel kullanım için `EV_ENERJI_KILAVUZU.md` dosyasını okuyun. Aşağıdaki metin önceki sürümün tarihsel kılavuzudur.

> v0.22.0c güncellemesi: EPDK doğrudan tarayıcı testi kapalıdır; OCM ve cihaz önbelleği kullanılır. Bu kılavuzdaki önceki davranışların yerini `ISTASYON_VERI_KILAVUZU.md` içindeki yeni açıklamalar alır.

# TOSUN v0.22.0c — Akıllı EV Rota Planlayıcı (Faz 1)

## Kullanım
1. Mevcut uygulamadan JSON yedeği alın. Aynı GitHub Pages deposu ve Firebase ayarlarıyla dosyaları güncelleyin; veritabanı anahtarı ve şeması değişmedi.
2. Batarya & Şarj > Akıllı EV Rota Planlayıcı. OpenRouteService hesabından kişisel API anahtarı alın ve Ayarlar > API ve Servis Ayarları ekranında girip kaydedin. İsteğe bağlı olarak cihazda LocalStorage ile şifrelenmeden saklanır; kaynak koduna, araç yedeğine veya Firebase'e yazılmaz. Adresleri arayıp sonuç seçin veya `39.92077, 32.85411` gibi enlem,boylam girerek ilgili düğmeye dokunun. Cihaz konumu isteğe bağlıdır.
3. Rota hesapla. Haritayı aç düğmesi MapLibre 4.7.1 ve OpenStreetMap raster karolarını yükler (kişisel, etkileşimli kullanım; toplu indirme yok). Rota özeti ve liste harita bağımsız çalışır.
4. EPDK verisini al / bağlantıyı test et. Resmî URL: https://apigateway.epdk.gov.tr/sarjIstasyonlari . Kurumun servis listesi: https://epdk.gov.tr/Detay/Icerik/3-34680/enerji-donusum-piyasasi-web-servisleri .
5. Doğrudan erişim başarısızsa (örneğin CORS), resmî servis yanıtını tarayıcıda açıp JSON/XML dosyası olarak kaydetmeyi deneyin; dosyayı içe aktarın. Gerçek servis şeması bu geliştirme ortamında alınamadı; alan eşlemesi örneklerle test edilmiş genel bir adaptördür. Gerekirse gerçek yanıt örneği ile uyarlanmalıdır. Normalleştirilmiş JSON da kabul edilir: `[{"id":"example","name":"Örnek (test)","latitude":39.92,"longitude":32.85,"powerKw":120,"connector":"CCS2"}]`. Bu yalnızca şema örneğidir, gerçek istasyon değildir. Sahte/örnek veriler paketlenmemiştir.
6. Rota çevresindeki istasyonları seçili kuş uçuşu mesafe koridorunda görün. Alınma zamanı veri kaynağının güncelleme tarihi değildir. Erişim başarısız olursa önceki oturum verisi korunur ve uyarı gösterilir. Kayıtlar yalnızca oturum belleğindedir. Bilinmeyen güç, soket ve müsaitlik bilgileri açıkça belirtilir.
7. Google/Apple Maps bağlantıları yalnızca başlangıç ve varış noktalarını aktarır; navigasyon uygulamaları farklı rota hesaplayabilir.

## Sınırlar / saha kabul testi
- ORS için kişisel anahtar gerekli; canlı API, tarayıcı CORS ve EPDK gerçek yanıt şeması bu ortamda doğrulanamadı. GitHub Pages'te gerçek anahtarla adres/rota, EPDK erişimi ve iPhone harita testi yapılmalıdır.
- Rota bilgisi için ORS GeoJSON POST kullanılır; yükseklik içeren koordinatlar bir sonraki faz için alınır, enerji hesabı yapılmaz. Canlı trafik, şarj durak optimizasyonu, fiyat, canlı müsaitlik, Open Charge Map yedek kaynak, hava ve SOC tahminleri sonraki aşamalardadır. İstasyon yakınlığı gerçek yol sapması değildir; adayları operatörden kontrol edin.
- Harita ağ gerektirir; çevrimdışı harita yoktur. API anahtarı tarayıcıda kullanıcı tarafından girilir; güvenilmeyen cihazlarda girmeyin. Adres/koordinatlar ORS, harita görünümü karo sağlayıcısı ile paylaşılır. CDN dış bağımlılıktır. OSM kullanım politikası: https://operations.osmfoundation.org/policies/tiles/ .
- Veri şeması, Firebase, mevcut kayıt modülleri değiştirilmedi. Güncellemeyi canlı kayıtlarla test etmeden önce yedek alın.

## Test
`node tests/ev-route.test.js` ve mevcut `tests/*.test.js` dosyaları. Test istasyonları sentetiktir; gerçek EPDK erişiminin kanıtı değildir.

Yerel test sonucu: mevcut dokuz test dosyası (EV rota dahil) başarılı; Chromium yerel sayfa erişimi ortam politikasıyla engellendiği için tarayıcı uçtan uca testi tamamlanamadı.

## v0.22.0a — 30.11.2026
Adres araması ve rota hesaplama yeni HeiGIT API adreslerine tasindi. Eski API adresi Kasim 2026 icin kapatilmak uzere duyurulmustur. Mevcut API anahtari kullanilir. Canli API testi kullanicinin anahtariyla yapilmalidir.
https://ask.openrouteservice.org/t/deprecating-api-openrouteservice-org-in-favour-of-api-heigit-org/7912/
