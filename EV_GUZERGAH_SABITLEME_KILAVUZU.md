> **v0.26.1 güncellemesi:** Bu kılavuz c4 dönemindeki algoritmayı açıklar. Güncel sürüm önce gerçek duraklarla doğrulama yapar; otomatik sabitleme yalnız gerekirse devreye girer. Yeni yolun açık onayla ön plan yapılması ve ayrıntılı hata tanısı için [güncel kılavuzu](EV_AKILLI_GUZERGAH_DOGRULAMA_KILAVUZU.md) kullanın.

> **v0.25.0c4-r2 güncellemesi:** Navigasyon aktarımı varsayılan olarak gerçek yolculuk noktalarını içerir. Keşif geçişi veya bütün teknik sabitlemeler isteğe bağlıdır. Yedek EPDK CCS adayları ayrı listelenir; otomatik aktarılmaz. Ayrıntılar: [sade aktarım ve yedek istasyonlar](EV_SADE_AKTARIM_KILAVUZU.md).

> **v0.25.0c4-r1 güncellemesi:** OSRM etap sınırı kontrolü, metre bazlı sınırlı uzlaştırma ve çakışan isteğe bağlı teknik nokta için tek kontrollü tekrar. Ayrıntılar: [OSRM etap düzeltme kılavuzu](EV_OSRM_ETAP_DUZELTME_KILAVUZU.md).

# TOSUN v0.25.0c4 — Güzergâh Sabitleme Motoru

## Amaç

c3-r2'de görülen “Nihai yol servisi seçilen alternatiften belirgin biçimde farklı bir güzergâh döndürdü” hatasının nedenini ele alır. Seçilen gerçek adayın yol geometrisi, keşif geçiş noktası (varsa) ve HeiGIT yol tercih filtreleri korunur. Yeni yol cevabı doğrulanmadan rakım/enerji/şarj ve hava kontrolüne geçilmez. Bu mekanizma güzergâhı zorlamaya çalışır; yol sağlayıcısının aynı yolu döndürmesini garanti etmez.

## Kullanım

1. Başlangıç, varış ve varsa zorunlu durakları seçin. Rota seçeneklerini getirin; akıllı veya manuel keşif kullanılabilir.
2. Alternatifleri inceleyin, gerekiyorsa EV rotalarını karşılaştırın. “Bu yolu seç” ile gerçek adayı onaylayın. Normal planlamayı çalıştırın.
3. Şarj planını inceleyin. Son planı doğrula düğmesine basın. Otomatik eklenen DC duraklarıyla birlikte teknik geçiş noktaları aynı sağlayıcıya gönderilir. Seçili alternatifte şarj gerekmese bile nihai kontrol zorunludur.
4. Uygun yol dönerse teknik geçiş noktaları gerçek duraklardan ayrılır; servis etaplarının gerçek mesafe ve süre toplamları korunur. OSRM için 500 m hedefli hassas rakım ve seçili doğrulama moduna göre hava/SOC hesabı yapılır. Standart mod dinamik hava kontrolünü ister.
5. Başarı halinde turuncu teknik noktaları ve doğrulama ayrıntılarını inceleyin. Doğrulanmış planın aktarım bağlantıları ve dosya dışa aktarımı teknik noktaları da içerir; bunlar gerçek mola veya şarj değildir. Harici uygulamanın rotayı tekrar hesaplayabileceğini unutmayın.

## Algoritma ve sınırlar

- Aynı seçili yol sağlayıcısı; başlangıç/varış ve kullanıcı durakları ile otomatik DC olayları sıraları korunarak gönderilir. Keşif noktası seçilen gerçek yolun ilgili etabı üzerinde tutulur; aynı fiziksel durakla çakışıyorsa tekrar nokta eklenmez. Keşif için kullanılan ücretli yol/otoyol hariç tercihi HeiGIT'e yeniden iletilir.
- İlk sorguda en fazla 12 otomatik teknik nokta (yaklaşık 55 km aralığı hedefi; kısa rotada da bir orta nokta denenir); ikinci sorguda en fazla 24 otomatik teknik nokta, ilk noktalar korunarak başarısız aralık öncelikli sıklaştırma (yaklaşık 22 km genel hedef). Zorunlu keşif noktası ayrıca tutulur. Gerçek duraklar dahil en çok 48 nokta. Yakın noktalar birleştirilmez; gereksiz otomatik teknik noktalar atlanır. Sınırlar nedeniyle tam aralık garantisi yoktur.
- En fazla iki yol isteği; ikinci sorgu yalnız geometri/konum eşleşmesi başarısızsa ve farklı kontrol noktaları oluşturulabiliyorsa. HTTP hataları, 429, zaman aşımı ve iptalde otomatik tekrar yapılmaz. OSRM bekleme ve ortak kota korumaları aynen geçerlidir.
- Gerçek durakların yola eşleme sınırı 300 m, teknik ve keşif noktalarında 180 m. Her sıralı sabit kontrol aralığı iki yönlü geometrik olarak karşılaştırılır: normalde %97 kapsama ve %3 uzunluk farkı sınırı. Yakın paralel yolların kesin yol kimliği tespit edilemez.
- Otomatik DC istasyonları için yalnız istasyonun izdüşümünün 3,5 km dahilinde olduğu durumda, hem yol boyunca hem coğrafi olarak sınırlanmış yerel istisna değerlendirilebilir. Ana yola yakınlık dışında kalan örneklerin en az %97'si eşleşmelidir; sürekli eşleşmeyen kesim 1 km'yi aşamaz. Yeterli maskelenmemiş örnek ve aralık uzunluk sınırı aranır. Bu, istasyona erişimin kesin doğrulanması veya sınırsız sapma izni değildir. Kullanıcı ilave yol sınırı, gerçek SOC ve hava denetimi ayrıca yürütülür.
- Teknik noktalar tüm yol geometrisinde tutulur ancak gerçek olayların etap sınırları birleştirilir; mola/şarj sayısı, kullanıcı bekleme ve sabit SOC/şarj tercihleri değiştirilmez. Navigasyon dışa aktarımında `technical: true` ve `originalKind: lock/discovery` ayrı belirtilir. Geçmiş yolculuk kaydı yeni alan zorunlu kılmaz; aktif planın sabitleme bilgisi oturumluk kalır.
- Rota seçimi ve aynı zorunlu noktalarla yeniden hesaplama korunur. Kullanıcı başlangıç, varış veya zorunlu durak koordinat/sırasını değiştirirse eski adayın geçerliliği kaldırılır; seçenekler yeniden getirilip seçim yapılmalıdır. Bu sürüm değiştirilmiş bir zorunlu durak listesini eski seçime otomatik bağlamaz.
- Güzergâh korunamadığında seçili ana yol turkuaz, son geçersiz servis geometrisi kırmızı kesikli, teknik noktalar turuncu görünür. En düşük eşleşme veya yola eşleme nedeni harita özetinde ve ayrıntılarda gösterilir. Başka bir yola sessiz geçiş yapılmaz; enerji/SOC ve navigasyon aktarımı kilitli kalır. Aynı plan kullanıcı tarafından tekrar doğrulanabilir veya alternatif seçilip bütün EV hesabı yenilenebilir.
- Firebase, araç veri şeması, API kota anahtarları ve kalıcı rakım önbelleği değişmemiştir. Harici navigasyonun doğrulanan güzergâhı birebir izlemesi garanti değildir. Trumore GEZ'e doğrudan aktarım ayrı c5 kapsamıdır.

## Kabul testi

- v0.25.0c3-r2 üzerine ZIP fark dosyalarını klasör yapısıyla aktarın. Sürüm v0.25.0c4 olmalı. Tarayıcı site verilerini silmeyin.
- Ankara–Aydın: önceki manuel keşif noktanızla seçenekleri tekrar getirin. Aynı alternatif seçilsin, normal planlama yapılsın. Son planı doğrula ile teknik geçiş noktaları, nihai mesafe, hava/SOC ve aktarım durumunu kontrol edin.
- Şarj planındaki DC durakları ve varsa ziyaretlerin sayısı/süresi teknik noktalardan etkilenmemeli. Yol değişimi yine olursa ayrıntıdaki aralık numarası ve eşleşme yüzdesi ile kırmızı kesikli yolu inceleyin.
- Başarılı doğrulama sonrası navigasyon aktarımında gerçek duraklar yanında teknik geçişlerin ayrı listelendiğini kontrol edin. Harici uygulamanın sunduğu rotayı hareket etmeden karşılaştırın.
- Oturum kapatma ve nokta/sağlayıcı değişiminde eski seçim ve doğrulama kaldırılır. Mevcut rakım kayıtları korunur.

## Otomatik testler

`node --test tests/*.test.js` ve `python tools/test-road-alternatives-browser.py`, `python tools/test-smart-discovery-browser.py`. Yeni saf model testi `tests/ev-route-lock.test.js`: manuel keşif, gerçek durak/etap toplamı, yerel DC sapması, uzak snap ve farklı yol reddi, navigasyon kontrolü. Chromium senaryoları gerçek uygulama/Worker ile taklit servis ve harita olayları kullanır. Canlı HeiGIT/OSRM/MapLibre ve iPhone kabulü yapılmamıştır.
