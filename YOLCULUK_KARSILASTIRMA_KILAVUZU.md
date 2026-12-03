> **v0.24.0d güncellemesi:** Sabit süre/SOC, eş zamanlı/ardışık mola ve şarj dışı yardımcı tüketim için [yeni kullanım kılavuzu](EV_SURE_MOLA_KILAVUZU.md) geçerlidir. Aşağıdaki önceki sürüm açıklamalarındaki sınırlamalar, yeni kılavuzun kapsadığı özellikler için güncellenmiştir.

> **v0.22.6:** Dinamik hava kontrolü başarılı bir plan kaydedilirse güncel ölçütler, hava kapsamı, veri alınma zamanı ve hesap turu özeti de sabitlenir. Daha önce kaydedilen planlar değişmez. [Dinamik meteoroloji kılavuzu](EV_DINAMIK_METEOROLOJI_KILAVUZU.md).

# TOSUN v0.22.4 — Planlanan ve gerçekleşen yolculuk karşılaştırması

## Kurulum

Bu fark paketi, v0.22.3d üzerine uygulanır. Önce kişisel araç JSON yedeği alın. ZIP içindeki dosyaları GitHub deponuzun karşılık gelen yollarına ekleyin/değiştirin (`tests/` altındaki test dahil). GitHub Pages dağıtımını bekleyip sayfayı yenileyin ve alt bilgide v0.22.4 sürümünü kontrol edin. Gerekirse Ctrl+F5 kullanın. Firebase yapılandırması, güvenlik kuralları, EPDK veri otomasyonu, mevcut yerel anahtar ve şema numarası değişmez. Yeni isteğe bağlı `appData.journeys.records` alanı var olan kişisel veri yedeğine ve eşitleme mekanizmasına dahildir. Eski yedeklerde bu alanın olmaması normaldir; geriye dönük veri üretilmez. Veri eşitleme çakışma kuralları değişmez. Cihazların tamamında güncel sürümü kullanın.

## Planı kaydetme

1. Akıllı EV Rota Planlayıcı'da rota, enerji ve şarj optimizasyonunu hesaplayın.
2. Karşılaştırmak istediğiniz alternatifi seçin. Mümkünse şarjlı güzergâhı yol servisiyle doğrulayın. Başarısız yol kontrolü olan plan kaydedilmez. Başarılı kontrol yoksa şarjlı ön plan yalnız açık teyit ile tahmin olarak saklanır. Şarjsız plan ana güzergâh tahminidir.
3. **Seçili planı yolculuk defterine kaydet** düğmesine basın. **Batarya & Şarj → Yolculuk Karşılaştırması** açılır.
4. Planın hareket zamanı, güzergâh noktaları, şarj duraklarının sırası, SOC, enerji, süre, fiyat kaynağı, tarife sürümü, model ayarları ve yol kontrolü durumu sabitlenir. Tam yol geometrisi değil, sıralı konumlar ve plan özetleri saklanır. Bu, geçmiş planı daha sonra yeni rota olarak otomatik hesaplatma özelliği değildir.

Planın maliyeti yalnız yol üzerindeki DC enerji bedelidir. Evde/başlangıçta veya varışta yapılan şarj, otoyol, otopark ve işgaliye gibi ek maliyetler bu karşılaştırmanın kapsamı dışındadır. Eksik tarife varsa toplam maliyet bilinmiyor kalır; bilinen bölüm ve fiyatı eksik kWh ayrıca gösterilir. Tarife güncellemesi daha önce kaydedilen planı değiştirmez. Yeni fiyatla karşılaştırmak için yeni plan kaydedin. Tarifelerin tamamının dolu olması plan kaydetme şartı değildir. Marka geneli tarife, eşleşen istasyonlarda geçerlidir; istasyon bazlı giriş sadece fiyat istisnası olduğunda gerekli olur.

## Gerçekleşen yolculuğu girme

Yolculuk sonunda defterde planı seçin. Gerçek başlangıç/bitiş tarihini girin. Ölçülen değerleri elle girebilir veya **Tarih aralığındaki kayıtları listele** ile ilgili sürüşleri ve DC şarjları tek tek seçebilirsiniz. Yalnız aynı yolculuğa ait ve yolculuğu tamamen kapsayan kayıtları seçin. Başlangıç ve varış şarjlarını seçmeyin. Tarih aralığı eşleştirme için aday filtresidir, otomatik aidiyet kanıtı değildir.

- Dashboard'daki tamamlanmış sürüşler ve bağımsız ayrıntılı sürüşler kullanılabilir. Bağlı ayrıntılı sürüş kopyaları alınmaz. Zaman/odometre çakışmaları ve aynı güne ait zaman bilgisi eksik sürüşlerin belirsiz çakışmaları reddedilir. Bir başka karşılaştırmaya bağlanmış aynı kaynak kaydı tekrar seçilmez.
- Seçili sürüşlerin mesafe, gözlenen tüketim × mesafe ve süreleri (varsa) toplanır. Kayıtta olmayan ölçüt boş bırakılır. Bir oturumun süresi park veya başka beklemeyi içeriyorsa gerçek sürüş süresini elle düzeltin.
- Seçili kendi DC şarj kayıtlarının adet, alınan kWh, şarj süresi ve ödenen bedeli toplanır. Önceki sahibin ve AC oturumları hariç tutulur. Ödenen bedellerin tamamının bilinmesi gerekir; eksik bedel sıfır sayılmaz.
- Hareket/varış SOC ve toplam geçen süreyi elle girin. Sürüş süresi yalnız sürüş, toplam süre ziyaret/şarj/bekleme dahil olmalıdır. Sıfır DC şarj için açık düğme bulunur.
- Formdaki bir kaynak grubuna ait ölçütleri elle değiştirirseniz o grubun kayıt bağlantıları kaldırılır; değerler elle girilmiş kabul edilir. Kaynaklar kopyalanır, şarj veya sürüş defterleri değişmez. Tarih aralığını değiştirince kaynak bağlantıları kaldırılır. Kaynak kayıt değiştiyse yeniden seçip aktarın.
- Boş alan = bilinmiyor. Sıfır yalnız gerçek sıfırsa girilir. Toplam süre, sürüş+DC sürelerinden küçük olamaz. Gelecek tarihli gerçekleşen kayıt alınmaz.

## Karşılaştırma ve dışa aktarım

Fark = gerçekleşen − planlanan; yüzde fark = fark/planlanan × 100. SOC yüzde puan, durak sayısı adet olarak karşılaştırılır. Sıfır veya bilinmeyen plan değeri için yüzde fark hesaplanmaz. Sürüş enerjisi (batarya tarafı), DC şebeke enerjisinden ayrıdır. Planlanan sürüş enerjisi = kapasite × (başlangıç SOC − varış SOC)/100 + bataryaya eklenen DC enerji. Bu değer modelin muhafazakâr enerji hesabına dayanır. Ortalama tüketim = sürüş enerjisi / mesafe × 100. Sonuçlar CSV olarak dışa aktarılabilir. Karşılaştırmayı silmek şarj/sürüş kayıtlarını silmez. Plan sabit; gerçekleşen değerler düzenlenebilir. Bu sürüm kişisel tüketim modelini veya belirsizlik payını kendiliğinden değiştirmez.

## Kabul testi

- Bir şarj planı oluşturup yol servisiyle doğrulayın ve kaydedin; durakların, fiyat kapsamının ve enerji değerinin korunduğunu kontrol edin.
- Fiyatı eksik olan bir planı kaydedin, daha sonra tarife ekleyin; kayıtlı planın ilk fiyat durumunun korunduğunu kontrol edin.
- Bir geçmiş yolculuk için kayıt seçin; elle girilmesi gereken alanları tamamlayın; gerçekleşen değerleri kaydedin. Karşılaştırmayı ve CSV'yi kontrol edin.
- JSON yedeğinde journeys alanını, diğer cihazda bulut eşitlemesini doğrulayın. Canlı Firebase/HeiGIT ve gerçek iPhone kabul testi geliştirme ortamında yapılmadı.

## Sınırlar ve testler

31 otomatik JavaScript test dosyası başarıyla tamamlandı (EPDK testlerinde mevcut gerçek REST ve eski registry dosyaları kullanıldı). Yerel Chromium testinde uygulama kodu ve gerçek optimizasyon Web Worker çalıştırıldı; yol servisi ve depolama taklit edildi. Yerel HTTP erişimi ortamda engellendiği için tarayıcı testi ağsız HTML/script yükleme ile yapıldı. Masaüstü ve 390 piksel mobil boyutta kayıt, karşılaştırma, kaynak seçimi, RTDB null alan eksiltmesi ve çıkış temizliği test edildi. Maliyet odaklı yeni optimizasyon v0.22.5 aşamasına bırakıldı; mevcut hızlı/az durak stratejileri değişmedi.
