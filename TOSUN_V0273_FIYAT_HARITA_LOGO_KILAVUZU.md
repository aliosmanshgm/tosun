# TOSUN v0.27.3 – Güncel şarj fiyatı görünümü, kampanya hesaplama ve logo kataloğu

## 1. Geçiş

- v0.27.2 tam kaynak paketi temel alındı. GitHub Pages dağıtımında mevcut kişisel Firebase yapılandırmanızı koruyun. Önce JSON yedeği alın. Tarayıcı verisini silmeyin; mevcut cihaz logoları korunur. Ekranın altındaki sürüm v0.27.3 olmalıdır.
- Firebase veri şeması (25), güvenlik kuralları, gerçekleşen şarj maliyetleri, tarife/kampanya geçmişi, rota ve navigasyon aktarım motorları değiştirilmedi. Yeni fiyat gösterimleri salt okunurdur. TomTom dışa aktarım kısıtı sürmektedir.

## 2. Kampanya fiyatı canlı hesaplama

Şarj Tarifeleri > Kampanyalar ve kişisel indirim hakları bölümünde EPDK markası ve AC/DC türü seçin. İndirim yöntemi değiştiğinde alan adı ve beklenen birim değişir:

| Yöntem | Girilecek değer örneği | 14,98 TL/kWh genel fiyat için taslak sonuç |
|---|---:|---:|
| Yüzdesel indirim | 20 | 11,984 TL/kWh |
| Sabit tutarlı indirim | 2 | 12,98 TL/kWh |
| Kampanyalı sabit fiyat | 9,99 | 9,99 TL/kWh |

Değer alanını doldurduğunuzda mevcut kayıtlı genel fiyat, kWh başına indirim ve hesaplanan kampanya fiyatı güncellenir. Fiyat kontrolü bugünün Türkiye tarih ve saatine göre yapılır. İstasyona veya sokete göre tarife varsa ilgili kimlikleri, güce göre fiyat varsa nominal soket kW değerini girin. Soket tanımlandığında güç EPDK soket bilgisinden alınır. Genel fiyat bilinmiyor veya koşullar çakışıyorsa fiyat tahmini yapılmaz. Taslak hesap uygunluk, tarih ve diğer kampanya koşullarını otomatik teyit etmez. Kampanya kapsamı ve doğruluğu kaydetmeden önce kontrol edilmelidir. Herhangi bir ücret, kampanya ya da kişisel hak pakette otomatik oluşturulmaz.

## 3. İstasyon listesi ve iki harita

- Türkiye Şarj İstasyonları: liste kartlarında ve harita penceresinde kayıtlı AC/DC fiyatları TL/kWh olarak gösterilir. Ayrıntıda EPDK soket numarası, nominal güç, genel fiyat ve uygulanabilir kişisel/kampanyalı fiyat görülür. Fiyat farklıysa aralık gösterilir; örneğin `DC 11,984–14,98`. Bir bölümünün fiyatı bilinmiyorsa `+?` gösterilir. Fiyatı bilinmeyen soket ücretsiz sayılmaz. `↓` en az bir sokette geçerli daha düşük kişisel/kampanyalı fiyat; `*` en az bir fiyatın son teyidi 30 günden eski; `?` kayıtlı/uygun fiyat yok. Her fiyat EPDK soketinin nominal gücü, türü, kimliği ve mevcut onaylı tarifeler üzerinden hesaplanır.
- Fiyat filtresi: Tümü / Uygulanabilir indirimli / Kayıtlı fiyatı olan. Önceki marka, AC/DC, soket ve güç filtreleri korunmuştur. Seçilen AC/DC ve güç filtresiyle eşleşen soketler liste ve harita etiketine dahil edilir; detayda tüm soketler görülür.
- Akıllı EV Seyahat Asistanı: EPDK ulusal istasyonlar, koridor adayları ve önerilen durakların listeleri/harita pencerelerinde aynı kayıtlı güncel fiyat bilgisi bulunur. Harita fiyatları bugünkü anlık kayıtlı tahmini gösterir; yolculuk maliyet motoru kendi planlanan varış tarih ve saatiyle hesabı yapmaya devam eder. Bunlar sağlayıcının canlı uygulama fiyatı veya soket doluluk bilgisi değildir.
- Haritada fiyat etiketleri isteğe bağlıdır ve varsayılan olarak açık gelir. Kümeleme düşük yakınlaştırmada devam eder. Marka simgeleri yakınlaştırma 11+, istasyon fiyat etiketleri 14+ (önerilen EV duraklarında 12+) görünür; yakın noktaların çakışması halinde harita bazı etiketleri gizler. Etikete/istasyona dokunarak detay açın. Fiyat etiketleri yerel canvas görselleridir; üçüncü taraf yazı tipi ya da fiyat isteği oluşturmaz. Açık ekranlar yaklaşık dakikada bir ve veri değişikliklerinde yenilenir. Çok farklı fiyat etiketi bulunan haritalarda 700 farklı etiketlik güvenlik sınırı vardır; liste ve detay çalışmaya devam eder.

## 4. TümŞarjlar logo kataloğu ve toplu yükleme

Kaynak: https://tumsarjlar.com/index.php. Sitenin ilk sütunundaki 21 ayrı logo dosyası bağlantısı gözlemlendi ve marka eşleşmesi için başlangıç kaynakları eklendi. Bu bağlantıların gerçek PNG içeriği geliştirme ortamında indirilemedi; pakette bu logoların görselleri yer almıyor. Kullanımdan önce görüntüyü ve kaynak/marka kullanım izinlerini kontrol edin.

1. Şarj Tarifeleri > Sağlayıcı logoları ve harita simgeleri bölümünde marka seçin. Varsa TümŞarjlar bağlantısı gösterilir. “Kaynaktan logo al” açık kullanıcı onayıyla görseli indirmeyi dener; CORS/erişim engelinde “Logo görselini aç / indir” bağlantısından dosyayı kendiniz indirip yükleyin. İstek yalnız logo dosyasına yapılır, araç/konum verisi gönderilmez. Uygulama harita çizilirken dış logo isteği yapmaz.
2. “Toplu logo kaynağı eşleştirmesi” altında “Hazır kaynak eşleşmelerini göster” düğmesi güncel EPDK listesiyle eşleşen bilinen kaynakları listeler. İlave markalar için sayfayı HTML olarak kaydedip “HTML bağlantılarını incele” ile yükleyin. Sadece ilk hücredeki izin verilen https://tumsarjlar.com/image/logo/ uzantılı görsel bağlantıları okunur. İçe alınan HTML çalıştırılmaz. Güvenli bağlantı bulunmuyorsa (ör. tarayıcı dosya yollarını değiştirdiyse) yerel görselleri yükleyin. Eşleştirme önerisi kesin kimlik kabul edilmez; seçimi kontrol edin.
3. Birden çok indirilmiş PNG/JPG/WebP dosyasını “İndirilmiş logo görselleri (çoklu seçim)” alanından seçin. Bilinen dosya adlarında EPDK marka önerisi gelir; diğer dosyaları elle bağlayın veya atlayın. Aynı markaya iki dosya seçilemez. Mevcut yerel logolar toplu işlemde korunur; değiştirmek için tekli yükleme kullanın. “Seçilen logoları topluca kaydet” düğmesi onay sonrası yeni görselleri birlikte kaydeder. Geçersiz görsel veya depolama sınırı nedeniyle hata oluşursa yeni toplu kayıt uygulanmaz.
4. Logolar 96×96 piksel PNG biçimine uyarlanır. Dosya başına 2 MB giriş sınırı, toplu seçimde 200 dosya sınırı, yerel logo deposunda önceki 750 KB toplam sınır korunur. Logolar cihazda tutulur; Firebase veya araç JSON yedeğine eklenmez. Logo yoksa marka kısaltması görünür; bu resmî logo değildir. Önceden yüklenen logolar silinmez.

Bu katalog, tarife veya kampanya fiyatı kaynağı olarak otomatik kullanılmaz. Sitedeki fiyatların tarih ve doğruluğu ayrı teyit gerektirir.

## 5. Excel önizlemesi

Önce dosya seçip “İçe aktarma önizlemesi” yapabilirsiniz. Eksik teyit artık her yeni satır için ayrı hata üretmez. Yeni satırlar ve gerçek doğrulama hataları gösterilir. Teyit kutusu ancak onayla/kaydet aşamasında zorunludur. Ücretsiz fiyat için ayrı teyit korunur. Kaydetme sırasında gerçek onaylarla tüm satırlar yeniden doğrulanır; EPDK ve tarife değişikliklerinde işlem durdurulur. Üç çalışma sayfası ve geçmiş veriler korunur.

## 6. Kabul kontrolü ve sınırlar

- 108 otomatik test (105 önceki + 3 yeni) ve yerel Chromium kabul senaryoları: kampanya alanı/yüzde/tutar/sabit fiyat, nominal güç ve soket koşulu, süre dolunca genel fiyat, bilinmeyen fiyat, logo URL güvenliği, gerçek XLSX dosyasının önizleme-onay-kaydet akışı, mükerrer kontrolü, yerel logo ve toplu yükleme, istasyon filtresi, iki haritanın fiyat katmanları ve bilgi pencereleri, fiyat etiketini kapatma, 390/768/1440 genişlikleri.
- Canlı EPDK/Firebase hesabı, gerçek MapLibre WebGL/OSM katmanı, dış logo sunucusunun erişim/CORS koşulları ve kişisel tarife verileriyle gerçek saha testi yapılmadı. Harita davranışı sentetik EPDK verisiyle simüle edilmiştir. Kullanıcı kabulünde önce kendi tarifelerinizle bir istasyonun detayını ve iki haritayı açın; sonra logo kaynağını ve toplu yüklemeyi deneyin.
- Kampanya banka puanı/geri ödeme, haftanın günleri, Autocharge ve roaming gibi henüz ayrı modellenmemiş karmaşık koşullar, otomatik Instagram araştırma/tespit merkezi bu sürümün kapsamı değildir. Mevcut modelin temsil edemediği kampanyaları tüm istasyonlara genellemeyin.
