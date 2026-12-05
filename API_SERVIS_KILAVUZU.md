> **v0.25.0d:** OSRM için yerel ve karma DEM, bölgesel raster yönetimi ve çevrimdışı rakım; [güncel kılavuz](EV_CEVRIMDISI_DEM_KILAVUZU.md). Aşağıdaki çevrimiçi davranış korunur.

> **c3:** Yol keşfi hâlâ yalnız yol API kullanır. Açık EV karşılaştırması, OSRM adaylarına ekonomik/dengeli DEM ve istenirse her adayın hareket saati hava tahminini ortak kota ile uygular; eksik veriyle sıralama yapılmaz. Bkz. `EV_AKILLI_ROTA_KARSILASTIRMA_KILAVUZU.md`.

> **c2:** Alternatif yol keşfinde yalnız yol servisleri kullanılır, Open-Meteo çağrısı yapılmaz. OSRM alternatifleri ve kısa iki noktalı HeiGIT alternatif isteği mevcut kota katmanından geçer. Bkz. `EV_ALTERNATIF_ROTA_KILAVUZU.md`.

> **v0.25.0b-r2:** Yeni verimlilik merkezi, hesap bazlı ölçümler, yerel nokta haritası ve performans iyileştirmesi için [Rakım Verimlilik Kılavuzu](EV_RAKIM_VERIMLILIK_KILAVUZU.md). Mevcut rakım ve kota anahtarları korunur.

> **v0.25.0b-r1 güncellemesi:** Rakım örnekleme, ortak yol önbelleği, 60 birimlik meteoroloji payı, dinamik paket boyutu ve nihai hassas kontrol davranışları için güncel [Akıllı Rakım ve Kota Kılavuzu](EV_AKILLI_RAKIM_KOTA_KILAVUZU.md) geçerlidir. Aşağıdaki açıklamalar önceki sürümü belgelemektedir.

> **v0.25.0b:** Seyahat planlayıcı > Rota servisi ve API ayarları > Çoklu rota sağlayıcı yönetimi, b4 yerel kota sayaçlarını kullanarak alternatif önerir ve açık kullanıcı isteğiyle iki servisi karşılaştırır. Sağlayıcı değişikliği eski planı geçersiz kılar. [Ayrıntılı kullanım](EV_COKLU_ROTA_SAGLAYICI_KILAVUZU.md).

# v0.25.0b4 güncelleme notu

Open-Meteo rakım ve hava ortak yerel kota bütçesine bağlandı. API ayarlarında kalıcı rakım önbelleği seçeneği ve yerel kullanım göstergeleri bulunur. Güncel ayrıntılar: `EV_API_KOTA_ONBELLEK_KILAVUZU.md`. Aşağıdaki b3-r1 bölümü önceki sürümün davranışını anlatır.

> **v0.25.0b3 güncellemesi:** OSRM ile bağımsız Open-Meteo rakımı ve EV planlama artık kullanılabilir. Bu dokümanın eski sürüm açıklamaları tarihsel kapsamı yansıtır. Güncel kurulum, kısıtlar ve kabul testi için [Bağımsız rakım kılavuzu](EV_BAGIMSIZ_RAKIM_KILAVUZU.md).

> v0.22.0c güncellemesi: EPDK doğrudan tarayıcı testi kapalıdır; OCM ve cihaz önbelleği kullanılır. Bu kılavuzdaki önceki davranışların yerini `ISTASYON_VERI_KILAVUZU.md` içindeki yeni açıklamalar alır.

# TOSUN v0.22.0c — Merkezi API ve Servis Yönetimi

## Kurulum
Önce JSON araç yedeği alın. Güncelleme ZIP içindeki dosyaları mevcut GitHub Pages deposunun köküne aynı adlarla yerleştirin (tests/ klasörü korunur). Firebase yapılandırmasını değiştirmeyin. Yayınlandıktan sonra sayfayı yenileyin ve alt bilgide v0.22.0c yazdığını doğrulayın.

## Anahtar kullanımı
- Ayarlar > API ve Servis Ayarları: mevcut HeiGIT/ORS anahtarını girin. Yeni anahtar almak gerekmez.
- “API anahtarımı bu cihazda hatırla” seçili ise API Ayarlarını Kaydet ile bu tarayıcının LocalStorage alanına yazılır. Aynı site adresi ve tarayıcıda sonraki açılışta, başarılı uygulama girişinden sonra otomatik yüklenir. Ayrı cihaz veya farklı tarayıcı profili için bir kez ayrıca ayarlanır.
- Seçilmezse anahtar yalnızca açık oturum belleğinde kalır; varsa önceki kayıtlı anahtar kaldırılır. Sayfa yenileme veya çıkış sonrası tekrar girilir.
- Göster/Gizle düğmesi yalnızca giriş alanının görünürlüğünü değiştirir. Anahtarı değiştirmek için yeni değeri girip Kaydet'e basın. Anahtarı Sil, cihazdaki kaydı ve açık oturumdaki değeri siler.
- Rota ekranı kayıtlı anahtarı doğrudan merkezi modülden alır; ikinci bir giriş gerekmez.
- Çıkışta açık bellekteki anahtar temizlenir. Hatırlama etkinse kayıt cihazda kalır. Paylaşılan cihazda çıkmadan önce Sil'e basın. LocalStorage şifreli kasa değildir; aynı origin'de çalışan JS (harita CDN betiği dahil) ve cihaz/tarayıcıya erişen kişiler anahtara erişebilir. Güvenilmeyen cihazda hatırlamayın. Tarayıcı site verileri temizlenirse kayıt kaybolur.
- Anahtar Firebase, araç JSON yedeği, dışa aktarma veya GitHub kaynak dosyalarına eklenmez. Anahtar yalnızca HeiGIT'e Authorization başlığında iletilir. API test tarihleri ayrı cihaz alanında tutulur. Anahtar değiştirilince/silinince ORS test tarihleri temizlenir. 

## Bağlantı testleri
- HeiGIT adres arama: Ankara için tek sorgu. Rota: Ankara içinde kısa örnek rota. Her ikisi de kayıtlı anahtarı kullanır. Gerçek kota harcanabilir.
- Open-Meteo: sabit Ankara koordinatları için sıcaklık yanıtı. API anahtarı gerekmez.
- EPDK: resmî servisten JSON/XML biçiminde yanıt kontrolü. Bu, istasyon veri şemasının veya canlı doluluğun doğrulandığı anlamına gelmez. İstasyon aktarımı rota ekranından ayrıca yapılır.
- Open Charge Map bu sürümde yalnızca gelecek entegrasyon olarak listelenir.
- Son başarılı yanıt tarihi, o anda servisin çalıştığının garantisi değildir. Başarısız test önceki başarılı tarihi silmez. 401/403 erişim/anahtar, 429 kota, ağ/CORS ve zaman aşımı mesajları ayrıdır.

## Test ve sınırlar
`node tests/api-services.test.js` ve mevcut test dosyaları. Bağlantı testlerinin yanıtları otomatik testte taklit edilir; gerçek kişisel anahtar, canlı EPDK yanıtı ve iPhone üzerinde test gereklidir. Firebase yapılandırması ve araç veri şeması değiştirilmedi.

### v0.25.0b3-r1 rakım kota koruması
Rakım bağlantı testi aynı sayfa içindeki rota rakımı bütçesini kullanır. HTTP 429 sonrası ayrıntılı hata nedeni/bekleme süresi gösterilir. Uzun rota hesaplanırken gereksiz bağlantı testi yapmayın. Kota koruması sayfa düzeyindedir ve sunucu toplamını, diğer cihazları veya meteoroloji kullanımını bilmez.

### v0.25.0c3-r1 alternatif güzergâh keşfi
Doğal adaylar yetersizse en çok 4 ek yol denemesi yapılabilir; akıllı keşifte en az 60 km etap, elle keşifte tek teknik nokta. Mevcut HeiGIT/OSRM kota ve 429 koruması kullanılır. Open-Meteo sorgusu yapılmaz. Ayrıntılar: [Keşif kılavuzu](EV_AKILLI_GUZERGAH_KESFI_KILAVUZU.md).
