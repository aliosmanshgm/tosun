# TOSUN v0.22.3a — Gelişmiş kişisel veri kalibrasyonu

## 1. Kullanım

1. Batarya & Şarj → Akıllı EV Rota Planlayıcı → **Kişiselleştirilmiş tüketim modeli**.
2. Referans yöntemi: **Otomatik** ile sıcaklık normalize uzun sürüş modeli önceliklidir. Bu model için yeterli örnek yoksa gözlenen karma kullanım yöntemi denenir. Kayıtlarınızın çoğu son şarjdan beri tüketim ise, özellikle **Gözlenen karma kullanım · sayaç dahil** seçeneğini kullanın. **Yalnız sıcaklık bilgili uzun sürüşler** önceki yöntemi korur.
3. **v0.26.2:** Sayaç teyidi Analizler ekranıyla ortaktır ve araç verisinde saklanır. Güvenilir geçmişin başlangıcını Analizler ekranından seçebilir, tarih değiştiğinde yeniden teyit edebilirsiniz. O tarihten itibaren bütün AC/DC şarjlar (kısa şarjlar dahil) kayıtlı ve sayaç her şarj sonrası sıfırlanmış olmalı; başka sıfırlama yapılmamalı. Tüm sahiplik şarj kWh defteri onayı ayrı kalır. Kişisel EV modeli yine son 365 günü değerlendirir. Emin değilseniz teyidi vermeyin.
4. Kaynak tablosunda ham sayaç kaydı sayısını, kabul edilen aralıkları, bağımsız çevrimleri, kilometre ve tüketimi kontrol edin. Ayrıntıda son 60 kabul edilen sayaç aralığını görebilirsiniz. Mükerrer, çakışan, belirsiz, dönem dışı veya tutarsız veriler otomatik olarak dışarıda tutulur. Ayrılan kısa okumalar sonraki uygun sınıra katılabilir.
5. Yeterli veri varsa seçili referansı uygulayın; önceki daha büyük güvenlik payı azaltılmaz. Enerji tahminini ve şarj durağı optimizasyonunu yeniden hesaplayıp seçilen yol planını doğrulayın.
6. Yöntemi değiştirir, teyidi kaldırır, geçmiş kayıtları değiştirir veya hareket zamanını değiştirirseniz öneri ve eski plan geçersiz kılınır. Eski girilmiş değer otomatik olarak silinmez; manuel varsayım olarak işaretlenir. Gerekirse yeni öneriyi uygulayın veya standart referansa dönün.

## 2. Sayaç verisi nasıl dönüştürülüyor?

Gerçek veri şeması: `consumptionSnapshots` (id, date, odo, sinceCharge, notes, source). `odo` aracın toplam kilometresi, `sinceCharge` aracın gösterdiği kWh/100 km ortalamasıdır. Eski kayıtlarda sayacın kendi mesafesi veya dönem ortalama sıcaklığı yoktur. Bu nedenle hesaplama kaydedilmiş son şarjın odometresine dayanır; sıfırlama davranışı doğrulanmış varsayım olmalıdır. `charges` kayıtlarında date (başlangıç), durationMin, odo, scope ve type kullanılır. Son şarjın bitiş zamanı ve odometresi geçerli olmalıdır. Tarihsiz şarjlar, çakışan şarjlar, belirsiz gün içi sıra ve bilinmeyen sınırlar tahmin edilmez. Tarih/saatler Türkiye saatiyle yorumlanır, UTC damgaları doğru çevrilir.

Örnek (sentetik): son şarj 33.000 km; 33.040 km'de sayaç 20,0 kWh/100 km → 8,0 kWh; 33.100 km'de 26,0 kWh/100 km → birikimli 26,0 kWh. İkinci aralık 60 km ve 18,0 kWh, yani 30,0 kWh/100 km. Toplam 100 km ve 26,0 kWh; 140 km değildir. Aynı çevrimin bağımsız aralıkları kalibrasyon için tek örneğe toplanır. 10 km'den küçük artışlar daha uzun sonraki aralığa bırakılır; kümülatif enerji azalması, ters zaman/odometre veya aynı km'de anlamlı enerji farkı çevrimin kalan kısmını bloke eder. Sayaç oranı ve türetilen aralık oranı 5–60 kWh/100 km, bir çevrimin mesafesi en fazla 2.000 km ile sınırlandırılır. Yuvarlanmış sayaç okumalarından türetildiği için enerji ve oran yaklaşık değerlerdir.

## 3. Çakışma kontrolü

- Ayrıntılı sürüş `trips` ve tam `driveSessions` önce değerlendirilir. Bağlı kayıtlar tek sayılır; varsa bağlı sürüşün gerçek zaman/odometre sınırları kullanılır. Aynı kimlikler, aynı tarih ve birebir aynı manuel mesafe/tüketim çifti ile zaman veya kilometre çakışmaları ayrılır. Tarih dışında sınırı olmayan manuel sürüş ile diğer tür sürüşün olası aynı gün çakışması da ayrılır.
- Sayaç aralığı doğrudan sürüşlerle veya daha önce kabul edilmiş sayaç aralığıyla zaman/odometre bakımından çakışıyorsa tamamı hariç tutulur. Sadece günlük tarih biliniyorsa o tarihe değen sayaç aralığı konservatif biçimde dışarıda tutulur. Kısmi mesafe veya enerji uydurulmaz. Sürüşlerden kalan diğer sayaç aralıkları kullanılabilir. Manuel kayıtların gerçek başlangıç/bitişi bilinmiyorsa bütün olası çakışmaların önlenmesi garanti değildir.
- Önceki sahip işaretli kayıtlar dışarıda tutulur; bilinen sahiplik başlangıç tarihi/km sınırları da kontrol edilir. Eski sürüşte odometre ve sahiplik başlangıç tarihi yoksa önceki sahibin verisini tespit etmek mümkün olmayabilir.
- Belirsiz veya eksik şarj kaydını düzeltmeden sayaç sonucunu zorla kabul ettirmeyin. Kullanılabilir aralık yoksa mevcut manuel/standart tüketim referansı kullanılabilir. Geriye dönük sıcaklık, şarj zamanı, SOC veya km uydurulmaz.

## 4. Kişisel referans ve aylık eğilim

Her iki model de en az 5 bağımsız örnek (en az 50 km) ve toplam 300 km ister; aykırı değerler çıkarıldıktan sonra eşik sağlanmalıdır. Normalize model yalnız geçerli sıcaklık bilgili sürüşlerdir. Sayaç aralıkları dönem sıcaklığı bilinmediğinden normalize modele katılmaz. Karma modelde bütün uygun uzun sürüşler ile her şarj çevriminin çakışmasız sayaç aralıkları (toplamı en az 50 km) kullanılır. Beş ayrı çevrim yerine bir çevrimde beş okuma yeterli değildir. Ağırlık 200 km/örnekle sınırlandırılır. Önerilen senaryo payı normalize modelde en az %15, karma modelde en az %20; geçmiş hata 90. yüzdelik değeri daha büyükse yukarı yuvarlanır, %40 üzeri sapmada öneri uygulanamaz. Yeterli ayrı tarih varsa sonraki tarihler hata kontrolü için ayrılır; sınırı aşan sayaç çevrimi test kümesine alınmaz. Bu pay güvence aralığı değildir.

**Karma referans bir düz yol/ılıman hava kalibrasyonu değildir.** Geçmiş tüketim iklim, hız, rüzgâr, eğim, lastik ve klima etkilerini barındırabilir; gelecekteki rota modelinin düzeltmeleri kısmen aynı etkileri tekrar ekleyebilir. Yeni koşullarda düşük tahmin de mümkündür. Uygulama, tahmini kullanıcı onayıyla mevcut referans alanına aktarır; önceki kayıtlar ve araç ayarları değişmez.

Aylık ve mevsimsel tablolarda uygun bağımsız aralıkların toplam km ve enerjiye göre ağırlıklı gözlenen tüketimi gösterilir. Kısa ama kabul edilmiş aralıklar da bu tablolara girer; kalibrasyon kapsamı farklı olabilir. Ayı aşan aralıklar toplamda korunur, her iki aya keyfi paylaştırılmaz. Mevsim takvim aylarıdır, gerçek sıcaklık ölçümü değildir. v0.26.2 ile genel aylık rapor ve Dashboard da ortak bağımsız aralık çözümleyicisini kullanır. Genel analizdeki dış sıcaklık uç-ortalaması bir karşılaştırma göstergesidir; EV normalize modeline aktarılmaz.

## 5. Ayrı SOC ve sahiplik karşılaştırmaları

- SOC/km: teyitli kayıtlı şarj geçmişi ile SOC gözlemleri ve tam sürüş başlangıç/bitiş noktaları incelenir. Araya şarj giren, SOC artan, km gerileyen, zaman sınırı belirsiz veya 7 günü aşan pencereler dışarıda kalır. En az 30 km ve 8 SOC puanı düşüş gerekir. Kullanılabilir kapasite girilmişse o, değilse referans kapasite kullanılır. Bu bir SOC/kapasite tahminidir.
- Sahiplik enerji dengesi: mevcut **tüm sahiplik şarjları eksiksiz kayıtlı** onayı, başlangıç ve güncel SOC/km, geçerli güncel kayıt zamanı, AC/DC verimleri ve kapasiteyle mevcut enerji dengesi yöntemi kullanılır. Şarj zaman/süre ve sahiplik sınırları belirsizse sonuç gösterilmez. Dönem sonrasına ait veriler eski hareket tarihinin karşılaştırmasına sızdırılmaz.
- Bu iki yöntem modele veya sayaç/sürüş toplamına eklenmez; örtüşebilir ve farklı kapsama sahip olabilir. Bağımsız doğrulama veya doğrudan BMS ölçümü değildir.

## 6. Kurulum ve test

Bu bir v0.22.3 üzerine fark paketidir. Araç/EPVYS yedeklerini alın; ZIP içindeki dosyaları aynı yollara yükleyin. Diğer dosyaları silmeyin. Firebase güvenlik kuralları, EPDK REST verisi, otomasyon hesabı, GitHub Actions, Secrets/Variables ve şarj optimizasyon motoru değişmedi. Ctrl+F5 sonrası v0.22.3a sürümünü kontrol edin. iPhone'da uygulamayı kapatıp yeniden açın. Gerçek kayıtlarınız bu cihazda analiz edilecektir.

Otomatik regresyon ve sayaç testleri sentetik kişisel kayıtlarla yapıldı. Chromium'da gerçek rota paneli, gerçek Blob Web Worker ve taklit yol/harita/EPDK arayüzüyle test edildi. Kullanıcının gerçek kişisel veri seti, canlı Firebase/HeiGIT/GitHub Pages ve gerçek iPhone kabul testi yapılmadı. DC şarj kalibrasyonu bu sürümde değiştirilmedi.
