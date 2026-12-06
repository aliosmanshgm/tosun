# TOSUN v0.26.0a — Yeni Dashboard ve Navigasyon Menüsü

## Kurulum

Bu fark paketi v0.25.0d üzerine uygulanır. Önce mevcut araç verilerinin JSON yedeğini alın. ZIP içeriğini GitHub çalışma dizininin köküne aynı dosya adlarıyla aktarın, commit/push yapın. Yeni service worker önbelleği etkinleşince sayfayı yeniden açın ve alt bilgide v0.26.0a sürümünü doğrulayın. Tarayıcı verilerini veya IndexedDB'yi silmeyin; DEM rasterları ve diğer yerel önbellekler bu cihazda saklanır. Eski sürüme dönmek gerekirse Git üzerinden önceki commit'i kullanın.

## Onaylı V4 kapsamı

- Yedi ana kart: araç kokpiti, yaklaşan görevler, hızlı işlemler, dijital araç dosyam, enerji özeti, sahiplik maliyetleri ve batarya sağlığı.
- Dengeli görünüm; menzil, SOH ve parasal tutarlar görünür. Masaüstünde sabit sol menü, 900 px ve altında sabit alt menü. Açık/koyu/sistem teması korunur.
- Beş ana menü: Ana ekran, Aracım, Enerji, Yolculuk, Diğer. Eski 26 sekme hedefi korunur; yeni Aracım dosyasıyla toplam 27 hedef. Eski hızlı durum/sürüş giriş formu ve bütün ayrıntılı dashboard göstergeleri, ana ekranın sonunda açılır bölümlerdedir. İlgili kısayol formu otomatik açar.
- 14 tanımlı işlemden en fazla 12 kişisel kısayol: ekle, çıkar, yukarı/aşağı sırala, varsayılanları geri yükle. 8 varsayılan işlem. Tercihler Firebase kullanıcı kimliğine göre yerel tarayıcıda tutulur (`tosun.dashboard26.shortcuts.v1:<uid>`). Farklı hesaplar ayrıdır. Henüz cihazlar arası senkronizasyon yok; depolama başarısızsa oturum içi çalışır ve kullanıcıya bildirilir. Kısayol tercihi araç verisi değildir.

## Kartların veri kaynakları ve anlamı

| Kart | Kaynak ve yorum |
|---|---|
| Araç kokpiti | Mevcut araç ayarları, son kilometre/SOC, mevcut menzil modeli ve geçerli SOH referansı. Menzil mevcut rezerv SOC'ye kadar olan tahmindir. SOH'nin BMS/servis beyanı veya saha kestirimi olduğu, varsa test tarihi ve km'si belirtilir. Canlı araç telemetrisi değildir. |
| Yaklaşan görevler | Mevcut görev merkezi ve güncel kayıtlı kilometre. Mevcut uyarı eşikleri korunur. Kritik otomatik kaynak sınırları görev teyit/ertelemesinden bağımsız görünür; diğer yakın görevlerin ilk üçü ve toplam sayısı gösterilir. Mevcut sınır tarihi/km ve varsa önceki işlem tarihi/km gösterilir. |
| Dijital araç dosyam | 12 alt kart ve ayrı Aracım ekranı. Trafik/kasko, muayene, bakım, garanti, lastik, servis, vergi giderleri ve belge arşivinden mevcut alanlar okunur. İlgili karta dokununca özet detay ve kaynak modüle geçiş açılır. |
| Enerji özeti | Mevcut dönemsel enerji raporu. Kayıtlı sürüş tüketimi öncelikli, yoksa SOC tahmini ayrı etiketli. Kayıtlı km uçları, sürüş mesafesi, bilinen kWh ve şarj tutarları ayrıdır. Eksik tutar veya kWh varsa bilinen toplam alt sınır olarak gösterilir. AC/DC dağılımı bilinen istasyon kWh değerleri üzerinden hesaplanır. 100 km enerji maliyeti, fiyatı ve kWh'si kayıtlı şarjların verim varsayımlı net enerji fiyatından hesaplanan tahmindir. |
| Sahiplik maliyetleri | Mevcut maliyet raporu, kaynak kayıt eşleştirme ve mükerrer gider engelleme kuralları. Nominal kayıtlı gider, alım bedeli/değer kaybı hariç; ödeme teyidi olmayabilir. Eksik ve hariç tutulan kayıt sayısı gösterilir. |
| Batarya sağlığı | Mevcut SOH referansı, kullanım profili skoru, DC enerji payı, SOC bandı uyumu ve stres indeksi. Kullanım skoru ve stres indeksi fiziksel SOH değildir. Sahiplik kapsamı, son şarj tarihi/km. |

Enerji ve maliyet kartlarında bu ay/sahiplik seçimi birlikte çalışır. Sahiplik başlangıcı yoksa tarihli kayıt kapsamı açıkça belirtilir. Tarihi/km'si bulunmayan değerler uydurulmaz, `Kayıt yok` ya da `—` yazılır. Eski sahipten devralınan şarj kayıtları sahiplik hesaplarına dahil edilmez. Para tutarı bilinmiyorsa sıfır olarak gösterilmez.

## Henüz yapılandırılmamış alanlar ve gizlilik

v0.26.0a, yeni ruhsat/ekspertiz veri modeli geliştirmez. Ruhsat kartında mevcut araç adı, sahiplik başlangıcı, alım kilometresi ve ayrı etiketli mevcut bakım başlangıcı okunur. Model yılı/ilk tescil, VIN/plaka gibi yapılandırılmış alanlar v0.26.0b aşamasına kalır. Ekspertiz kartı mevcut belge arşivine yönlendirir; rapor içeriğinden tahmin yapılmaz. MTV kartı son vergi giderini gösterir, bu bilgi resmi MTV ödeme/geçerlilik kanıtı değildir; MTV takvimi ve yol yardım yapılandırması sonraki sürümlerde ele alınacaktır. Belge adları ve özel bağlantılar yeni dashboard kartlarına taşınmaz; mevcut kaynak ekranlarında mevcut erişim izinleri korunur. Ruhsat/VIN maskeleme davranışı yapılandırılmış model eklendiğinde ayrıntılı olarak uygulanacaktır.

## Korunan sistemler

Firebase ayarları, güvenlik kuralları, araç şeması, mevcut depolama anahtarları, kayıt/hesaplama motorları, navigasyon, GEZ yerel teyitleri, DEM, EPDK, API kota ve önbellek modülleri değiştirilmedi. Yeni kartlar mevcut kaynaklardan salt okunur özet oluşturur. Görünüm, dönem ve kısayol işlemleri yeni harici API sorgusu başlatmaz. Özet katmanında hata oluşursa mevcut detay modülleri erişilebilir kalır ve açık hata bildirimi gösterilir. Yeni sürüm numarası arayüz ve service worker için v0.26.0a; alttaki yolculuk hesaplama motoru/snapshot sürümü v0.25.0d olarak korunmuştur.

## Otomatik testler

- 60 JavaScript test dosyası / 60 başarılı. Yeni dashboard model testi tarih/km, eksik kayıt, önceki sahip, SOH referansı, gider ve kısayol doğrulamalarını kapsar.
- 13 Chromium test paketi / 13 başarılı (12 mevcut regresyon + yeni dashboard bütünleşik testi). Yeni test gerçek uygulama modülleriyle sentetik araç verisi, hesap bazlı yerel tercihler, 27 menü hedefi, salt okunur kart güncelleme, gizlilik, dönem, kaynak ekran geçişi, eski hızlı giriş ve EV planlayıcı erişimini kontrol eder. 320/390/430/768/1024/1440 px yatay taşma testi ve koyu tema başarılıdır. Dış servis, Firebase kimlik ve tarayıcı depolama yanıtları simüle edilmiştir. Gerçek iPhone Safari, gerçek Firebase hesabı, service worker güncellemesinin canlı yayında uygulanması ve canlı dış servisler bu aşamada doğrulanmamıştır.

## Cihaz kabulü

1. JSON yedeği alın; fark paketini yükleyin ve v0.26.0a sürümünü kontrol edin.
2. Dashboard'da kayıtlı km/SOC, menzil, SOH ve test tarih/km değerlerini eski ekranlarla karşılaştırın.
3. Yaklaşan görevleri bakım, muayene ve sigorta kaynak kayıtlarıyla doğrulayın. Eksik alanlar açıkça belirtilmelidir.
4. Aracım kartlarında tarih/km, belge arşivi yönlendirmesi, garanti sınırlarını kontrol edin; ruhsat ve ekspertiz için yeni giriş modeli henüz yoktur.
5. Hızlı işlemlerden şarj, km/SOC ve yolculuk ekranına geçin; bir kısayol ekleyip sıralayın, uygulamayı yeniden açın. Tercih aynı cihazda aynı hesapta korunmalıdır.
6. Bu ay / sahiplik filtresini değiştirin; mevcut enerji ve maliyet analizleriyle karşılaştırın.
7. Masaüstü sol ve iPhone alt menüsünü, eski ayrıntılı dashboard'u ve açık/koyu temayı kontrol edin.
8. OSRM/HeiGIT, DEM veri merkezi ve GEZ aktarımı gibi mevcut işlevlere ulaşabildiğinizi doğrulayın. DEM önbelleğini veya tarayıcı verilerini silmeden test edin.

Sonraki aşama v0.26.0b: yapılandırılmış dijital araç kimliği, ruhsat ve ekspertiz bilgileri ve bunların mevcut belge kayıtlarıyla ilişkisi.
