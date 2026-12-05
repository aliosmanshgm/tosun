# TOSUN v0.25.0c — Bütünleşik Akıllı Yolculuk Asistanı

## 1. Kurulum ve kapsam

Bu sürüm c1–c5-r1 serisinin konsolidasyonudur. Mevcut **v0.25.0c5-r1** için fark paketi kullanılmalıdır. Ayrıca tüm c serisinin dosyalarını son sürümleriyle içeren toplu fark paketi **v0.25.0b-r2** üzerine veya güncel c serisi üzerine uygulanabilir. ZIP'lerin ikisi birden gerekli değildir. Bunlar bağımsız tam depo değildir. Önce uygulama içinden JSON yedeği alın, dosyaları mevcut GitHub deposunda yollarını koruyarak değiştirin, commit/push edin ve dağıtım tamamlanınca alt bilgide v0.25.0c'yi kontrol edin. Eski PWA görünürse uygulamayı kapatıp yeniden açın. Firebase yapılandırması, güvenlik kuralları, kullanıcı verileri ve kalıcı önbellekler değiştirilmez.

Yeni `ev-journey-flow-model.js`, `ev-journey-flow-ui.js` ve `ev-journey-flow.css` mevcut hesaplama ve aktarım denetleyicilerine bağlanan sunum/iş akışı katmanıdır. Service worker listesine eklenmiştir. Önceki üç aşamalı salt gösterge yerine beş aşamalı etkin akış kullanılır. Standart modda üstte yer alır; Gelişmiş modun özgün kontrolleri korunur.

## 2. Tek akışta yolculuk

| Aşama | İşlem | Beklenen davranış |
|---|---|---|
| 1. Duraklar | Başlangıç, varış, varsa ziyaret, mola ve zorunlu DC'yi girin veya haritadan tasarlayın. | Taslak uygulanmadan aktif plan değiştirilmez. |
| 2. Yol seçimi (isteğe bağlı) | HeiGIT/OSRM alternatiflerini getirin; gerekirse manuel keşif, ardından EV karşılaştırması. | Yol adayları rakım/hava isteği yapmaz; EV karşılaştırması açıkça başlatılır. Aday kartındaki Bu yolu seç işlemi normal planlamaya bağlanır. |
| 3. EV planı | Hareket SOC'yi teyit edin, varış SOC hedefi ve stratejiyi kontrol edin, planlayın. | Mevcut gerçek enerji/şarj motorları; aynı seçili yol mümkünse önbellekten kullanılır. |
| 4. Son kontrol | Ön planı inceleyin, gerekiyorsa şarj/mola taslağını güncelleyin; nihai doğrulamayı başlatın. | Seçili alternatifin sabitlemeleri, gerçek DC sapması, hassas rakım ve dinamik meteoroloji kontrolleri uygulanır. |
| 5. GEZ / aktarım | Uygun plan için aktarım panelini açın; GEZ koordinatlarını tek tek kopyalayın. | Gerçek duraklar varsayılan; keşif/teknik noktalar isteğe bağlı, yedek DC ayrı. |

Aşama düğmeleri ilgili mevcut bölüme kaydırır. Ana eylem canlı durumdan türetilir; kendiliğinden dış servis isteği göndermez. Açık işlem sırasında bekleme durumu gösterilir ve yeni eylem bloke edilir. Kullanıcının mevcut iptal düğmeleri korunur. Başarısız hesaplama aşamasından devam etme yalnız önceki denetleyici izin veriyorsa sunulur. Yolculuk akışına form veya sonuç bölümünden geri dönülebilir.

## 3. Tek plan, açık durumlar

- Alternatif keşif önizlemesi aktif yolculuğun yerine geçmez. Önizleme açıkken standart son kontrol, hızlı Google Maps bağlantısı, kayıt ve ortak navigasyon/GEZ aktarımı kapalıdır. Üst panelde mevcut planın enerji/SOC özeti gizlenir. Mevcut plan saklanır. Mevcut plana dön düğmesi yalnız harita görünümünü değiştirir; yol/DEM/hava sorgusu yapmaz. Yeni aday seçilirse önceki EV planı geçersiz olur.
- SOC kutusunun işaretli olması tek başına yeterli değildir: teyit edilen sayısal değer mevcut hareket SOC ile aynı ve 0–100 aralığında olmalıdır. Standart EV karşılaştırması ve normal hesap aynı teyidi kullanır. Gelişmiş modun bağımsız teknik hesap seçenekleri korunur.
- Nihai başarısızlıkta neden üst panelde görünür; Teknik hata ayrıntısını aç ile özgün yol/hava raporuna geçilir. Yeniden deneme, seçili planın mevcut denetim koşullarına bağlıdır. Tarife değişiminde yeniden hesaplama istenir.
- OSRM yalnız yol modunda EV hesap veya aktarım uygunluğu iddia edilmez. Rakım ayarına geçiş sunulur.
- Doğrudan şarjsız ve hassasiyet nedeniyle ek kontrol gerektirmeyen mevcut planın aktarım uygunluğu değiştirilmemiştir. Akışta bu durum şarjsız model tahmini olarak açıkça etiketlenir; dinamik yol/hava doğrulaması yapılmış sayılmaz. Seçili alternatif veya ön rakım profili için c4'teki nihai kontrol şartı korunur.
- Hesaplama, kayıt, tarife, EPDK filtreleri, rota sadakati, API bütçesi ve GEZ kayıt şemaları bu sürümde yeniden yazılmadı. Otomatik aday seçme, otomatik GEZ gönderimi ve hareket halinde arayüz kullanımı yoktur.

## 4. GEZ ve veri güvenliği

Gerçek iPhone kabulünde paylaşım menüsü Trumore'u açtı fakat GEZ hedefini iletmedi; koordinat kopyala/yapıştır yöntemi çalıştı. c5-r1'deki manuel teyit ve hesap/yolculuk bazlı yerel saklama aynen korunur. Şarj istasyonu erişimi, anlık doluluk, güvenlik, gerçek SOC ve harici navigasyonun güzergâhı ayrıca denetlenmelidir. EPDK verileri canlı doluluk verisi değildir. Teknik nokta aktarımı ayrı tercihtir. GEZ çoklu hedef tutma ve doğrudan araç teslimi doğrulanmış değildir. Yalnız park halinde hedef aktarımı yapılmalıdır.

## 5. Kabul senaryoları

1. Standart modu açın. Beş aşamalı akışın görünür, Gelişmiş modda gizli olduğunu teyit edin. Gelişmiş ayarların mevcut değerleri korunmalıdır.
2. Ankara–Aydın rotasını ve önceki manuel keşif noktasını (38.463005, 30.259748) kullanın. Alternatif üretin; hareket SOC'yi teyit edin; EV karşılaştırması ve aday seçimini yapın. Eski yolculuk ölçütleri yeni adayın sonucu gibi görünmemelidir.
3. Seçilen rotayı planlayın. Güzergâh sabitleme ve OSRM etap kontrollerinin sonucunu inceleyin. Başarısızlıkta aktarımın kapalı, gerçek hata açıklamasının görünür olduğunu doğrulayın.
4. Uygun planla aktarım panelini açın. Varsayılan gerçek duraklar, manuel GEZ hedefleri ve yedek DC listesi korunmalıdır. Koordinatı kopyalamak teyit oluşturmaz; ekleme/araçta görüldü/varış teyitlerini ayrıca verin.
5. Uygun plan açıkken yeni bir manuel keşif noktası seçin. Aktif planın saklandığını, aktarımın kapandığını, Mevcut plana dön ile tekrar açıldığını kontrol edin. Sadece görünüm değişikliği yeni yol/DEM/hava isteği üretmemelidir.
6. iPhone'da kısa ve uzun yolculuk, dar ekran, hesap değiştirme ve aynı planı yeniden açma akışlarını test edin. Gerçek rota, hava, Firebase, MapLibre ve GEZ kabulü kullanıcı cihazında yapılmalıdır.

## 6. Otomatik testler

`node --test tests/*.test.js` ile 58 test dosyası. `tools/test-*-browser.py` içindeki 11 Chromium test paketi: sağlayıcılar, OSRM, rakım, kota, kalıcı DEM verimliliği, durak sihirbazı, alternatifler, EV karşılaştırması, akıllı keşif ve harita özeti. Genişletilen alternatif rota/EV testlerinde yeni akışın hesaplama, karşılaştırma, son doğrulama ve GEZ düğmeleriyle gerçek motorları çalıştırdığı; önizleme kilidi, geri dönüş, kesin SOC teyidi ve 320/390/1280 px panel genişliği denetlendi. Gerçek optimizasyon Worker'ı kullanılır; API yanıtları, harita olayları ve telefon/pano/depolama taşıyıcıları simüle edilir. Canlı servis/gerçek iPhone testi yapılmış sayılmaz.
