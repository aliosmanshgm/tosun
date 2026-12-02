> **v0.22.6:** Bu kılavuz ilk, şarj molasız enerji tahminini açıklar. Seçili şarj planının dinamik hava, SOC ve süre kontrolü için [EV_DINAMIK_METEOROLOJI_KILAVUZU.md](EV_DINAMIK_METEOROLOJI_KILAVUZU.md) geçerlidir.

> **v0.22.3b:** Çok duraklı rota, zorunlu EPDK CCS, planlı ziyaret süresi ve birleşik yol doğrulaması için `EV_COK_DURAK_KILAVUZU.md` güncel kılavuzunu kullanın. Aşağıdaki eski sürüm açıklamaları tarihsel olarak korunmuştur.

# TOSUN v0.22.1 – Topoğrafya, Meteoroloji ve Enerji Modeli

## Güncelleme ve kullanım
- Önce araç kayıtlarının JSON yedeğini alın. Paketteki dosyaları aynı GitHub Pages deposuna, dizin yapısını koruyarak aktarın. Firebase yapılandırması ve araç veri şeması değişmedi; API anahtarları ve istasyon önbelleği korunur.
- Ctrl+F5 ile yenileyin; alt bilgide v0.22.1 görünmeli. iPhone PWA'da uygulamayı kapatıp yeniden açın.
- Batarya & Şarj > Akıllı EV Rota Planlayıcı: başlangıç/varış seçin ve rota hesaplayın. Rakım grafiği ve tırmanış/iniş bilgisi otomatik oluşur.
- Hareket tarih ve saatini Türkiye saatiyle seçin. Rota meteorolojisini al düğmesine dokunun. Saatlik tahmin tablosunu kontrol edin. Open-Meteo'ya rota örnek koordinatları gönderilir; araç verileri gönderilmez.
- Başlangıç SOC, kullanılabilir kapasite, kütle ve rezervi doğrulayın. Referans tüketimi kayıtlardan alın veya elle düzenleyin. Enerji ve varış SOC hesapla düğmesine dokunun. Hava tahmini yoksa eksik etkileri sıfır kabul etme seçeneğini bilinçli şekilde işaretleyebilirsiniz.
- Kötümser senaryoyu ve rezervin ilk aşıldığı kilometreyi kontrol edin; istasyonları işletmeciden doğrulayın. v0.22.2 ile enerji tahmininden sonra otomatik şarj durağı planlanabilir; yeni `EV_SARJ_DURAGI_KILAVUZU.md` kılavuzuna bakın. Grafik ilk %0 SOC noktasında kesilir; sonradan iniş olsa bile ulaşılamaz sayılır.

## Hesap yaklaşımı ve sınırlamalar
- HeiGIT rotasındaki yükselti değerleri yaklaşık 500 m aralıkla (en fazla 5000 dilim) örneklenir; tırmanış ve iniş ayrı toplanır, eğim dilim ortalamasıdır. Eksik yükseklik halinde enerji hesabı engellenir; köprü/tünel/DEM hataları olabilir.
- Hava noktaları yaklaşık 30 km aralıkla, en fazla 24 nokta; tek çok-konumlu Open-Meteo isteği. ETA rota süresinin mesafeye orantılı dağıtımıdır; gerçek yol hızı, trafik ve molalar bilinmez. UTC Unix saatleriyle saat eşlemesi yapılır. Eksik tahminler sıfır sıcaklık veya yağış gibi gösterilmez. Tahmin 15 günlük ufukla sınırlıdır.
- Son 12 ayın geçerli sürüş tüketim kayıtlarından mesafe ağırlıklı referans (kWh/100 km). En az 3 adet ve toplam 150 km koşulunu sağlayan 50 km+ sürüşler varsa bunlar seçilir. Bağlı sürüş kayıtları iki kez sayılmaz; istasyon kWh, SOC tahmini ve WLTP tüketimi eklenmez. Veri yoksa açıkça etiketli 20 kWh/100 km örnek değer kullanılır. Araç profilinden SOC, kapasite ve rezerv alınır; kullanıcı düzenleyebilir. Nominal kapasite, kullanılabilir kapasite değildir; otomatik SOH düzeltmesi yoktur.
- Referans enerji = mesafe × referans tüketim / 100. Tırmanış = m g Δh / 3.6e6 / 0.88; iniş potansiyeli = m g |Δh| / 3.6e6 × geri kazanım katsayısı. Batarya üst sınırı %100; fazla geri kazanım atılır. Varsayılan toplam kütle 2200 kg, geri kazanım %65. Bunlar T10X'e özel doğrulanmış değerler değildir. Yokuş ve iniş toplamları veri çözünürlüğüne bağlıdır.
- Rüzgâr meteorolojik geldiği yön ile yol doğrultusu karşılaştırılarak karşı/yan bileşenlerine ayrılır. Ortalama rota hızı (25–130 km/sa aralığına sınırlanmış) ve %45 aerodinamik pay ile göreli hava hızı karesi üzerinden yaklaşık düzeltme yapılır. Sıcaklıkta 18–25 °C referansı ve derece başına %0.5 soğuk/%0.4 sıcak düzeltmesi (üst sınır %35), yağışta %2.5 + mm başına %1 (en çok %10) kullanılır. Bunlar varsayım, ölçüm veya kalibrasyon değildir.
- Geçmiş tüketim zaten yol, hava, hız ve klima etkilerini içerir. Düzeltmeler çift sayım yaratabilir; mümkünse karşılaştırılabilir düz yol/ılıman hava tüketimini elle girin. Rüzgâr, sıcaklık, yağış ve topoğrafya hesabı yaklaşık olup gerçek batarya sıcaklığı, lastik, trafik, hız profili ve regen güç sınırlarını ayrı modellemez.
- İyimser/kötümser senaryoda pozitif enerji ihtiyacı varsayılan ±%15 değiştirilir, aynı iniş katsayısı uygulanır. Bunlar istatistiksel güven aralıkları değildir. Şarj planı v0.22.2 ile mevcuttur; yolculuk sonrası kişisel kalibrasyon sonraki sürümdedir.
- Veri yazımı yok: yalnızca mevcut kayıtlar okunur, hesaplar oturum belleğindedir; servis başarı zamanı mevcut yerel API ayarları mekanizmasıyla tutulur. Firebase, istasyon önbelleği ve araç kayıtları değiştirilmez.

Kaynak: https://open-meteo.com/en/docs (çoklu koordinat, saatlik sıcaklık, yağış, rüzgâr hızı/yönü, Unix zamanı). Rota: mevcut HeiGIT ORS GeoJSON.

## Test
`node tests/ev-energy.test.js` ve `node tests/*.test.js` dosyalarını ayrı ayrı çalıştırın. 12 test dosyası başarılı. Canlı HeiGIT/Open-Meteo, cihaz ve gerçek sürüş verileriyle doğrulama gereklidir. Sentetik testler gerçek menzil garantisi değildir.
