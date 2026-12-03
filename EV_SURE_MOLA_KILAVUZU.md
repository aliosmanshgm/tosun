# TOSUN v0.24.0d — Süreye göre şarj ve eş zamanlı mola

Bu fark paketi v0.24.0c üzerine uygulanır. Mevcut Firebase ayarları, EPDK iş akışı, API anahtarları ve kayıtlar değiştirilmez. Önce JSON yedeği alın; ZIP içeriğini depo köküne kopyalayın. GitHub Pages dağıtımı sonrasında sayfayı yenileyin ve sürümü kontrol edin.

## Kullanım

1. Standart modda yolculuğu oluşturun. **Haritada mola ve şarj düzenle** bölümünü açın.
2. Etabı seçip DC istasyonunu zorunlu durak olarak taslağa ekleyin veya mevcut DC durağının **Düzenle** düğmesini kullanın. Otomatik öneriyi düzenlemek için önce ilgili istasyonu zorunlu durak olarak ekleyin.
3. Şarj yöntemi: **Otomatik SOC hedefi**, **Sabit net şarj süresi** (1–240 tam dakika) veya **Sabit hedef SOC** (%5–100, ayrıca profilin şarj üst sınırını aşamaz). Sabit hedefe varışta zaten ulaşılmışsa zorunlu pozitif şarj koşulu sağlanmaz; hedefi değiştirin veya zorunlu durağı geçiş/ziyaret olarak yeniden ekleyin. Süre yöntemi, üst SOC sınırında şarjı durdurur, kalan ayrılmış süreyi bekleme olarak tutar. İşlem süresi net pencereye dahil değildir.
4. Yemek/dinlenme için 0–1440 dakika girin. Eş zamanlı işaretliyse durak süresi = max(net ayrılan şarj penceresi + işlem süresi, yemek/dinlenme). İşaretli değilse durak süresi = şarj penceresi + işlem süresi + yemek/dinlenme (önce şarj, sonra yemek). Otomatik/SOC yönteminde pencere hesaplanan net şarj süresidir.
5. İsteğe bağlı yardımcı güç 0–10 kW girin. 0 varsayılandır. Ziyaret sırasında bütün mola; DC durağında sadece gerçek şarj ve işlem süresi dışındaki ek bekleme için batarya enerjisi = güç × dakika / 60. Örn. 2 kW × 45/60 = 1,5 kWh. Bu değer gerçek T10X klima ölçümü değildir. Şarj esnasındaki HVAC ve işlem süresi için ayrı enerji eklenmez; batarya sıcaklığı, sıra, araç tüketim ölçümü ve ön koşullandırma modellenmez. Şarj sonrasındaki ek bekleme bataryadan besleniyor varsayılır.
6. Taslağı topluca uygulayın. Yol geometrisi aynıysa v0.24.0c önbellek kuralları geçerlidir. Bütün şarj stratejileri, zorunlu duraklar, sabit tercihler, yardımcı tüketim, rezerv, şarj üst sınırı, sağlayıcı, varış hedefi ve sapma sınırları tekrar değerlendirilir. İlk enerji ekranı sürüş enerjisini gösterir; yardımcı tüketim şarj planına eklenir.
7. Sonuçta **Şarj ve mola ayrıntıları** bölümünde net şarj, şarj bitiş SOC, ayrılış SOC, ek bekleme ve yardımcı enerji görünür. Gelişmiş modda da durak kartları ve toplam mola enerjisi gösterilir. Şarj üst sınırına erken ulaşılırsa şarj bitiş SOC ile ayrılış SOC (bekleme tüketimi nedeniyle) farklı olabilir. Kayıtlı yolculukta sürüş enerjisi ve yardımcı tüketim ayrı saklanır; eski kayıtlar değişmez.
8. Dinamik yol/hava kontrolünü gerçekleştirin. Gerçek yoldaki etap enerjisi, şarj, ziyaret ve ek bekleme süreleri sonraki saatlik hava ve tarife seçimine yansır. Otomatik hedef gerektiğinde artırılabilir. Sabit süre veya hedef otomatik uzatılmaz/yükseltilmez; yetersizse kontrol başarısız olur, kayıt/navigasyon kapanır. Başka şarj durağı ekleyin veya tercihleri yeniden düzenleyin. Dinamik doğrulama sabit istasyon sırası üzerindedir. Yol ve istasyon erişimini/müsaitliğini hareketten önce teyit edin.

## Model ve sınırlar

- Şarj gücü, verim ve SOC eğrisi önceki varsayımsal modelle aynı. Süre ters hesabı eğrinin dilimleri üzerinden yapılır; üst sınırda durur. Zorunlu DC durağında pozitif şarj gerekir. Şarj sırasındaki gerçek araç yardımcı enerjisi veya şarj cihazında bekleme/işgaliye tarifesi hesaplanmaz.
- Kısıtlı DC düğümlerinde 0,1 SOC puanlı durum gruplaması kullanılır; seçilen yolun SOC değeri gerçek hesaplanan değerdir. Bu nedenle mutlak optimum garantisi verilmez. Diğer otomatik duraklar 5 SOC puanlı hedeflerle planlanır; toplam 20 şarj durağı sınırı korunur. Arama uygun plan bulamazsa bunun her olası sürekli SOC/süre kombinasyonu için imkansızlık kanıtı olmadığı unutulmamalı.
- Zorunlu DC stop politikası ve ziyaret yardımcı gücü şablonlarda saklanır. Hareket saati, SOC ve geçici fiyat gibi önceki sürümde saklanmayan bilgiler yine saklanmaz. Eski şablonlar otomatik/0 kW varsayımıyla açılır. Şablon yüklemeden önce güncel EPDK istasyonu yeniden çözülür.
- Nihai dinamik kontrol yeni yol ve meteoroloji isteği yapar, 5 tur kararlılık sınırı korunur. API yanıtları, tahminin doğruluğu, gerçek araç ve istasyon koşulları değişebilir; güvenli menzil garantisi değildir.

## Kabul testi

- Bir DC durağı için 25 dk net süre ve 45 dk eş zamanlı mola seçin. İşlem süresi 6 dk ise ve şarj penceresi 25 dk ise toplam durak 45 dk olmalı. Aynı koşulda ardışık seçerseniz toplam 76 dk olmalı. Üst SOC sınırına erken ulaşılınca kullanılmayan net süre ek beklemeye geçmeli.
- Bir 45 dk ziyarette 2 kW seçin: 1,5 kWh yardımcı enerji ve 88,5 kWh kapasitede yaklaşık 1,69 SOC puanı düşüşü görülmeli. Ayrı şarj dışı beklemede yardımcı tüketim tekrar hesaba girer, şarj sırasında ikinci kez eklenmez.
- Sabit süreyi çok kısa tutup uygun şarj planı olmadığını veya ilave otomatik şarj eklendiğini kontrol edin. Sabit hedefi üst sınırın üstüne girince açık hata verilmeli. Yetersiz sabit süre/hedef dinamik kontrolde kendiliğinden artırılmamalı.
- Sadece mola/şarj ayarını değiştirip uygulayın. Geometri aynı ve önbellek tazeyse yeni HeiGIT isteği yapılmamalı; eski navigasyon geçersiz olmalı. Taslak iptalinde eski plan korunmalı.
- Şablon kaydedip yükleyin; politikalar kalmalı. Nihai doğrulamadan sonra yolculuk defterine kaydedip sürüş enerjisi ile yardımcı tüketimi ayrı inceleyin. Eski kayıtlarınızı kontrol edin; gerçek iPhone üzerinde harita ve navigasyon kabul testi yapın.

## Teknik testler

`tests/ev-stop-policy.test.js` süre ters hesabı, üst sınır, aynı anda/ardışık mola, rezerv, ziyaret tüketimi, süre/maliyet optimizasyonları, sabit hedef yetersizliği, statik ve dinamik doğrulama, şablon/draft ve kaydedilen enerji ayrımını kontrol eder. Testlerde sentetik yol ve meteoroloji kullanılır. Otomatik regresyonlar gerçek EPDK dosyalarını da kullanır. Yerel Chromium senaryosunda gerçek modeller, taklit API/MapLibre/Worker taşıma ve uygulama depolaması kullanılır; canlı servisler, WebGL ve gerçek iPhone henüz doğrulanmamıştır.
