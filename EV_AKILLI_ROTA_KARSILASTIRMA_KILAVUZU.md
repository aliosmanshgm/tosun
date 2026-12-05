# TOSUN v0.25.0c3 — Akıllı EV Rota Karşılaştırması

## Kullanım
1. v0.25.0c2 üzerine fark paketini kök klasör yapısını koruyarak uygulayın. Alt bilgide c3 görünmelidir. Site verisini, rakım önbelleğini ve kota geçmişini silmeyin.
2. Hareket SOC değerini teyit edin; kullanılabilir kapasite, referans tüketim, rezerv, varış SOC hedefi ve Gelişmiş moddaki şarj/sağlayıcı/tarife tercihlerini kontrol edin. Ekranda halen uygulanmış kişisel model ya da elle girilmiş mevcut değerler kullanılır. Karşılaştırma sırasında kişisel model otomatik uygulanmaz; normal planlamada otomatik model yenilenirse sonuç değişebilir.
3. Başlangıç, zorunlu ara duraklar ve varışı belirleyin; **Rota seçeneklerini getir**. Sihirbazdan da alternatif keşfi yapılabilir. c2'nin benzerlik, kaynak ve 60 dakikalık oturum önbelleği kuralları devam eder.
4. **Akıllı EV rota karşılaştırması** alanından tüm adaylar için tek bir şarj stratejisi seçin (en hızlı toplam süre, en az şarj durağı, en düşük yol üzeri şarj maliyeti veya zaman/maliyet dengesi). İsterseniz hareket saati meteorolojisini de işaretleyin. Varsayılan kapalıdır; hava etkisi sıfır varsayılır, gerçek hava tahmini değildir.
5. **EV rotalarını karşılaştır**. En fazla üç geçerli aday sırayla mevcut DEM, enerji ve gerçek şarj optimizasyonu Worker'ı ile hesaplanır. Her aday için aynı araç, rezerv, hedef, enerji senaryosu, CCS güç/filtre, arama, koridor, fiyat, zaman değeri ve hareket saati girdileri kullanılır. Rakım için mevcut ekonomik seçim 2 km, diğer seçimler dengeli 1 km adaptif ön profil olarak uygulanır; HeiGIT kendi rakımını kullanır. Kayıtlı tarife eksikse fiyat bilinmiyor gösterilir. İstenen strateji uygun değilse otomatik olarak başka stratejiye geçilmez.
6. Karşılaştırma tablosunda toplam tırmanış/iniş, ilk yol enerjisi, şarjsız varış SOC, tahmini sapma dahil mesafe/süre, batarya kullanımı, alınacak DC enerji, durak sayısı, net şarj, mola/işlem süresi, toplam süre, varış ve olay noktalarındaki minimum SOC, yol üzeri şarj maliyeti ve fiyat kapsamı gösterilir. Durak ayrıntıları açılabilir. Liderler yalnız uygun hesaplanmış rotalar arasında gösterilir; eksik aday varsa kapsam yazılır. Maliyet lideri için bütün uygun adayların fiyatı bilinmelidir; eşitler birlikte gösterilir. Tek uygun sonuçta lider sıralaması yoktur.
7. İstediğiniz adayın **Bu yolu seç** düğmesiyle onay verin. Geçerli karşılaştırmanın seçilen stratejisi standart planlayıcıya aktarılır; ön profili olan OSRM için Open-Meteo etkinleşir. İlk yol geometrisi ve aynı moddaki hazır rakım profili korunur. Ardından **Rotayı planla / güncelle** ve gerekli **Nihai rotayı ve dinamik meteorolojiyi doğrula** adımlarını çalıştırın. Ön karşılaştırma planı navigasyon ya da yolculuk defterine aktarılmaz.

## Tanımlar ve sınırlar
- Tahmini batarya kullanımı: hareket batarya enerjisi eksi varış batarya enerjisi artı duraklarda bataryaya giren enerji (modelin sapma ve yardımcı tüketimleri dahil). Şebekeden alınan DC enerji ayrı gösterilir. İlk yol enerjisi, seçilen normal/kötümser senaryonun rota enerji tahminidir ve durakları içermez. Optimizasyon net negatif segmentlere kredi vermez.
- Minimum SOC, hareket, durak varış/ayrılış ve son varıştaki model değerlerinin minimumudur; yolun her noktasındaki ölçüm değildir. Gerçek SOC garantisi yoktur.
- Şarj fiyatı yol üzeri DC enerjisi içindir; başlangıç batarya enerjisi, varış sonrası enerji, otoyol ücretleri, otopark/işgaliye ve kuyruk dahil değildir. Rotalar farklı varış SOC üretebilir. Eski ve değişken fiyatlar işaretlenir; güncel fiyat/müsaitlik operatörden teyit edilmelidir.
- Hava seçeneği açıkken her aday için sürüş ve planlı ziyaret saatlerine göre tahmin alınır. Eksik hava ya da rakım adayın EV hesabını engeller. Şarj nedeniyle değişen saatler, gerçek istasyon sapmaları ve güzergâh erişimi yalnız nihai doğrulamada ele alınır. DEM gerçek yol rakımı olmayabilir, özellikle köprü/tünellerde.
- Karşılaştırma aktif planı değiştirmez. Sonuçlar oturumluk; ayar/bağlam değişikliği, iptal, girişten çıkış veya yeni normal planlama ile temizlenir. Mevcut kalıcı rakım önbelleği ve kota sayaçları kullanılır. Aynı moddaki aday profilleri 60 dakikalık yol adayı ömrü boyunca bellekte yeniden kullanılabilir. Hava seçeneği ile her yeni karşılaştırmada yeni hava isteği gerekebilir.
- c4 güzergâh sabitleme uygulanır; nihai servis teknik noktalarla da belirgin farklı güzergâh döndürürse güvenlik kontrolü devam eder. Karşılaştırma, nihai kontrol veya canlı trafik/şarj müsaitliği yerine geçmez.

## Kabul testi
- Kısa rotada iki/üç farklı yol getirin; SOC teyidi sonrası varsayılan hava hariç ön karşılaştırma yapın. Aday renkleri ile tablodaki numaraları eşleştirin. Önceki plan değişmemelidir.
- Hava seçeneği ile tekrar karşılaştırın; aynı moddaki rakım profili kullanılmalı, hava kapsamı eksik aday sıralanmamalı. Kota ekranında sayaçları kontrol edin. Normal planlama için tüm verileri yeniden sorgulamak gerekmiyor.
- Farklı şarj stratejileri ve uzun rota: zorunlu CCS durağı, bilinmeyen tarife, manuel yedek fiyat, rezerv ve varış hedefi testleri. Bir adaya ulaşılamıyorsa sayı uydurulmamalı.
- Bir aday seçin; normal planlama ve nihai doğrulama yapın. Karşılaştırma tek başına kayıt/navigasyon izni vermez. Güzergâh değişikliği uyarısını dikkate alın.
- Hesaplama sırasında iptal, değişen SOC ve tarife, oturum kapatma; rakım önbelleği korunmalı. Gerçek servis ve telefon kabulü gereklidir.

## Otomatik testler
`node --test tests/*.test.js`; `python tools/test-alternative-ev-browser.py`. Chromium testinde harita olayları, dış API'ler ve localStorage taklit edilir; gerçek uygulama ve şarj Worker kodları çalışır. Canlı API veya iPhone testi değildir.

> **v0.25.0c3-r1:** Yeni keşif adayları c3 ile aynı EV karşılaştırma motorunu kullanır; teknik geçiş noktaları ziyaret/şarj sayılmaz. [Yeni keşif kılavuzu](EV_AKILLI_GUZERGAH_KESFI_KILAVUZU.md).
