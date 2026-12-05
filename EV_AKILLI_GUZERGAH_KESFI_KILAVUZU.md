# TOSUN v0.25.0c3-r1 — Akıllı Alternatif Güzergâh Keşfi

## Amaç ve kurulum

c3 üzerine fark güncellemesidir. JSON yedeği alın, ZIP içeriğini depo köküne klasör yapısını koruyarak aktarın, Commit/Push yapın ve alt bilgide v0.25.0c3-r1 olduğunu doğrulayın. Site verisi, kalıcı rakım önbelleği, kota ve verimlilik geçmişini silmeyin. Firebase yapılandırması/güvenlik kuralları/araç verisi değişmez. Servis worker yeni sürüm anahtarı kullanır.

## c3-r2 harita özeti düzeltmesi

c3-r2 sürümünde harita özeti, aktif EV planı dışında incelenen keşif taslağını veya vurgulanan aday yolu da gösterir. Geçiş noktası seçimi yeni bir hesaplama değildir; rota seçenekleri getirilince uygun manuel aday vurgulanır. Ayrıntılar: [Harita özeti düzeltme kılavuzu](EV_HARITA_OZET_DUZELTME_KILAVUZU.md).

## Kullanım

Akıllı EV planlayıcı > Yol rotası seçenekleri > Akıllı alternatif güzergâh keşfi:

- Akıllı keşif (varsayılan): önce HeiGIT ve OSRM'nin doğal sonuçları. Hedef 3 (2 de seçilebilir). Eksik sayıda aday ve en az 60 km'lik bir etap varsa en fazla 4 ek yol denemesi yapılır. Hedefe ulaşıldığında durur.
- Yalnız servislerin doğal alternatifleri: önceki c3 davranışı.
- Haritadan / koordinattan geçiş noktası: istenen etabı seçin, haritada noktaya dokunun veya enlem, boylam girin. Nokta seçimi ağ sorgusu yapmaz. Rota seçeneklerini getir dediğinizde doğal adaylara ek olarak en fazla bir elle keşif isteği gönderilir. Geçerli elle aday, gösterilen 2/3 aday sınırında korunur. Manuel nokta tüm güzergâhlara eklenmez; yalnız o adayın teknik kısıtıdır. İstediğiniz noktaya mutlaka uğrayacaksanız c1 durak sihirbazından zorunlu durak tanımlayın.
- Keşfedilen ek yollarda en fazla ilave mesafe varsayılan %20 (%5–50); referans en hızlı doğal adayın mesafesidir. Sürüş süresi en fazla %50 uzun olabilir. Doğal alternatifler önceki geometrik karşılaştırmadan geçer; ek keşif mesafe sınırı yalnız ek keşif sonuçlarına uygulanır.
- Seçenekleri getir, haritayı ve aday açıklamalarını incele. EV rotalarını karşılaştır ile c3 enerji/şarj ön hesabı, ardından seçim, normal plan ve nihai kontrol.
- Aynı koordinatlar, sağlayıcı anahtarı, hesap, doğal sonuçlar ve keşif ayarları için 60 dk oturum önbelleği. Başarısız denemelerin sonucu da geçici olarak tutulabilir. Seçenekleri yeniden sorgula, bu önbelleği atlar ve yeni yol istekleri oluşturur. Aktif planı değiştirmez.

## Teknik yöntem

Her doğal sonuç mevcut c2 standart tosun-road-v1 doğrulamasından ve c3 geometrik elemeden geçer. Eksik seçenekler varsa, erişilebilir ve doğal yol üretmiş sağlayıcılardan şu ek yöntemler sırayla denenebilir:

1. HeiGIT `options.avoid_features=["tollways"]` (sağlayıcı desteklerse).
2. Uzun etap üzerinde mesafe boyunca seçilmiş noktalara göre iki taraf/etaplarda geometrik koridor denemeleri. Sapma konumu yaklaşık etap uzunluğunun %9'u, 10–45 km ile sınırlıdır. Bu koordinatlar yol konumu varsayımı değildir. Gerçek yol geometrisini OSRM veya HeiGIT üretir; OSRM için `continue_straight=true` istenir. 
3. Gerekiyorsa HeiGIT `avoid_features=["highways"]` veya kalan geometrik denemeler; toplam en çok 4 ek istek. Yol filtrelerine ilişkin servis desteği garanti değildir. Başka yol bulmak için aynı başarısız isteği otomatik tekrar etmeyiz. OSRM istekleri arasındaki mevcut 1,1 saniye kuralını korumak için ek OSRM denemesinden önce iptal edilebilir 1,2 saniye bekleme uygulanır. 429/kota, erişim ve ağ hatası alan sağlayıcı o keşifte tekrar kullanılmaz. Diğer sağlıklı sağlayıcı değerlendirilebilir.

Teknik nokta geçerli bir yola eşlenmeli: otomatikte en çok 2 km, elde seçilende 300 m; tüm özgün duraklar için 300 m. Birbirini izleyen yol kesimlerinde belirgin geri dönüş/saplama varsa aday reddedilir. Teknik noktanın iki sağlayıcı etabı birleştirilir, mesafe/süre toplanır ve özgün durak sırası, mola, zorunlu şarj ve etap sayısı aynen kalır. Geometri ve sağlayıcının bildirdiği toplamlar korunur. Nokta ayrıca adayın geçici keşif metadatasında saklanır. c3 mevcut enerji modeli ve Worker değiştirilmemiştir.

Benzerlik: mevcut %97 çift yönlü eşleşme ve %3 geometrik uzunluk ölçütü; ek keşifte ayrıca iki yönde de en az %3 farklı kesim ve kısa mesafelerde min(1 km, kısa geometrinin %15'i) mutlak fark ölçütü. Aynı ana yola gidip dönen basit bir sapma, salt uzunluk farkıyla alternatif sayılmaz. Bu algoritma yol kimliği veya yol yüzeyi doğrulaması değildir. Geçiş noktası kırsal, tali yol veya elverişsiz bağlantıya denk gelebilir. Yol güvenliği/kalitesi, ücretler, anlık kapanışlar veya trafik garanti edilmez; kullanıcı haritada incelemelidir. Ücretli/otoyol hariç etiketi sağlayıcıya gönderilen bir istektir, ücret/otoyol durumunun bağımsız doğrulaması değildir.

## Kota ve güvenlik

Doğal sorgular artı en fazla dört ek yol denemesi; bu aşama Open-Meteo rakım/meteoroloji kullanmaz (HeiGIT mevcut adaptörü ile yerleşik rakım döndürebilir). Diğer bağımsız cihaz hava sorguları hariç. Kota, 429 ve önbellek anahtarları değişmedi. Harita karoları ayrıca ağ kullanabilir. Doğal ve keşif sonuçları yalnız açık oturumda, hesap/itinerary/anahtar bağlamıyla saklanır; Firebase'e yazılmaz. Giriş/anahtar/nokta değişimi, iptal ve planlayıcıdan ayrılma aktif keşfi geçersiz kılar. Sağlayıcı geçişi yalnız seçimle yapılır.

Keşfedilen aday ilk EV planlamasında tam servis geometrisiyle kullanılır. Keşif noktası yeni bir kullanıcı durağı değildir. c4 güzergâh sabitleme henüz uygulanmadı: nihai yol kontrolü teknik nokta ya da yol tercih filtresini yeniden uygulamadan sağlayıcıdan yol ister; belirgin rota değişiminde doğrulama ve navigasyon aktarımı engellenir. Yeni adaylar ön plan/karşılaştırma için kullanılabilir. Bu engeli atlamayın.

## Kabul testi (gerçek cihaz)

1. c3 üzerine güncelleme; alt bilgiyi ve mevcut rakım/kota kayıtlarını kontrol edin.
2. Ankara–Aydın rotasını seçin. Akıllı keşif, 3 hedef ve %20 sınırla Seçenekleri yeniden sorgula. Ek deneme/ret nedenlerini ve farklı geometrileri inceleyin. Tek uygun aday da geçerli sonuçtur.
3. 2 hedef veya %30 sınır deneyin (ayar değişikliği listeyi temizler; yeni istek açık eylemle yapılır). Tekrar aynı ayarla normal seçenekleri getir, önbellek kullanılmalı.
4. Haritadan/koordinattan bir teknik geçiş seçin. Çok duraklı yol için uygun etabı seçin; mola/şarj duraklarını değiştirmediğini ve harita seçimi sırasında yol isteği yapılmadığını doğrulayın.
5. EV rotalarını karşılaştır. Seçilen keşif adayında normal planlama farklı bir yol istememeli. Nihai kontrol farklı güzergâh döndürürse mevcut güvenlik engeli beklenir.
6. Kota/ağ hatasında kısmi sonuç ve aktif planın korunmasını, iptali ve çıkışta manuel koordinatın temizlenmesini kontrol edin.

## Otomatik test

`node --test tests/*.test.js`, `python tools/test-smart-discovery-browser.py` ve diğer Chromium testleri. Testlerde gerçek uygulama ve optimizasyon Worker'ı, taklit servis yanıtları, depolama ve harita olayları kullanıldı. Uzun rota testinde doğal sonuçlar aynı, iki geçerli koridor adayı ve bir reddedilen ücretli yol filtresi sonucu, 3 ek deneme; canlı Ankara–Aydın sonucu değildir. Canlı HeiGIT/OSRM, gerçek harita ve iPhone/GitHub Pages kabulü gerekir.

## Kaynak teknik belgeler

- OSRM: https://project-osrm.org/docs/v5.24.0/api/
- ORS seçenekleri: https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/routing-options
- ORS sunucu sınırları: https://giscience.github.io/openrouteservice/hosted-api-restrictions
