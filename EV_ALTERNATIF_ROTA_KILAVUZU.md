> **c3 güncellemesi:** EV ön karşılaştırması için `EV_AKILLI_ROTA_KARSILASTIRMA_KILAVUZU.md` belgesine bakın. Aşağıdaki c2 yol keşfi ve seçim kuralları devam eder.

# TOSUN v0.25.0c2 — Alternatif Rota Üretim Motoru

## Kullanım
1. Başlangıç, varış ve varsa tüm ara durakları seçin. Durak sihirbazında **Taslağı uygula ve rota seçeneklerini getir** veya planlayıcıdaki **Rota seçeneklerini getir** düğmesini kullanın.
2. İki sağlayıcıya aynı sıralı koordinatlar gönderilir. HeiGIT için kayıtlı anahtar gerekir; OSRM anahtarsızdır. Sağlayıcının kendi isteği başarısız olduğunda diğeri bağımsız olarak değerlendirilir.
3. En çok üç farklı gerçek yol seçeneği, tahmini trafiksiz sürüş süresine göre sıralanır. Renkler haritada ve kartlarda eşleşir. Karttan veya haritadan vurgulayın. Haritaya dokunmak tek başına rotayı seçmez.
4. **Bu yolu seç** düğmesiyle onay verin. Önceki EV/şarj planı geçersiz olur, tüm kullanıcı durakları korunur. Seçilen yolun ham geometrisi mevcut 60 dakikalık yol önbelleğine aktarılır. Normal **Rotayı planla / güncelle** ile enerji planlamasına geçin; ilk hesaplamada yeni yol isteği yapılmaz. OSRM seçiliyken Open-Meteo rakımını ve hareket SOC teyidini kontrol edin.
5. Daha önce oluşturulmuş planı değiştirmeden seçenekleri görüntüleyebilirsiniz. **Seçili güzergâhtan vazgeç** seçim ve buna bağlı planı temizler. Nokta veya yol sağlayıcısı değişirse seçim temizlenir. OSRM rakım modu/hassasiyeti değişirse seçili yol korunur, rakım tekrar değerlendirilir.
6. **Seçenekleri yeniden sorgula** yol servisine yeni istek gönderir; normal seçenek getirme aynı oturum ve aynı koordinatlarda geçerli sağlayıcı sonuçlarını 60 dakikaya kadar kullanır. Seçili alternatif varken tüm verileri yenilemek yerine seçenekleri yeniden sorgulayın ve aday seçin. Oturum kapanınca adaylar ve seçim temizlenir.

## Sağlayıcı stratejisi
- OSRM: iki nokta için `alternatives=2` (ana rota dahil en fazla 3 aday işlenir), çok noktalı istekte ana rota. Çok noktalı alternatif üretimi kullanılan demo sunucu için garanti edilmez.
- HeiGIT: önce ana rota; yalnız iki nokta ve doğrulanmış ana rota <= 90 km ise `alternative_routes` ile en çok 3 aday istenir (ORS yayımlanan 100 km sınırı için güvenlik payı). İlave alternatif isteği başarısızsa ana rota korunur. Uzun/çok duraklı rotalarda ana rota alınır. Gerçek HeiGIT endpoint desteği canlı kabulde sınanacaktır.
- Ortak `tosun-road-v1` sözleşmesi, geometri, etap, mesafe/süre ve durak eşleşmelerini ayrı adaylar için doğrular. Hatalı adaylar diğer geçerli yolları engellemez. Başlangıç/ara durak/varış sırası değişmez. 300 m yol eşleme sınırı mevcut sistemle aynıdır.
- Adayların geometrileri iki yönde örneklenip yakınlık ve geometri uzunluğu açısından karşılaştırılır. Normal örnek aralığı 100 m, örnek sınırı 8.000, minimum yakınlık toleransı 180 m (çok uzun rotalarda örnek aralığına göre büyüyebilir). Her iki yönde en az %97 kapsama ve en fazla %3 geometrik uzunluk farkı benzer kabul edilir; aynı sayıda etapta etap bazında da kontrol edilir. Bu bir yaklaşık koridor ölçümüdür, yol kimliği veya navigasyon manevrası eşitliği değildir; paralel yakın yolları veya küçük sapmaları birleştirebilir. En kısa servis tahminli sürüş süresine sahip temsilci ve benzer kaynakların adları gösterilir. Üçten fazla farklı adayın ilk üçü sunulur.

## Kota ve güvenlik
- Aday keşfinde Open-Meteo rakım/meteoroloji isteği yok. HeiGIT kendi rotasının rakımını döndürebilir. Mevcut API kota katmanı, OSRM hız sınırı, iptal ve sağlayıcı hataları korunur. Kısmi sonuçlar açıkça açıklanır; alternatif sayısı garanti edilmez.
- Adaylar yalnız açık oturum belleğinde, hesap, sıralı koordinatlar ve anahtar bağlamıyla ilişkilidir. Firebase, araç kayıtları, yerel kalıcı DEM noktaları ve sayaç şeması değişmez. Koordinatlar açıkça başlatılan istekle iki dış yol servisine iletilir. Harita dış karo/kitaplık sağlayıcısını kullanabilir.
- Adaylar doğrulanmış EV yolculuğu değildir. c2 yol, mesafe ve sürüş süresi karşılaştırır. Enerji, SOC, maliyet ve şarj alternatifleri c3 kapsamıdır.
- Nihai yol kontrolünde servis belirgin şekilde farklı bir yol döndürürse, seçilmiş adayla koridor eşleşmesi kontrol edilir; eşleşme yoksa nihai doğrulama ve aktarım engellenir, ilave DEM isteği başlamaz. c4 itibarıyla teknik sabitleme ve sınırlı yerel DC sapması değerlendirmesi uygulanır; başarısızlıkta engel sürer. Bkz. EV_GUZERGAH_SABITLEME_KILAVUZU.md. Harici navigasyonun aynı yolu hesaplaması garanti değildir.

## Kabul testi
- c1 üzerine fark paketini klasör yapısını koruyarak uygulayın. Alt bilgi v0.25.0c2 olmalıdır. Site verisini/kalıcı rakım önbelleğini silmeyin.
- Kısa iki noktalı yol: anahtarsız OSRM seçeneği, anahtarla HeiGIT eklenmesi, benzer sonuçların birleştirilmesi ve renklere göre vurgulama. Gerçek servis yalnız bir rota döndürürse bu geçerli sonuçtur.
- Ankara–Aydın uzun yol: HeiGIT ana rota, OSRM alternatifleri varsa ayrı aday. Çok duraklı yolda sıralı durakların korunması ve ana rotaların karşılaştırılması.
- Aynı noktalarla ikinci kez seçenek getir: geçerli sağlayıcı gruplarında yeni rota isteği olmamalı. Zorla yeniden sorgulama yeni istektir.
- Aday keşfinde Open-Meteo sayaçları artmamalı (başka bağımsız hava işlemleri hariç). Seçimden sonra normal EV planlamasında yol tekrar sorgulanmamalı. Son kontrol farklı yol verirse engel beklenir.
- Aday keşfini iptal edin ve aktif planın korunmasını kontrol edin. Nokta değiştirince eski liste/seçim temizlenmeli; çıkışta oturum adayları silinmeli.

## Test kapsamı
Node otomatik test dosyaları ve Chromium testlerinde gerçek uygulama modülleri, taklit rota/rakım/hava yanıtları ve harita olayları kullanılır. Gerçek servis, gerçek tarayıcı haritası/karoları, GitHub Pages ve iPhone kabulü kullanıcı cihazında yapılmalıdır.

Belgeler: https://project-osrm.org/docs/v5.24.0/api/ ; https://giscience.github.io/openrouteservice/hosted-api-restrictions ; https://github.com/project-osrm/osrm-backend/issues/7270

> **v0.25.0c3-r1 güncellemesi:** Doğal sonuçlar yetersizse akıllı koridor keşfi, elle geçiş noktası ve 2/3 aday hedefi eklenmiştir. Ayrıntılar: [Akıllı güzergâh keşfi](EV_AKILLI_GUZERGAH_KESFI_KILAVUZU.md). Aşağıdaki c2 açıklamaları tarihsel altyapıyı anlatır.
