> **v0.25.0d:** OSRM için yerel ve karma DEM, bölgesel raster yönetimi ve çevrimdışı rakım; [güncel kılavuz](EV_CEVRIMDISI_DEM_KILAVUZU.md). Aşağıdaki çevrimiçi davranış korunur.

> **v0.25.0b-r2:** Yeni verimlilik merkezi, hesap bazlı ölçümler, yerel nokta haritası ve performans iyileştirmesi için [Rakım Verimlilik Kılavuzu](EV_RAKIM_VERIMLILIK_KILAVUZU.md). Mevcut rakım ve kota anahtarları korunur.

# TOSUN v0.25.0b-r1 — Akıllı Rakım Örnekleme ve Kota Optimizasyonu

## Kurulum

Bu fark paketi **v0.25.0b** üzerine uygulanır. Önce araç JSON yedeğini ve deponun mevcut sürümünü saklayın. ZIP'i klasör yapısını koruyarak depo köküne açın; Commit/Push sonrasında uygulamayı yeniden açın ve alt bilgide `v0.25.0b-r1` görünmesini kontrol edin. Service Worker önbellek adı değişmiştir. **Tarayıcı site verilerini/LocalStorage'ı temizlemeyin.** Gerekirse normal sayfa yenilemesiyle yeni sürümü yükleyin. Önceki `tosun_terrain_b4_v1_` ve `tosun_api_budget_b4_v1` anahtarları değiştirilmedi; b4/b döneminde kaydedilmiş geçerli rakım noktaları, saklama onayı ve kota kayıtları aynen kullanılabilir. Firebase, araç kayıt şeması, API anahtarı yönetimi ve güvenlik kuralları değişmedi.

## Kullanım

Rota servisi ve API ayarları > OSRM (anahtarsız) > Open-Meteo / Copernicus DEM > **OSRM ön planlama rakım hassasiyeti**. Varsayılan Dengeli'dir. Hassasiyet açık oturuma aittir (çıkış sonrası Dengeli); yol/rakım sağlayıcı tercihleri önceki gibi hesap bazında saklanır. Hassasiyeti değiştirmek eski EV planını geçersiz kılar; başlangıç/varış/ara duraklar korunur. Normal **Rotayı planla / güncelle** kullanın.

| Mod | Hedef en büyük örnek aralığı | Kullanım |
| --- | ---: | --- |
| Ekonomik | 2.000 m | Ön plan ve keşif |
| Dengeli | 1.000 m | Varsayılan ön plan |
| Hassas | 500 m | Daha sık ön örnekleme; nihai yol kontrolü de bu modu kullanır |

İlk iki modda, sorgulanan örnek çiftleri arasındaki ortalama mutlak eğim en az %5 ve aralık 750 m'den büyükse, tek ek sıklaştırma turunda yaklaşık 500 m aralığa geçilir. Bütün yolun düz olduğu varsayılmaz; kısa ve iki uç arasında gizlenen eğimler kaçabilir. 2.400 örnek sınırı korunur; sınır nedeniyle sıklaştırma mümkün değilse ön planın gerçek en büyük örnek aralığı gösterilir. Çok uzun ön planlarda hedef aralık büyüyebilir. Nihai 500 m hedefi (1 m sayısal tolerans) 2.400 örnek sınırı içinde karşılanamazsa nihai plan üretilmez; daha kısa yolculuklara bölün. DEM arazi yüksekliğidir, tünel/viyadük yol kotu değildir. Örnekleme aralığı DEM çözünürlüğü veya rakım doğruluğu değildir.

### Ortak yol noktalarının yeniden kullanılması

Önce eski altı basamaklı koordinat anahtarları korunur. Geçerli oturum ve etkin kalıcı önbellekteki örnekler güzergâh kenarları üzerinde aranır. Eski nokta ile yolun doğrusal kenarı arasındaki fark en çok 0,15 m (yuvarlama toleransı) olmalıdır. Noktanın kendi anahtarındaki gerçek ölçülmüş DEM değeri kullanılır; geometriye yerleştirme yol kenarı üzerine izdüşümdür. Yakın sokak/istasyon/komşu yol rakımları birbirinin yerine kullanılmaz. Eski örnekler arasındaki boşluklar tamamlanır, etap sınırları zorunludur; ilk/son/ara durak ve tüm orijinal yol köşeleri korunur. Yeni algoritma, eşit aralıklı plana göre daha az yeni nokta sorguladığı durumda eski örnek ağırlıklı planı seçer. Geometri değişikliği veya yuvarlama toleransını aşan farklı yol koordinatları nedeniyle gerçek yeniden kullanım oranı değişebilir. Kısmi rakım verisinden tamamlanmış EV tahmini yapılmaz.

### Kota yönetimi

Ön analizde mevcut rakım noktası sayısı, o aşamadaki eksik noktalar, kalan yerel uzun dönem rakım bütçesi ve HTTP istekleri gösterilir. Adaptif sıklaştırma yeni bir analiz aşamasıdır. Tahmin, canlı sunucu kotası değildir ve diğer sekmeler/cihazlar sorgu yapabilir. 500/4.000/8.000/240.000 yerel ortak bütçe ve 61 saniyelik pencere aynı kaldı. Rakım sorgusu her pencerede meteoroloji için 60 birim (küçük özel test limitinde en çok %20) pay bırakır. Bu ayrı sunucu kotası değildir. Yerel bütçenin tamamına meteoroloji erişebilir. 60 birim tüm olası hava isteklerini karşılamayı garanti etmez.

Her rakım paketi, atomik yerel kota rezervasyonu (desteklenen sekmelerde Web Locks) ile kalan dakika/saat/gün/30 günlük bütçeye göre 1–100 koordinat alır. Dakikalık bekleme iptal edilebilir; uzun dönem kota engelinde işlem durur, alınmış noktalar korunur. Örneğin saatte 3.904/4.000 ortak birim kullanıldıysa, rakım için 36 birim ayrılabilir; kalan 60 birim hava için bırakılır. Sonraki rakım isteği yerel korumaya takılır; yeni HTTP isteği yapılmaz. Gerekirse kota açıldıktan sonra normal planlama ile devam edin. Hata mesajı en erken yeniden değerlendirme zamanını TSİ ve saniye cinsinden gösterir. `LOCAL_QUOTA` (sunucu isteği yok) ile `SERVER_429` (sunucudan alınan 429 veya o yanıtın bekleme kilidi) ayrıdır. Sunucu 429 sayacı yalnızca gerçek yanıt üzerine artar. `Retry-After` ve bekleme kilidi korunur. Yalnızca normal planlama önbelleği yeniden kullanır; Tüm verileri yeniden sorgula isteğe bağlı olarak önbelleği atlar ve kota tüketir.

### Nihai kontrol

Şarj duraklı doğrulama aynı yol sağlayıcısıyla güncel geometriyi alır ve OSRM için Hassas 500 m hedefini kullanır. Ekonomik ve Dengeli ön planlarda, şarj gerekmese bile nihai yol/rakım kontrolü gerekir. Standart modda dinamik hava kontrolü de başarılı olmadan navigasyon aktarımı ve nihai kayıt açılmaz. Gelişmiş modun mevcut yalnız yol kontrolü seçeneği korunur ve dinamik hava kontrolü olarak sunulmaz. Ön plan üzerinde meteoroloji/enerji/şarj tahmini yapılabilir ancak doğrulanmış nihai SOC değildir. Kota/bozuk rakım/başarısız nihai kontrolde önceki doğrulanmış plan yeniden kullanılmaz. HeiGIT'in yerleşik rakımı ve OSRM yalnız yol modu değişmez.

## Kabul testi

1. v0.25.0b-r1 alt bilgisini, kalıcı saklama onayını ve eski geçerli rakım sayısını kontrol edin. Sayaçları sıfırlamayın; eski saatlik kullanımın zamanla pencereden çıkmasını bekleyin.
2. OSRM + Open-Meteo, Dengeli seçin. Önce daha önce sorguladığınız kısa güzergâhı normal planlayın. Rakım ön analizi, önbellekten ve yeni noktalar ile en büyük örnek aralığını kontrol edin.
3. Ankara–Aydın için normal planlama yapın. İhtiyaç duyulan yeni koordinatları not alın. Yerel kota engeli çıkarsa bildirilen zamana kadar tekrar sorgulamayın. Kalıcı önbellek açık olduğu için tamamlanan paketler sayfa yenilense de korunur.
4. Ara/DC durağı ekleyin, aynı yol parçalarının yeniden kullanımını kontrol edin. Yol değişirse yeni noktaların gerekebileceğini unutmayın.
5. Son yol ve hava kontrolünü yapın. Hassas rakım istatistiklerini, dinamik hava durumunu ve rezerv/varış SOC'yi kontrol edin.
6. Şarj gerektirmeyen kısa Ekonomik rotada ön plan kaydı/navigasyonun kapalı olduğunu; nihai kontrolün açıldığını ve başarılı kontrol sonrası kullanılabildiğini doğrulayın.
7. Ayarlar > Akıllı API kota ve rakım önbelleği ekranında kalan rakım bütçesi ile gerçek sunucu 429 sayacını kontrol edin.
8. HeiGIT'e geçiş ve yalnız yol modunu doğrulayın. Firebase ve mevcut kayıtlar korunmalıdır.

## Teknik testler

`node tests/ev-smart-elevation.test.js` eski 500 m örneklerin eklenen durak sonrası yeniden kullanımını, yakın paralel yolun reddini, tekrarlı yolları, üç hassasiyeti, eğim sıklaştırmasını, hassas doğrulamayı, kalıcı hesap ayrımını, 3.904/4.000 birim örneğinde 36 birimlik kısmi paketi/60 birimlik hava payını ve iki kota hata türünü sınar. `tools/test-elevation-browser.py` gerçek Worker ile şarjlı ve şarjsız ön plan/nihai kontrolü, iptali ve bozuk veri akışını sınar. Tüm Node testleri ve Chromium senaryoları taklit servislerle yürütülmüştür; gerçek GitHub Pages ve canlı sağlayıcı kabulü kullanıcı cihazında yapılmalıdır.
