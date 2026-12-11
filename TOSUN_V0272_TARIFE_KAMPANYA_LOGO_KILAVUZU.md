# TOSUN v0.27.2 — Akıllı tarifeler, kampanyalar ve sağlayıcı logoları

Bu sürüm v0.27.1 üzerinde eklemeli geliştirmedir. Firebase şema sürümü 25, güvenlik kuralları, önceki şarj kayıtları, gerçekleşen maliyetler ve navigasyon geometrisi/aktarım kısıtları değiştirilmemiştir. Yeni alanlar `tariffs.campaigns` ve `tariffs.entitlements` altında saklanır. Herhangi bir gerçek tarife veya üyelik otomatik tanımlanmaz; kullanıcı teyidi gerekir. Yeni sürümden önce JSON yedeği alın. GitHub'a tam paketi yüklerken kişisel Firebase yapılandırmasını koruyun.

## 1. Genel fiyat ve kampanya birbirinden ayrıdır

- **Genel tarifeler:** EPDK markası, AC/DC, nominal soket gücü (alt dahil, üst hariç), istasyon/soket, saat, yürürlük tarihi, fiyat ve kaynak. Normal fiyatın sürüm geçmişi v0.27.1 ile aynı şekilde korunur.
- **Kampanyalar:** Bağımsız, başlangıç ve bitiş tarihli; yüzde (`percent`), TL/kWh indirim (`amount`) veya sabit kampanya fiyatı (`fixed`). Güç, istasyon, soket, saat, araç marka/model ve kişisel hak koşulları isteğe bağlı. Kampanya normal fiyatı iptal etmez.
- **Kişisel haklar:** Sağlayıcıya özel teyit edilmiş üyelik/indirim hakkı ve geçerlilik tarihleri. Birden fazla sağlayıcıda tanımlanabilir. Hak adı kampanyadaki gerekli kişisel hak ile eşleşir. Araç marka/model bilgisi Araç Kimliği profilinden alınır; ilgili alan bilinmiyorsa koşullu kampanya uygulanmaz. Üyelik/ödeme gibi diğer koşulları kullanıcı ayrıca teyit etmelidir.
- **Çakışmalar:** Farklı uygun kampanyalardan en düşük tek fiyat seçilir; indirimler üst üste uygulanmaz. Aynı isim/koşuldaki çakışan kampanya tarihleri reddedilir. Yeni uygulamanın varsayılanı birleştirmeme kuralıdır; sağlayıcının özel birleşim kuralları otomatik modellenmez. Önceki üyelik tarifeleri ve manuel/yedek fiyat modu korunur.
- İndirim için teyitli, uygun bir normal birim fiyat aranır. Normal fiyat belirsizse yüzdesel, tutarlı veya sabit yeni kampanyadan fiyat tahmin edilmez. Belirsiz nominal güç/soket/saat, kampanyaya hak kazanıldığını kanıtlamaz; uygun normal fiyat varsa o kullanılır. Ücretsiz fiyat için ayrıca teyit gerekir.

## 2. Trugo örneği (kullanıcı tarafından verilen 14,98 TL ve %20 üzerinden)

Aşağıdaki tarihler yalnız örnek olarak verilmiştir. Gerçek kampanya duyurusu, kapsam ve bitişi kullanıcı teyit etmelidir.

1. Şarj Tarifeleri Yönetimi > Yeni tarife: Trugo / DC / 14,98 TL/kWh, genel fiyatın gerçek başlangıcı, bitiş boş (açık uçlu), kaynak ve kontrol tarihi.
2. Kampanyalar ve kişisel indirim hakları > Kampanya: Trugo / T10X kullanıcı indirimi / DC / Yüzde / 20 / 01.12.2026 / 01.01.2027. 31.12.2026 son gün ise 01.01.2027 hariç bitiştir.
3. Uygunluk şartlarında gerekliyse Togg ve T10X, gerekli kişisel hak olarak örneğin `T10X hak` girin. Araç Kimliği ekranında marka/modeli doğrulayın; kişisel hak gerekiyorsa Trugo için aynı adla geçerli hakkı oluşturun. Kampanyanın gerçek koşullarına göre alanları doldurun; gereksiz koşul eklemeyin.
4. Kaynağı teyit edip kaydedin. Fiyat kontrol aracında 20.12.2026 / DC / 180 kW / 12:00 örneğini seçin. Tüm koşullar sağlanırsa 11,984 TL/kWh, 50 kWh için 599,20 TL tahmin edilir. 01.01.2027'de (uzatma yoksa) normal fiyat 14,98 TL/kWh olur; yeni genel tarife varsa o tarihte geçerli olan kullanılır.
5. Uzatma ilan edilirse kampanya satırından **Uzat / yeni dönem** seçin. Başlangıç eski hariç bitişten gelir, yeni bitiş ve teyit kullanıcı tarafından girilir. Eski kayıt korunur. Teyit olmadan otomatik uzatılmaz. Gerekçeli iptal hatalı kayıt içindir ve geçmiş tahminleri etkileyebilir; gerçekleşen şarj bedelleri değişmez.

Kampanya ve hak son gününe yedi gün kala uygulama içi uyarı / görev kaynağı oluşturulur; yedi gün sonrası arşivde kalır, teyitli kesintisiz uzatma önceki hatırlatmayı kaldırır. Dışarıdan canlı kampanya veya otomatik e-posta/push bildirimi yoktur.

## 3. Güç ve tarih fiyat kontrolü

Genel tarife satırları örneğin DC [0,90), [90,180), [180,400), [400,∞) biçiminde ayrılabilir; sağlayıcının gerçek sınırları esas alınmalıdır. Aracın çektiği anlık güç değil, nominal soket gücü kullanılır. AC ayrı türdür. Aynı nominal CCS gücündeki soketler farklı fiyatlandırılıyorsa seçim belirsiz kalır. Fiyat kontrol aracı tek soket için tarih/saat/güç/istasyon/soket ile aynı etkin fiyat çözümleyicisini kullanır.

En ekonomik/dengeli EV araması ve plan tahmini, teyitli kampanyaları tahmini istasyon varış tarih/saatine göre değerlendirir. İstasyona göre genel fiyatı ve hakları uygular; seçilen tek avantajın adı fiyat gerekçesinde görünür. KWh tahminleri ve yol güvenlik sınırları korunur. Şarj devam ederken tarife sınırı geçilirse mevcut model başlangıç fiyatından tahmin eder ve fiyat değişimi uyarısını üretir; enerji dilimlerine bölünmüş faturalama yapılmaz. Birden fazla özel koşulun belirsizliği, sabit oturum/otopark/üyelik ücreti, kredi kartı promosyonu veya harcama tavanı ayrıca modellenmez. Tarife veya araç marka/modeli değiştiğinde mevcut planın ekonomik sonucu güncelliğini kaybeder; yeniden optimize edin. Her fiyat tahmin olup gerçek faturanın yerine geçmez.

## 4. Üç sayfalı Excel

Şarj Tarifeleri Yönetimi > **Excel şablonu / güncel tarifeler**:

- `01 Genel Tarifeler`: mevcut format, EPDK marka başına AC/DC boş şablon ve seçili tarihte aktif fiyatlar.
- `02 Kampanyalar`: kampanya ID, marka, ad, AC/DC, yöntem (`percent`, `amount`, `fixed`), değer, dahil başlangıç, hariç bitiş, nominal min/max kW, istasyon/soket, gerekli kişisel hak, marka/model, saat aralığı, kontrol tarihi, kaynak, HTTPS URL, not.
- `03 Kişisel Haklar`: ID, marka, hak adı, başlangıç, bitiş (hariç/isteğe bağlı), kontrol tarihi, kaynak. İptal edilmiş kampanya/haklar Excel'e dahil edilmez, tam geçmiş JSON yedeğinde korunur. Eski tek sayfalı v0.27.1 Excel dosyası da içe aktarılabilir.

Yeni satırda ID boş olmalı; mevcut ID'yi değiştirmeyin. Genel fiyatı değiştirirken yeni başlangıç girilir. Kampanya/hak uzatması önceki bitişten başlayan yeni dönemdir; geçmiş satır üzerine yazılmaz. Kampanya/hak alanlarında yeni veya değişik kayıtlar için teyit gereklidir. Başlıkları değiştirmeyin; tarih YYYY-AA-GG veya GG.AA.YYYY ya da Excel tarih hücresi, saat SS:DD veya Excel saat hücresi, virgüllü/noktalı sayılar kabul edilir. Formüller/makrolar/dış bağlantılı çalışma kitabı kabul edilmez. Fiyatı boş şablon satırı atlanır. Üç sayfa bir arada önizlenir; bir hatalı satır varsa hiçbiri uygulanmaz. Aynı veri tekrar içe alınırsa mükerrer oluşturulmaz. Silme/iptal uygulamada gerekçeli yapılır. Genel geçmiş CSV, kampanya/hak geçmişi JSON yedeğiyle ayrıca korunur.

## 5. Sağlayıcı logosu ve harita gösterimi

Şarj Tarifeleri Yönetimi > **Sağlayıcı logoları ve harita simgeleri**. EPDK markasını seçin. Kullanım hakkına sahip olduğunuz PNG/JPG/WebP görselini (en fazla 2 MB, 16 MP) ekleyin. Uygulama 96x96 PNG'ye orantılı küçültür ve cihazın yerel logo deposunda saklar. Logolar tarife listesinde, istasyon listesinde/detayında, istasyon haritası ve EV yolculuk haritasının ulusal/koridor/öneri katmanlarında kullanılır. Yakınlaştırma eşiğinin altında normal noktalar/kümeler kalır; semboller çakıştığında bir kısmı gizlenebilir. Mevcut GPS ve istasyon koordinatları değişmez. Logo yoksa marka kısaltması kullanılır; bunlar gerçek veya resmî logo olarak sunulmaz. Yüklenen logo silinirse kısaltmaya döner. Gerçek logo pakete toplu olarak gömülmemiştir (bu ortamda dosyalar indirilemedi).

Trugo ve ZES için **Kaynaktan logo al**: kullanıcının onayıyla Wikimedia Commons görseline tek bir istek gönderilir, başarılı olursa yerel saklanır. Tarayıcı CORS/erişim sorunu olursa kaynak bağlantısını açıp uygun görsel dosyasını kendiniz ekleyin. Eşarj için Commons katalog bağlantısı vardır; doğrudan dosya alımı doğrulanmamıştır. Diğer markalar için yerel yükleme kullanılabilir. Markaların görsel hakları ilgili hak sahiplerine aittir; uygulama sağlayıcı onayı/ortaklığı iddia etmez.

Kaynak sayfaları:
- https://commons.wikimedia.org/wiki/File:Trugo-logo.svg (kaynak olarak Trugo sitesi, basit logo/kamu malı etiketi ve marka hakkı uyarısı)
- https://commons.wikimedia.org/wiki/File:Zes_logo.svg (kaynak olarak ZES sitesi, basit logo/kamu malı etiketi ve marka hakkı uyarısı)
- https://commons.wikimedia.org/wiki/File:Esarj-logo.svg (Commons katalog kaydı; erişim bu ortamda doğrulanmadı)

Logo verileri Firebase veya araç JSON yedeğine dahil edilmez; cihaz/tarayıcıya özgüdür. Yerel logo depolama üst sınırı 750 KB; kullanıcı başka cihazda tekrar yükleyebilir. İstasyon ve konum bilgileri logo kaynağına gönderilmez. Haritada her istasyon için ayrı ağ isteği yoktur; mevcut GeoJSON katmanlarının üzerine görsel sembol eklenir.

## 6. Kontroller ve kabul

- 105/105 Node.js otomatik test başarılı (101 önceki + 4 yeni). Yeni testler: hak ve tarih bazlı %20, genel fiyat güncellemesi, kampanya sona erince normal fiyata dönüş, uzatma, tek avantaj, nominal güç ve saat, 3 sayfalı Excel önizleme/atomik hata/mükerrer, marka simge anahtarı, ekonomik planın yeniden sıralanması.
- Chromium izole DOM testi: yerel kaynakların bellek içi yüklenmesi; sentetik EPDK ve Firebase yerine test durumu. Kampanya ve kişisel hak kaydı, fiyat kontrolü, üç sayfalı XLSX üretimi ve openpyxl ile düzenleyip içe aktarma, şarj tutarı korunması, PNG yükleme ve tarife listesi, MapLibre görsel API'si simülasyonu, 390/768/1440 px genişlikleri. Sayfa hatası yok. Doğrudan sayfa navigasyonu yönetim kısıtı nedeniyle çalışmadı; gerçek GitHub Pages, Firebase, Microsoft Excel masaüstü, canlı MapLibre/WebGL, GPS ve çevrim içi logo indirme testi yapılmadı.
- Ekonomik örnekte kampanya varken yalnız Trugo, sona erince diğer sağlayıcıya çoğunlukla enerji kayması gözlendi; istasyon seçiminde güvenlik, SOC ve enerji miktarı nedeniyle kalan küçük şarj farklı bir sağlayıcıda olabilir. Yalnız en düşük kWh fiyatını seçmek zorunlu değildir.

Kullanıcı kabulü: (1) sürüm 0.27.2, (2) eski şarj tutarları, (3) Trugo 14,98 / %20 / bitiş ve uzatma, (4) güç sınırları, (5) üç sayfalı Excel, (6) fiyat kontrolü, (7) ekonomik/dengeli rota, (8) marka logosu yerel yükleme, (9) her iki canlı haritada yakınlaştırarak logo ve mevcut konum, (10) eski navigasyon aktarım davranışı.
