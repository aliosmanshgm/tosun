# TOSUN v0.23.0 – Bütünleşik Akıllı EV Seyahat Asistanı

## Kurulum

Bu paket v0.22.6 üzerine fark paketidir. Önce araç JSON yedeğini ve ayrı EPVYS yedeğini indirin; GitHub deponuzun önceki çalışan commit'ini not edin. ZIP içindeki dosyaları aynı yollarla mevcut depoya aktarın. GitHub Pages dağıtımı tamamlanınca uygulamayı yenileyin (masaüstü Ctrl+F5, iPhone'da uygulamayı kapatıp yeniden açın). Alt bilgi v0.23.0 olmalı. Önbelleği temizlerken site verilerini veya yerel araç yedeklerini silmeyin. Firebase yapılandırması, güvenlik kuralları, EPDK otomasyonu, API anahtarları, kişisel araç verileri ve eski tarife/yolculuk kayıtları değiştirilmez. Eski dosyaları topluca silmeyin. Paket yeni konfigürasyon veya gizli anahtar içermez.

## 1. Tek çalışma alanı

Batarya & Şarj → Akıllı EV Seyahat Asistanı (önceki Akıllı EV Rota Planlayıcı) menüsünü açın. Üstte kayıtlı şablonlar, 6 adımlı hazırlık, seçili plan özeti, bütçe ve navigasyon bulunur. Ayrıntı düğmeleri aynı sayfadaki özgün modüllere gider. Adımın işlem düğmesi özgün modülün aynı eylemini çağırır; ayrı hesaplama motoru veya yeni servis sorgusu yoktur. Güzergâh → meteoroloji → enerji/SOC → şarj optimizasyonu → yol ve dinamik meteoroloji kontrolü → yolculuk defterine kayıt. Seçili stratejiyi üstteki açılır listeden değiştirebilirsiniz. Uygun şarjlı planın yol kontrolü başarılı değilse şarjlı Google Maps bağlantısı görünmez. Google Maps kendi geometrisini hesaplar; tüm durakları açınca kontrol edin. Tek URL limitine takılırsa özgün navigasyon ayrıntılarındaki sıralı bölüm bağlantılarını kullanın.

Her adım kullanıcı tarafından başlatılır; tüm aşamaları otomatik tetikleyen bir zincir yoktur. Bu, hareket SOC ve saatini, kişisel referansları, fiyat ve rota tercihlerini yeniden gözden geçirmeyi ve kota kontrolünü sağlar. Şarj gerekmeyen rota model tahminidir, yol kontrollü şarj planı ile karıştırılmaz. Doğrulanmamış ön plan mevcut onay mekanizmasıyla yalnız tahmin olarak kaydedilebilir; başarısız kontrol edilen plan kaydedilemez. Dinamik hesap aynı seçili istasyon sırasını kullanır.

## 2. Kayıtlı yolculuk şablonları

1. Başlangıç/varış ve varsa en fazla 10 ara durağı seçin. Hesaplamayı tamamlamak zorunlu değildir; noktaların seçilmiş olması gerekir.
2. Üstte şablon adını girin ve Mevcut rotayı yeni şablon olarak kaydet seçeneğini kullanın. En fazla 50 kayıt tutulur.
3. Daha sonra şablonu seçip yükleyin. Yükleme mevcut çalışma rotasını değiştirir, kayıtlı yolculuk defterini değiştirmez. Zorunlu EPDK istasyonları güncel kabul edilmiş kayıt kimliğinden yeniden bulunur; kayıt yoksa/uygun değilse yükleme başlamadan reddedilir. EPDK yüklemesi tamamlandıktan sonra tekrar deneyin.
4. Şablon yüklendikten sonra hareket zamanı ve kayıtlı SOC/kapasiteyi kontrol edin. Hava ve rota yeniden alınır. Gerekiyorsa kişisel tüketim ve DC şarj önerilerini yeniden uygulayın. Üyelik, sağlayıcı filtresi, fiyat varsayımları ve manuel giderler yeniden seçilir. Şablon eski rotayı veya tarife değerlerini tekrar kullanmaz.
5. Seçili şablonu güncelle ile mevcut noktaları/tercihleri aynı kayıt kimliğine kaydedebilir, Şablonu sil ile yalnız şablonu kaldırabilirsiniz. Silme/güncelleme onay gerektirir.

Şablonda saklananlar: ad, nokta sırası, koordinatlar, ziyaret süresi, zorunlu istasyon kimliği, koridor, rezerv SOC, varış hedefi, şarj üst SOC, asgari CCS gücü, toplam sapma sınırı, senaryo, hızlı/derin arama, zaman değeri. Şablonda saklanmayanlar: hareket SOC ve saat, hesaplanan rota veya meteoroloji, fiyat ve üyelik, geçici izinler, kişisel model teyidi, API anahtarları, bütçe. Hesaplama dışında kalan ayarlar mevcut ekran değerlerinden yeniden kontrol edilir. Şablonlar kişisel veri yedeğinin `travelTemplates.records` alanında ve mevcut araç veri eşitleme mekanizmasında saklanır. Firebase erişimi açılmadan canlı eşitleme garantisi yoktur. EPDK verisi ayrı veri kaynağıdır. Eski JSON yedekleri şablon olmadan da çalışır.

## 3. Seyahat bütçesi

Yol üzerindeki DC bedeli seçili planın güncel tarife hesabından gelir. Otoyol/köprü/feribot, otopark ve diğer giderler için TL olarak manuel toplam girin. Uygulanmıyorsa açıkça 0 girin. Boş değer bilinmeyendir. Kısmi toplam, bilinen DC bedelini (gerekirse yalnız fiyatlandırılabilen duraklar) ve girilen ek giderleri toplar. Tam toplam ancak DC bedelinin tamamı ve tüm ek giderler biliniyorsa gösterilir. Tarifeler zaman içinde güncellenirse planın maliyeti yeniden hesaplanır; ekonomik istasyon sırasını tekrar optimize etmek gerekir. Ek giderler optimizasyon hedefini değiştirmez. Başlangıç bataryasındaki enerji maliyeti, otomatik canlı geçiş fiyatı, park/işgaliye tahmini ve araç sahiplik maliyetleri dahil değildir; kullanıcı diğer gider olarak açıkça girebilir. Çifte sayımdan kaçının. Rota veya planı değiştirince ek giderleri yeniden gözden geçirin. Şablon yükleme, oturum sonu veya Ek giderleri temizle ile manuel giderler boşalır.

Seçili planı yolculuk defterine kaydederken bütçe anlık görüntüsü de planın `travelBudget` alanına eklenir. Gelecekteki tarifeler veya bütçe değişiklikleri eski planı değiştirmez. Gerçekleşen yolculuk karşılaştırmasının DC maliyeti hâlâ gerçek şarj defteri tutarıdır; ek giderlerin otomatik gerçekleşen karşılaştırması bu sürümde yoktur.

## 4. Teknik sınırlar

HeiGIT, Open-Meteo ve resmî EPDK/Firebase altyapısı değişmedi. Alternatif güzergâh sağlayıcısı v0.22.3c beklemede; çoklu şarj stratejileri tek yol geometrisi üzerindedir. Canlı trafik, anlık soket doluluğu, şarj kuyruğu, batarya sıcaklığı/ön koşullandırma, gerçek zamanlı navigasyon ve otomatik otoyol tarifeleri yoktur. Planlama sonuçları model tahminidir. Yola çıkmadan önce gerçek SOC, hava ve erişim koşullarını, işletmeci tarifesini ve istasyon müsaitliğini doğrulayın; araç hareket halindeyken uygulamayı kullanmayın. Canlı servisler ve iPhone kabul testi kullanıcı ortamında yapılmalıdır.

Ayrıntılı saha kabul testi: [TOSUN_KABUL_TESTI_v0230.md](TOSUN_KABUL_TESTI_v0230.md).
