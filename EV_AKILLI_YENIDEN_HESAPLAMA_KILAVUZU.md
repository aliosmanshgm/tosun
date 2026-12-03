> **v0.24.0d güncellemesi:** Sabit süre/SOC, eş zamanlı/ardışık mola ve şarj dışı yardımcı tüketim için [yeni kullanım kılavuzu](EV_SURE_MOLA_KILAVUZU.md) geçerlidir. Aşağıdaki önceki sürüm açıklamalarındaki sınırlamalar, yeni kılavuzun kapsadığı özellikler için güncellenmiştir.

# TOSUN v0.24.0c — Değişikliklere bağlı akıllı yeniden hesaplama

## Kurulum
Bu fark paketi v0.24.0b üzerine uygulanır. Kişisel JSON yedeğini alın; ZIP içindeki dosyaları dizin yapısını koruyarak GitHub deponuza aktarın. Dağıtım sonrası sayfayı yenileyin (gerekirse Ctrl+F5). Alt bilgide v0.24.0c görünmelidir. Firebase, EPDK otomasyonu, API yapılandırması, tarife ve araç kayıt şemaları değişmez. Yeni yolculuklar 0.24.0c olarak etiketlenir, geçmiş kayıtlar değiştirilmez.

## Standart kullanım
- **Rotamı oluştur / güncelle**: geçerli rota/rakım ve saatlik tahmin varsa yeniden kullanır. Her yeni hesapta mevcut şarj planı ve yol doğrulaması geçersiz kılınır; şarj optimizasyonu güncel koşullarla yeniden çalışır. Şimdi modu yeni sorgu anındaki Türkiye saatini dakika hassasiyetinde esas alır. Belirli tarih/saat seçimi korunur.
- **Tüm verileri yeniden sorgula**: ilk güzergâh ile saatlik meteoroloji için önbelleği atlar. Yol ve hava servislerini yeniden çağırır; enerji ve şarj planı yeniden hesaplanır. Gelişmiş modun manuel rota ve hava düğmeleri de yeni istek yapmaya devam eder.
- Hesaplama aşamalarında yeni servis isteği, mevcut veri, bellekten seçilen yeni geçiş saatleri veya yeniden hesaplama bilgisi görünür.
- Harita taslağında servis çağrısı yapılmaz. Toplu uygulamada yeni durakların sırası ve kimliği güncellenir; hesaplama zinciri uygun önbelleği kullanır.

## Bağımlılık ve önbellek politikası
| Değişiklik | Davranış |
|---|---|
| Mola süresi veya durak etiketi | Aynı sıralı koordinatlar için yol ve rakım belleği kullanılır; güncel duraklar, etap zamanı, hava ve enerji yeniden değerlendirilir. |
| Başlangıç, varış veya durak koordinatı/sırası | Yeni yol sorgusu. Hava örnek koordinatları değişmişse yeni hava sorgusu. |
| Hareket zamanı | Yeni geçiş saatlerine göre saatlik hava seçilir; mevcut veri yetersizse yeni istek. |
| Başlangıç SOC, kapasite, enerji parametresi | Yol/hava koşulları değişmemişse bunlar korunur, enerji ve şarj hesabı yenilenir. |
| Sağlayıcı, varış SOC, fiyat veya optimizasyon tercihi | Enerji girdileri ve zamanı değişmediyse mevcut enerji tahmini kullanılabilir; yeni şarj planı hesaplanır. |
| Yalnız strateji seçimi | Daha önce hesaplanan uygulanabilir bütün planlar arasında seçim; yeni sorgu gerekmez. |

Oturum belleğinde yalnız son başarılı ana yol yanıtı (en çok 60 dakika) ve son başarılı tam kapsamlı saatlik meteoroloji yanıtı (en çok 30 dakika) tutulur. Yol eşleşmesi sıralı koordinatların tam eşitliği ve aynı ORS anahtarı; hava eşleşmesi gerçek istek koordinatlarının 5 ondalık basamağa yuvarlanmış sırası ve yeni geçiş saatlerinin tamamının geçerli değerlerle bulunmasıyla yapılır. Yeni durak aynı yol üzerinde ve örnek koordinatları değişmediyse hava belleği kullanılabilir. Eksik rakımlı yol yanıtı önbelleğe alınmaz. Eksik/süresi dolmuş/gelecek zaman damgalı önbellek kullanılmaz. Oturum kapanması veya sayfanın yeniden yüklenmesi önbelleği temizler. Firebase, JSON yedek veya localStorage'a bu yanıtlar yazılmaz. 60/30 dakika sınırları başlangıç tasarım kararıdır; servis verisinin mutlaka değişmediği anlamına gelmez.

Hava örnekleri ilk rota geçiş saatlerine (ziyaretler dahil, şarj molaları hariç) göre seçilir. Nihai seçili DC planının dinamik yol/hava doğrulaması değişmedi: yeni gerçek yol yanıtı ve Open-Meteo isteği kullanılır, şarj molalarıyla saat ve SOC hesabı yenilenir. Bu sürüm son doğrulamayı önbelleğe almaz. İlk plan doğrudan yola çıkma garantisi değildir; gerçek erişim, müsaitlik, trafik ve batarya durumunu kontrol edin.

## Hata ve iptal
Eksik veya başarısız sorgu, eski planı otomatik geri getirmez. HTTP 429 ve diğer hata sonrası aynı girdilerde başarısız aşamadan devam edilir; önceki veri eskimişse önceki aşamaya dönülür. Zorla yenileme başarısız olmuşsa devam işlemi henüz tamamlanmayan sorgularda zorla yenileme tercihini korur. İptal, bekleyen ağ/Worker sonuçlarını geçersiz kılar. Önbelleğin bulunması eski şarj planının doğrulanmış sayılması anlamına gelmez. Harita karoları, adres aramaları ve nihai kontrolün istekleri ana plan sayacına dahil değildir. Çok konumlu Open-Meteo HTTP isteğinin kota ağırlığı servis kurallarına bağlıdır.

## Kabul testi
1. Belirli gelecek hareket saati ve geçerli SOC ile bir ziyaret + zorunlu DC durağı içeren rota oluşturun. İlk hesapta yeni yol ve hava isteği beklenir.
2. Harita düzenleyicisinden yalnız mola süresini değiştirip uygulayın. Aynı rota/rakım, yeni etap geçiş saatleri, güncellenen meteoroloji ve SOC görülmeli; bellek taze ve saatler kapsanıyorsa yeni yol/hava isteği olmamalı.
3. Sadece sağlayıcı tercihini değiştirin. Diğer girdiler sabitse enerji tahmini korunmalı; şarj optimizasyonu yenilenmeli.
4. SOC değiştirip yeniden teyit edin. Enerji/SOC yenilenmeli, taze yol/hava korunmalı.
5. Hareket saatini değiştirin. Saatlik tahminler yeni saate uygun seçilmeli; yeterli değilse yeni hava isteği olmalı.
6. Haritadan yol dışında yeni mola ekleyin veya durağı yeniden sıralayın. Yol sorgusu, hava konumları değiştiyse hava sorgusu yapılmalı.
7. Tüm verileri yeniden sorgula ile yeni yol/hava isteği görüldüğünü kontrol edin. 30/60 dk sınırlarından sonra ilgili sorguların yenilendiğini kontrol edin.
8. Ağ hatası ve iptalde eski navigasyon bağlantısının kullanılmadığını; başarılı devamda yalnız gereken aşamaların çalıştığını kontrol edin.
9. Dinamik nihai kontrolü çalıştırın; Google Maps ve yolculuk kaydı ancak mevcut güvenlik kontrolleri sağlanınca açılmalı.
10. Çıkış/giriş ve sayfa yenilemede önceki oturumun rota/hava belleği kullanılmamalı. Gerçek iPhone, GitHub Pages ve cihazlar arası kayıt uyumunu ayrıca kontrol edin.

## Teknik doğrulama
38 Node.js test dosyası başarıyla tamamlandı (gerçek EPDK dosyalarıyla regresyonlar dahil). Yerel Chromium testinde gerçek rota, enerji ve optimizasyon modelleri; taklit HeiGIT, Open-Meteo, MapLibre, Worker taşıma katmanı ve uygulama depolaması kullanıldı. 60→120 dakika mola, sağlayıcı ve SOC değişimleri, saat değişimi, 30/60 dk süre aşımı, yeni koordinatlar, saat kapsamı eksikliği, 429 sonrası devam ve geciken yanıtın iptali test edildi. Canlı API, WebGL, Firebase ve gerçek iPhone performansı kullanıcı kabulü gerektirir. Sabit süreyle DC şarj, eş zamanlı mola ve yardımcı sistem enerjisi v0.24.0d kapsamındadır.
