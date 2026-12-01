> v0.22.3a güncellemesi: Sayaçtan tüketim aralıkları, karma referans ve yeni eğilim/karşılaştırma ekranları için [Gelişmiş kişisel veri kalibrasyonu](EV_KISISEL_KALIBRASYON_KILAVUZU.md) kılavuzunu kullanın. Aşağıda önceki normalize ve değişmeyen DC yöntemi açıklanır.

# TOSUN v0.22.3 — Kişiselleştirilmiş enerji ve şarj modeli

## Kullanım

Batarya & Şarj → Akıllı EV Rota Planlayıcı. Başlangıç/varış ve hareket zamanını seçin, rotayı ve meteorolojiyi alın. **Kişiselleştirilmiş tüketim modeli** panelindeki öneriyi kontrol edin. Uygunsa **Kişisel tüketim önerisini uygula** düğmesini kullanın. Referans tüketim ve güvenlik payı rota girdilerine aktarılır; mevcut daha büyük senaryo payı azaltılmaz. Hareket SOC ve kullanılabilir kapasiteyi teyit ederek enerji tahminini hesaplayın.

**Kişiselleştirilmiş DC şarj modeli** panelinde tüm oturumları veya soğuk/ılıman/sıcak dış hava grubunu seçin. Yeterli kayıt varsa **Kişisel DC oranını uygula** düğmesine basın. Yalnızca güç gerçekleşme oranı güncellenir. Ardından hızlı veya derin şarj durağı optimizasyonunu yapın, alternatifleri karşılaştırın ve seçilen planı yol servisiyle doğrulayın. İstasyonun erişimini ve müsaitliğini işletmeci uygulamasında teyit edin.

Öneriler oturuma özeldir, araç profilini ve kaydedilmiş verileri değiştirmez. Kişisel geçmiş kayıtları harici servislere gönderilmez; önceden var olan rota/meteoroloji sorguları yalnızca ilgili koordinatları paylaşmaya devam eder. Kayıtlar veya analiz tarihi değiştiğinde yeniden analiz edilebilir; uygulanan öneri değişirse eski plan geçersiz kılınır ve kullanıcıya yeniden uygulaması bildirilir. Eksik veride uygulama düğmesi kapalı kalır; mevcut standart/manuel model kullanılabilir. Elle ayarlanmış SOC, araç gücü, kapasite ve verim değiştirilmez. **Kayıtlardan referans tüketimi al** ile önceki mesafe ağırlıklı modele dönülebilir; DC gerçekleşme oranı elle düzenlenebilir (önceki varsayılan %85). Araç profilini yenilemek mevcut tüketim varsayımına döner.

## Tüketim yöntemi

- Son 365 gün (hareket zamanı bugünden eskiyse o tarihe kadar), trip-meter tüketimi olan kişisel sürüşler. `trips` ve tamamlanmış `driveSessions` kayıtları; bağlı sürüş tekrar sayılmaz. Önceki sahip olarak işaretlenmiş, geçersiz veya pencere dışındaki kayıtlar dahil edilmez.
- Uzun sürüş alt kümesi: en az 50 km, geçerli tüketim 5–60 kWh/100 km ve dış sıcaklık -40…55 °C. Sıcaklığı bilinmeyen sürüşlerin gözlenen ortalaması ayrı gösterilir. Kısa sürüş, SOC'dan türetilen enerji, şarj enerjisi ve toplam sahiplik sayacı bir araya getirilmez.
- Sıcaklık normalizasyonu: referans = gözlenen tüketim / (1 + T). T = min(0,35; 0,005 × max(0;18 − sıcaklık) + 0,004 × max(0;sıcaklık − 25)). Bu katsayılar mevcut rota modelindeki varsayımlarla aynıdır; geçmiş dış hava etkisini kısmen ayırmayı amaçlar. Gerçek düz yol/ılıman hava ölçümü değildir. Geçmiş rüzgâr, hız, eğim, lastik, HVAC, yük veya yağış ayrıştırılmaz. Topoğrafya ve diğer etkiler çift sayılabilir.
- Normalize edilmiş değerlerin medyanının %60–160 aralığı dışındaki uçlar elenir. En az 5 kalan uzun sürüş ve 300 km gerekir. Ortalama için sürüş mesafesi kullanılır, tek sürüş ağırlığı 200 km'de sınırlandırılır. Kalan örnekler ve gözlenen sıcaklık grupları raporlanır.
- Yeterli farklı tarih varsa ilk yaklaşık %80 tarih eğitim, en sonraki tarihler kontrol; kontrol için en az iki sürüş, eğitim için de 5 sürüş ve 300 km gereklidir. MAE (ortalama mutlak hata) ve göreli mutlak hata 90. yüzdeliği hesaplanır. Önerilen senaryo payı geçmiş hatanın 90. yüzdeliğinden (varsa sonraki tarihli test dahil) yukarı yuvarlanır; alt sınır %15, üst sınır %40. Sapma %40 üstündeyse otomatik uygulama engellenir. Bu, istatistiksel kapsama veya rota güvenliğine ilişkin garanti değildir.

## DC şarj yöntemi

- Önceki sahip ve AC hariç. Son 365 gün. SOC artışı en az 15 puan, istasyondan alınan enerji 10–160 kWh, süre 5–360 dk, gözlenen tepe güç en az 50 kW ve seçili araç üst gücünün en az %60'ı olmalıdır. Tepe gücün aşırı üst sınırı ve enerji/süre/SOC tutarlılığı da kontrol edilir. Kapasiteye göre hesaplanan görünür batarya/istasyon enerji oranı %65–115 aralığında olmalıdır; kapasite kesin ölçülmediğinden verim bu oranla güncellenmez.
- En az üç uygun DC oturumu ve toplam 60 kWh. Gözlenen oturum ortalama istasyon gücü = enerji / saat. Mevcut varsayımsal SOC eğrisinin teorik ortalama gücü, oturumun SOC aralığına göre harmonik integralle hesaplanır. Gözlenen/teorik ortalama oranlarının %25 alt çeyreği önerilir; %30 altındaysa otomatik uygulanmaz, %100'ü geçmez. Yüzde olarak aşağı yuvarlanır. Böylece düşük gerçekleşme oranı şarj süresini artırır. İstasyon nominal sınırı, paylaşım, batarya ön koşullandırması veya kesintisiz aktif süre ayrıntısı bilinmediğinden bu bir oturum temelli muhafazakâr yaklaşım, tam T10X şarj eğrisi değildir.
- Dış hava grupları: soğuk <10 °C; ılıman 10–30 °C; sıcak >30 °C. Sıcaklığı bilinmeyenler yalnızca tüm oturumlarda kullanılabilir. Batarya sıcaklığı kayıt sayısı ve gözlenen ortalama C-rate ayrıca gösterilir. C-rate, istasyon tarafındaki ortalama gücün ayarlı kapasiteye oranıdır; hücrede ölçülen C-rate değildir. Kayıtlı DC verimi ve araç azami gücü ayrı kullanıcı girdisi olarak kalır.

## İstasyon veri kaynağı sadeleştirmesi

**Rota üzerindeki EPDK istasyonları** bölümü tek kaynak gösterir: EPDK REST / Firebase. Yalnızca aktif halka açık, kalite kontrolünü geçen ve EPDK resmî veya bağımsız manuel teyitli konumu bulunan REST kayıtları rota adayına girer. EPDK istasyon merkezi varsayılan olarak REST kayıtlarını listeler; arşiv kayıtları incelenebilir ama eski Excel/OCM kayıtları haritada rota adayı olmaz. Eski istasyon önbelleği, Excel/OCM toplu işlemleri ve adres kodlama araçları artık rutin kullanımda gerekli değildir; eski kayıtlar silinmez. Eski araçların tehlikeli toplu silme ve sorgulama işlemleri devre dışıdır. OCM anahtarı ve cihaz önbelleği isteğe bağlı olarak bakım bölümünden silinebilir; bu işlem EPDK kayıtlarını veya araç geçmişini silmez.

EPDK günlük otomasyonu, manuel JSON yedeğiyle aktarım, Firebase gönder/al, EPVYS JSON dışa aktarımı, kalite incelemesi ve manuel doğrulama korunur. EPDK verisi yüklenmediyse sessizce OCM'ye geçilmez; bulut eşitlemesi veya manuel REST JSON aktarımı önerilir. HeiGIT başlangıç/varış araması, yol geometrisi ve rakım için; Open-Meteo tahmin için kullanılmaya devam eder. Müsaitlik ve fiyat API'de yoktur.

## Kurulum ve test

1. Araç JSON ve EPVYS yedeğini alın.
2. v0.22.2a üzerine ZIP içindeki dosyaları, klasör yapısını koruyarak yükleyin. Bu bir fark paketidir; dosyaları silmeyin, diğer kaynaklar mevcut kalmalıdır. Firebase ayarları, GitHub Actions iş akışı, otomasyon hesabı, Secrets/Variables, veri şeması ve geçmiş kayıtlar değişmedi.
3. GitHub Pages dağıtımından sonra Ctrl+F5 ve v0.22.3 kontrolü. iPhone PWA'da tamamen kapatıp yeniden açın.
4. EPDK veri sayısı ve kaynak özeti, kişisel tüketim ve DC yeterlilik durumları, öneri uygulama, optimizasyon ve yol doğrulamasını kontrol edin. Kayıtlar yetersizse eksik alanları yeni gerçek kayıtlarla tamamlayın; geriye dönük tahmin uydurmayın.

Otomatik testlerde sentetik kişisel sürüş/şarj kayıtları ve kullanıcının gerçek EPDK veri seti kullanılmıştır. Tarayıcıda yerel DOM, gerçek Blob Web Worker ve taklit yol/istasyon/harita servisiyle entegrasyon doğrulanmıştır; canlı Firebase, yayımlanan sayfa, HeiGIT ve gerçek iPhone kabul testi yapılmamıştır.
