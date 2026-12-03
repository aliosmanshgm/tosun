> **v0.24.0d güncellemesi:** Sabit süre/SOC, eş zamanlı/ardışık mola ve şarj dışı yardımcı tüketim için [yeni kullanım kılavuzu](EV_SURE_MOLA_KILAVUZU.md) geçerlidir. Aşağıdaki önceki sürüm açıklamalarındaki sınırlamalar, yeni kılavuzun kapsadığı özellikler için güncellenmiştir.

# TOSUN v0.22.6 — Dinamik meteoroloji hesabı

## Kurulum

Bu fark paketi **v0.22.5** üzerine uygulanır. Önce mevcut kişisel JSON yedeğinizi alın; ZIP içindeki dosyaları depo köküne, `tests/` dosyasını aynı adlı alt klasöre kopyalayın. Yeni `ev-dynamic-weather-model.js` dosyasının yüklenmesi zorunludur. GitHub Pages dağıtımından sonra Ctrl+F5 ile yenileyin; alt bilgide v0.22.6'yı doğrulayın. iPhone/PWA'da uygulamayı tamamen kapatıp yeniden açın. Servis çalışanı önbellek adı güncellenmiştir. Firebase yapılandırması, kurallar, EPDK veri otomasyonu, şarj tarifeleri, kişisel veriler ve ana şema numarası değişmez. Yeni yolculuk planlarında isteğe bağlı `dynamicWeather` özeti saklanır; eski yolculuklar değiştirilmez.

## Kullanım

1. Akıllı EV Rota Planlayıcı'da başlangıç, ara duraklar ve varış ile rota hesaplayın. Hareket saatini (Türkiye saati) belirleyin; araç SOC ve kullanılabilir kapasitesini teyit edin.
2. İlk rota meteorolojisini alın, enerji tahminini hesaplayın, hızlı/derin optimizasyonu çalıştırın. Bu aşamada planlı ziyaret molaları dahil, henüz bilinmeyen şarj süreleri hariçtir.
3. En hızlı, en az duraklı, en ekonomik, dengeli veya sabit durak sayılı uygun alternatiflerden birini seçin.
4. **Dinamik meteoroloji ve şarj zamanları** bölümünde varsayılan yöntem `Dinamik · şarj ve ziyaret molaları dahil` kalsın. **Duraklı rotayı ve dinamik meteorolojiyi doğrula** düğmesine dokunun. Yöntem seçimi bir sonraki doğrulamaya uygulanır.
5. Başarılı kontrol sonrasında ilk → güncel süre, DC enerji ve varış SOC farkını, güncel yol enerjisini ve tarife maliyetini inceleyin. Açılır bölümde gerçek yol geometrisi üzerindeki şarjsız (planlı ziyaretler dahil) ve şarj molalı geçiş zamanları ile sıcaklık, rüzgâr ve yağış tahminleri yer alır. Her hava satırında ilk zamanın değeri → güncel zamanın değeri gösterilir. Saatler Türkiye saatiyle yazılır. Durak sınırına denk gelen örnek sonraki etabın ayrılış zamanını ifade eder.
6. Her alternatif için dinamik kontrol ayrı yapılır. Aynı ön planın istasyon sırası ve SOC hedefleri birebir eşleşirse mevcut doğrulama yeniden kullanılır. Doğrulanmış ve ön plan sürelerini aynı kesinlikte karşılaştırmayın. Yeni tarifeler gösterilen maliyeti değiştirir; farklı istasyon seçimi için yeniden optimize edin.
7. Başarılı planı Google Maps'e aktarabilir veya yolculuk defterine kaydedebilirsiniz. Başarısız doğrulamada navigasyon ve kayıt kapalıdır. Şarjsız planda ilk rota ve ziyaret süreleri zaten kullanıldığından şarj molalı doğrulama gerekmez.

## Hesaplama

- Bir HeiGIT isteği: seçili planın tüm manuel ve otomatik noktaları sırasıyla gönderilir. Etap özeti, nokta eşlemesi (en fazla 300 m), rakım ve toplam net sapma sınırı yeniden kontrol edilir.
- Bir çok-konumlu Open-Meteo HTTP isteği: bu gerçek yol geometrisinden yaklaşık 30 km aralıkla en fazla 24 örnek nokta için saatlik sıcaklık, yağış, rüzgâr hızı ve yönü alınır. Hareket ve olası en uzun varış zamanı (sabit duraklardaki azami şarj süreleri dahil) 15 günlük tahmin ufku içinde olmalıdır. Tek HTTP isteğinin servis kota tüketimi tek birim olmak zorunda değildir; çok-konumlu isteğin servis kuralları geçerlidir. SOC, kişisel kayıtlar ve tarife bilgileri hava servisine gönderilmez.
- Yol segmenti bazındaki saat = etap sürüş zamanı + daha önceki ziyaret molaları + daha önceki şarj ve işlem süreleri. Her yaklaşık 500 m enerji dilimi (uzun rotada örnek sayısı sınırlanır) kendi tahmini saatine ve konum örneğine göre değerlendirilir. Saatler UTC Unix saat dilimine eşleştirilir; hava değerleri saatliktir, dakikalık canlı ölçüm değildir.
- Mevcut tüketim, rakım ve senaryo modeli değişmez. Planlamada net negatif segmentler için enerji kredisi verilmez. SOC başlangıçtan varışa süreklidir. Bir sonraki şarja/varışa kadar gereken enerji ve rezerv belirlenir. İlk plandaki şarj hedefleri korunur, gerekiyorsa 5 puanlık yukarı basamaklar veya seçilen üst sınırla artırılır; üst sınır ve rezerv aşılmaz. Zorunlu durakta pozitif şarj koşulu korunur. Fiziken seçilmiş bir durakta enerji sıfır olsa bile işlem süresi ve durak noktası korunabilir.
- Güncellenen şarj süreleri sonraki etapların saatlerini değiştirir. En çok beş tur aynı saatlik veri üzerinde hesaplanır; yeni hava API isteği yapılmaz. Bütün enerji dilimleri aynı saatlik tahmin dilimlerine eşleştiğinde kararlı sonuç kabul edilir. Saat sınırında salınım varsa veya SOC hedefi sağlanamıyorsa başarısızlık açıkça gösterilir; sınırlar gevşetilmez.
- Durakların sırası ve kimliği sabittir. Dinamik kontrol bir **sabit şarj planını** yeniden değerlendirir; istasyonları, ekonomik stratejiyi veya koridoru küresel olarak yeniden optimize etmez. Hava iyileşse bile ilk şarj hedefi otomatik azaltılmaz. Uygunsuz planda başka alternatifi seçin veya rezervi koruyarak yeniden rota/optimizasyon yapın. Fiyatlar güncel şarj başlangıç anı ve enerji ile mevcut tarife motorunda tekrar hesaplanır; ekonomik sıralamanın korunacağı garanti edilmez.

## Eksik veri ve hata davranışı

- Eksik saatlik tahminler varsayılan olarak kontrolü durdurur. Enerji ekranındaki eksik hava etkisini sıfır varsayma seçeneği açıkça işaretlenmişse yalnız eksik dilimler bu varsayımla değerlendirilir; kapsam ve eksik dilim sayısı belirtilir.
- HTTP hata, kota veya zaman aşımı durumunda önceki hava verisine otomatik dönülmez. Kullanıcı isterse yöntem menüsünden **Yalnız yol kontrolü · ilk meteoroloji örnekleri** seçip yeni kontrol yapabilir. Bu durumda eski 35 km yakınlık yöntemi ve eksik hava denetimi kullanılır; sonuç dinamik olarak etiketlenmez.
- Yol/enerji/istasyon/optimizasyon girdileri değiştiğinde önceki doğrulama geçersiz olur, bekleyen hava isteği iptal edilir. Oturum kapanırsa sonuçlar temizlenir. Dinamik sonuçlar plan seçimi sırasında oturumda korunur. Yolculuk defterine kaydetme dışında dinamik hava hesapları kişisel kayıtları değiştirmez; kaydedilen planın hava kapsamı, tur sayısı, veri alınma zamanı ve özet farkları sabitlenir.
- Tahminler trafik, gerçek araç hızı, sıra, arıza, batarya sıcaklığı ve ön koşullandırma, mola/klima tüketimi veya gerçek istasyon güç paylaşımını hesaplamaz. T10X şarj eğrisi ve hava etkisi katsayıları önceki varsayımlara dayanır. Kişisel karma referansta geçmiş hava etkisinin kısmen iki kez eklenme ihtimali sürer. Yol erişimini, şarj noktasının durumunu, hava ve fiyatları hareketten önce teyit edin. Bu bir menzil/güvenlik garantisi değildir.

## Test ve kabul

`node tests/ev-dynamic-weather.test.js` yeni birim testlerini çalıştırır. Sabit hava ile önceki planın eşitliği, ziyaret/şarj saatleri, değişen hava, hedef artırma, rezerv ve üst sınır, eksik saatler, sapma, 300 m eşleme, 15 gün, saat sınırı salınımında beş turda durma, aynı istasyonun gidiş/dönüşte ayrı değerlendirilmesi, zaman aralığına göre fiyat ve yolculuk kaydı test edildi. 400 km sentetik testte %70 ilk hedef %75'e çıktı, DC enerji 33,33 → 37,50 kWh, DC süre 15,65 → 19,05 dk, toplam süre 291,65 → 295,05 dk; iki turda kararlı. Bu gerçek yol/araç tahmini değildir.

33/33 test dosyası gerçek EPDK JSON ve önceki EPVYS yedeği ile başarıyla tamamlandı. Yerel Chromium masaüstü ve 390 px testlerinde gerçek optimizasyon Web Worker kodu, taklit yol/hava servisi, yerel veri ve gerçek arayüz kullanıldı. Bir dinamik istek, geçiş saatleri, navigasyon, sabit yolculuk özeti, 429 hata kapısı, açık statik tekrar ve sağlayıcı filtresi test edildi. Canlı HeiGIT/Open-Meteo, Firebase, GitHub Pages ve gerçek iPhone kabulü yapılmadı.

Kendi ortamınızda: daha önce çalışan bir şarjlı rota hesaplayın; ilk zaman/enerji ile dinamik kontrolü karşılaştırın, yeterli hava kapsamını teyit edin. Bir ziyaret molası ekleyip yeniden hesaplayın; şarj sonrası örnek saatlerini, SOC hedeflerini, fiyatı, tüm ara durak sırasını ve yolculuk defterini inceleyin. Şarjsız rota ve mevcut statik yol kontrolünü de doğrulayın.
