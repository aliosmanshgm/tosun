> **v0.25.0d:** OSRM için yerel ve karma DEM, bölgesel raster yönetimi ve çevrimdışı rakım; [güncel kılavuz](EV_CEVRIMDISI_DEM_KILAVUZU.md). Aşağıdaki çevrimiçi davranış korunur.

> **v0.25.0b-r1 güncellemesi:** Rakım örnekleme, ortak yol önbelleği, 60 birimlik meteoroloji payı, dinamik paket boyutu ve nihai hassas kontrol davranışları için güncel [Akıllı Rakım ve Kota Kılavuzu](EV_AKILLI_RAKIM_KOTA_KILAVUZU.md) geçerlidir. Aşağıdaki açıklamalar önceki sürümü belgelemektedir.

# v0.25.0b4 güncelleme notu

Bu b3-r1 kılavuzuna ek olarak v0.25.0b4 kalıcı cihaz önbelleği ve ortak kota yönetimi için `EV_API_KOTA_ONBELLEK_KILAVUZU.md` dokümanına bakınız.

# TOSUN v0.25.0b3-r1 — Bağımsız rakım sağlayıcı mimarisi

## Kurulum

Bu fark paketi **v0.25.0b2** üzerine uygulanır. Önce araç JSON yedeğini ve GitHub deponuzun mevcut sürümünü saklayın. ZIP içeriğini klasör yapısını koruyarak deponun köküne aktarın, commit/push yapın; GitHub Pages dağıtımından sonra uygulamayı yeniden açın. Alt bilgide `v0.25.0b3` görülmelidir. Service Worker önbellek adı değiştirilmiştir. Firebase yapılandırması, güvenlik kuralları ve mevcut araç/istasyon kayıtlarının şeması değişmez. Test araçları uygulamanın normal açılışında çalıştırılmaz.

## Kullanım

1. Ayarlar > API ve Servis Ayarları bölümünde **OSRM** ve **Open-Meteo · Bağımsız rakım** bağlantı testlerini ayrı ayrı yapın. İkinci test iki Ankara koordinatı için sayısal değerler bekler. Meteoroloji testi ayrı kalır. Hiçbirine HeiGIT anahtarı gönderilmez.
2. Akıllı EV Seyahat Asistanı > Rota servisi ve API ayarları: yol sağlayıcısı OSRM, rakım sağlayıcısı Open-Meteo / Copernicus DEM. Varsayılan yol sağlayıcısı HeiGIT olarak korunur. OSRM seçildiğinde Open-Meteo varsayılan rakım seçeneğidir; `Yalnız yol geometrisi (rakımsız)` b2 davranışını korur. Her iki seçim oturumluk, çıkışta sıfırlanır. Adres metni araması halen HeiGIT/Pelias; anahtarsız koordinat/harita girişi kullanılabilir.
3. Standart modda EV planı için güncel hareket SOC değerini teyit edin. Başlangıç/varış/ara durakları seçip Rotayı planla / güncelle düğmesine basın. Yol → rakım → meteoroloji → enerji/SOC → şarj optimizasyonu sırasıyla çalışır. Gelişmiş modda ayrı adımlarla çalışabilirsiniz. Yalnız yol modunda SOC teyidi gerekmez.
4. Rakım profilinde kaynak, örnek sayısı, benzersiz koordinat, azami örnek aralığı ve ilk rakım HTTP istek sayısı gösterilir. Örnekler arasında enterpolasyon yapılır. Başlangıç/varış rakımı, toplam tırmanış/iniş, ortalama eğimler ve grafik mevcut modelle hesaplanır. Rakamlar arazi modeli tahminidir; kısa eğimler, köprü/viyadük/tünel gerçek yol rakımı farklı olabilir.
5. EPDK istasyonlarından zorunlu DC durağı seçin veya optimizasyon önerilerini inceleyin. Nihai duraklı rota kontrolünde aynı yol sağlayıcısı yeni güzergâhı sorgular; rakım sağlayıcısı tam eşleşen doğrulanmış noktaları bellekten kullanır, eksik noktaları sorgular; dinamik meteoroloji kontrolü yeni profile göre yapılır. Şarj planları model tahminidir; gerçek istasyon erişimi/müsaitliği ve batarya durumu teyit edilmelidir.

## Teknik tasarım

- `ev-elevation-provider-model.js`: rota sağlayıcısından bağımsız `createService`, adaptör kayıt tablosu, `lookup` ve `enrich`. İlk adaptör `open-meteo`. Native HeiGIT rakımı değiştirilmez; otomatik alternatif sağlayıcı geçişi yoktur.
- API: `GET https://api.open-meteo.com/v1/elevation?latitude=...&longitude=...` WGS84. Enlem/boylam ayrı sıralı diziler halinde gönderilir (6 ondalık). Tek pakette en fazla 100 benzersiz koordinat, paketler sırayla. Ara durak ve etap sınırları mutlaka örneklenir; her etap kendi yol mesafesine göre eşit aralıklara bölünür. Varsayılan 500 m; 2.400 örnek sınırında aralık uyarlanır. Örneğin 616 km tek etap, 1.233 örnek, en çok 13 HTTP isteği (benzersiz örnek varsayımı). Bu HTTP istek sayısı servis sağlayıcının faturalandırma/kota birimi anlamına gelmez.
- Aynı örnek koordinatı tek rota içinde tekrar sorgulanmaz; yolun sırası ve tekrar geçilen etaplar değişmez. Orijinal yol köşeleri korunur, aradaki yeni örnekler yol segmentine eklenir. Aradaki köşelerin rakımı mesafeye göre enterpole edilir. Etap indeksleri yeniden eşlenir. Mesafe/süre OSRM değerleridir; yolun rakıma göre yeniden rotalanması yapılmaz.
- Rota modeli `tosun-road-v1` korunur; `routing.elevationSource` ve geçici `elevationDetails` kaynak/örnek bilgisi içerir. Yolculuk defteri mevcut `routing` alanında yol ve rakım kaynağını saklar; ham rakım örnekleri Firebase'e gönderilmez. Mevcut kayıtlar göç ettirilmez.
- Her paket 25 saniye; kota beklemeleri dahil tüm rakım işlemi en çok 600 saniye. Tamamlanmayan paket, bozuk JSON, eksik/fazla yanıt, null, boolean, boş/metin, sonlu olmayan veya geçersiz yükseklik reddedilir. Gerçek 0 ve negatif rakım kabul edilir. Kısmi profil kullanılmaz; 2D yol kalır, EV tahmini/şarj planı kapalıdır. Yeniden deneme mevcut geçerli yol önbelleğini kullanır. Nihai doğrulamada hata önceki doğrulanmış planı tekrar etkinleştirmez. Kullanıcı veya sağlayıcı değişikliği/oturum kapatılması bekleyen isteği iptal eder; geç yanıt kullanılmaz.
- Bir oturumluk yol/rakım önbelleği korunur (mevcut rota önbelleği süresi). Sadece ziyaret/mola süresi değişirse yeni yol/rakım isteği gerekmez. Tüm verileri yeniden sorgula seçeneği taze veri ister. r1 ile aynı oturumda farklı rotalardaki tam eşleşen koordinatlar da yeniden kullanılır; kalıcı ve cihazlar arası önbellek ile ortak meteoroloji/servis kota muhasebesi b4 kapsamındadır.
- Open-Meteo ücretsiz uç noktası kişisel/ticari olmayan kullanım içindir, hizmet sürekliliği garanti edilmez. Resmi koşullar: https://open-meteo.com/en/terms ; rakım dokümanı: https://open-meteo.com/en/docs/elevation-api . Rakım verisi: Open-Meteo / Copernicus DEM GLO-90 (2021), 90 m, https://doi.org/10.5270/ESA-c5d3d65 ; CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . TOSUN örnekleme ve enterpolasyonla veriyi değiştirmiştir. Rota: OSRM / OpenStreetMap katkıcıları.

## Gerçek cihaz kabul testi

- [ ] Sürüm b3-r1; iki bağımsız bağlantı testi başarılı.
- [ ] OSRM + Open-Meteo seçip kısa Ankara rotası hesapla; rakım grafiği ve enerji/SOC oluşur. Hareket SOC teyidi gerektiğini kontrol et.
- [ ] Ankara–Aydın (ör. 39.92077, 32.85411 → 37.845, 27.839) ve Afyonkarahisar (38.756, 30.538) ziyaret durağı ile hesapla. Rota/etap mesafeleri, rakım kaynağı/örnek aralığı, tırmanış/iniş ve sonuçları incele. Gerçek örnek sayısı rotanın uzunluğu ve etaplarına göre değişir.
- [ ] Ziyaret molasını 30'dan 60 dakikaya çıkar; standart güncellemede yol/rakım tekrar sorgulanmasın, meteoroloji geçiş saatleri ve EV planı güncellensin.
- [ ] Uygun zorunlu/otomatik DC durağı ekle. Nihai dinamik yol ve hava kontrolünde OSRM yolu yeniden alınır, Open-Meteo rakımı aynı sağlayıcının geçerli önbelleği ve eksik koordinat sorgularıyla tamamlanır, plan/SOC yeniden kontrol edilir.
- [ ] Yalnız yol moduna geç: noktalar korunur, yeni yol hesaplanır, EV sonuçları ve şarj optimizasyonu kapalıdır.
- [ ] HeiGIT'e dön: eski native rakım ve EV işlevleri korunur. Oturumdan çık/gir: varsayılan HeiGIT, eski geçici plan yok.

## Otomatik test

`node --test tests/*.test.js` (45 test dosyası). Playwright/Chromium kuruluysa `python tools/test-routing-provider-browser.py`, `python tools/test-osrm-browser.py`, `python tools/test-elevation-browser.py`. Son tarayıcı testinde gerçek optimizasyon Worker kodu ve import modülleri blob üzerinden çalıştırılır (test ortamı localhost erişimini engellediği için); dış servisler sentetik yanıtlardır. Bu ortamda canlı API DNS erişimi yoktur; gerçek GitHub Pages/cihaz/CORS ve uzun rota kabul testi kullanıcı tarafından yapılmalıdır.

## r1 — HTTP 429 düzeltmesi (4 Aralık 2026)

- 500 m hedef örnek aralığı, 100 koordinat/paket ve 2.400 örnek üst sınırı değişmedi. Her yeni koordinat yerel bütçede ihtiyatlı olarak bir birim kabul edilir; bu, sunucu hesabının birebir ölçümü değildir. 61 saniyelik kayan pencere başına 500, saatte 4.000, günde 8.000 birim. Saatlik/günlük yerel sınırda yeni istek gönderilmez. Dakikalık sınıra gelince iptal edilebilir bekleme ve otomatik devam vardır. 616 km tek etap yaklaşık 1.233 nokta/13 istek: boş oturumda en az iki kota beklemesi (yaklaşık 122 saniye artı ağ süresi).
- HTTP 429 yanıtında otomatik tekrar yok. Sunucunun erişilebilir Retry-After başlığı ve hata nedeni dikkate alınır; bilinmeyen durumda en az 65 saniye, saatlik/günlük gerekçede ihtiyatlı olarak en az 1 saat/24 saat. İstemciye bildirilen süre gerçek sunucu kotasının açılacağını garanti etmez. Kısa süre içinde tekrar basılması yeni rakım isteği göndermez. Diğer sekmeler/cihazlar, meteoroloji sorguları ve aynı IP kullanıcıları nedeniyle 429 yine oluşabilir. Sayaçlar sadece bu sayfadadır; yeniden yüklemek sunucu kotasını sıfırlamaz.
- Başarıyla doğrulanmış her paket RAM'de saklanır. Tamamlanmamış bir profil enerji motoruna aktarılmaz; normal planlama aynı yol ve doğrulanmış noktaları kullanır, eksikleri alır. Nihai yol yeniden sorgulanır, aynı koordinatın aynı DEM kaynağı yeniden kullanılabilir. Tüm verileri yeniden sorgula açıkça önbelleği atlar; kota korumasını atlamaz. Koordinat önbelleği en fazla 12.000 benzersiz nokta/sağlayıcıdır; oturum kapatılır veya sayfa yenilenirse temizlenir. Firebase ya da cihaz diski kullanılmaz.
- Standart planlayıcıda nokta ilerlemesi, bellekten gelen nokta, HTTP sayısı ve kota beklemesi görünür. Rota ve rakım tamamlanmadan SOC/şarj hesabı başlatılmaz.
- Kabul: Yeni sürümü yükleyip sunucu kota beklemesi geçtikten sonra OSRM + Open-Meteo seçin; uzun rotada normal planlama düğmesini bir kez kullanın. Kota koruması göstergesini izleyin. Hata varsa sebebi ve bekleme bilgisini kaydedin; süre dolmadan tekrar basmayın. Sayfayı kapatmadan normal planlama ile eksik noktaları tamamlayın.
- Otomatik testler sentetiktir: 616 km kota gruplama, 429/Retry-After, 300 nokta saklama ve eksiklerin tamamlanması, erken yeniden deneme engeli, saatlik sınır, iptal, oturum temizleme, üç Chromium akışı. Canlı servis/gerçek cihaz kabulü henüz yapılmadı.
