> v0.22.3b2 güncellemesi: dar/otomatik koridor, 1 km varsayılan ve toplam ilave yol sınırı için `EV_AKILLI_KORIDOR_KILAVUZU.md` dosyasına bakın. Aşağıdaki eski sürüm koridor örnekleri güncel varsayılanı belirtmez.

# TOSUN v0.22.3b1 — Güzergâhtan DC durağı seçme ve bütün rota aktarımı

## Kurulum

Bu fark paketi v0.22.3b üzerine uygulanır. ZIP içindeki dosyaları aynı ad ve yollarla mevcut GitHub deposuna aktarın. `tests/` içindeki iki dosya kendi klasöründe kalmalıdır. GitHub Pages dağıtımı tamamlandığında Ctrl+F5 ile yenileyin; başlık ve alt bilgide v0.22.3b1'i kontrol edin. Yeni Service Worker önbellek adı kullanılır. Firebase yapılandırması, kullanıcı verileri, EPDK otomasyonu ve güvenlik kuralları değiştirilmez.

## Güzergâhtan zorunlu DC istasyonu ekleme

1. Başlangıç, ziyaret/geçiş noktaları ve varışı girin. Rota hesapla düğmesine basın.
2. Rota özetinin altındaki **Güzergâhtan DC şarj durağı ekle** bölümünü kullanın. **Hangi iki nokta arasına?** alanında örneğin Afyonkarahisar → Aydın etabını seçin. Alternatif olarak Etap ayrıntıları bölümündeki **Bu etaba DC şarj ekle** düğmesini kullanın.
3. Listede yalnız seçili etabın yol geometrisine projeksiyonu olan ve mevcut arama mesafesi ile asgari CCS güç koşulunu karşılayan, resmî EPDK REST/Firebase kaynağındaki halka açık, kalite kontrolünden geçen istasyonlar bulunur. AC-only, düşük güçlü, incelemedeki ve eski kaynak istasyonları dahil edilmez. Uç noktaya projekte edilen veya bitişik zorunlu durağın aynısı olan adaylar elenir. Aynı istasyon farklı gidiş/dönüş etaplarında seçilebilir.
4. İsim, sağlayıcı, adres veya ŞRJ numarasıyla arayın; güzergâh sırası, en yakın veya en yüksek CCS gücü seçenekleriyle sıralayın. Tüm filtreye uyan adaylar listelenir, ilk 50 sınırı bu güzergâh seçicisinde kullanılmaz. Haritayı açtıktan sonra seçili istasyonu haritada gösterebilirsiniz.
5. Adayı seçip **Seçilen istasyonu ara durak olarak ekle ve rotayı hesapla** düğmesine basın. İstasyon ilgili iki noktanın arasına zorunlu DC şarj durağı olarak yerleştirilir. Önceki tüm manuel durakların sırası ve mola süreleri korunur. Yeni yol geometrisi tek HeiGIT isteği ile hesaplanır; servis yanıtı başarısızsa eklenen durak düzenlenebilir, rota yeniden hesaplanabilir. En fazla 10 manuel ara nokta sınırı korunur.
6. Meteoroloji ve enerji tahminini yeniden hesaplayın, ardından şarj duraklarını optimize edin ve yol doğrulamasını yapın. Önceki rota/enerji/şarj planı değiştirilmiş rota için kullanılamaz.

**Uygunluk sınırı:** Aday gösterimi geometri, resmi veri ve CCS güç uyumluluğudur; canlı müsaitlik, otoyol yönü, gerçek sapma, SOC erişilebilirliği veya şarj süresi garantisi değildir. Gerçek erişim ve rezerv kontrolü rota/optimizasyon aşamalarındadır. Listeden seçim yeni EPDK sorgusu yapmaz; yalnız rota değişikliği bir ek HeiGIT isteği kullanır. Bekleme tüketimi, canlı trafik ve dinamik şarj havası henüz dahil değildir.

## Tek rota ve Google Maps

- Haritada başlangıçtan varışa kadar tek birleşik yol çizgisi korunur. Etap ayrıntıları açılabilir; etaplar farklı alternatif rota değildir.
- Temel rota bağlantısı tüm manuel noktaları; şarjlı rota bağlantısı manuel ve otomatik şarj noktalarını içerir. Şarjlı bağlantı yalnız yol kontrolü başarılıysa veya şarj durağı gerekmiyorsa sunulur. Google kendi yol geometrisini hesaplar; süreler, SOC, bekleme bilgileri ve çizgi birebir aktarılmaz.
- Desteklenen Google Maps uygulaması/masaüstü ortamlarında en çok **9 ara nokta** (başlangıç ve varış hariç) tek bağlantıda gönderilir. Mobil tarayıcılarda en fazla 3 ara nokta desteklenir. Tek bağlantıyı açınca tüm noktaları ve sıralarını kontrol edin. 3'ten fazla ara nokta varsa mobil uyumlu bölümler açılabilir şekilde ayrıca sunulur; her bağlantı en fazla üç ara nokta içerir ve önceki bölümün varışı sonraki bölümün başlangıcıdır. 9'dan fazla ara nokta olduğunda tam tek URL verilemez; bu bölümler kullanılır. 2048 karakter URL sınırı kontrol edilir. Yeni Google API anahtarı gerekmez.
- Resmi belge: https://developers.google.com/maps/documentation/urls/get-started#directions-action

## Kabul testi

- Ankara → Afyonkarahisar → Aydın rotasını oluşturun. İkinci etabı seçip listede yalnız ilgili yol koridorundaki adayları kontrol edin. Asgari CCS gücü ve koridor mesafesi değişikliklerinin listeye yansıdığını kontrol edin.
- Bir DC istasyonu seçin. Afyonkarahisar ile Aydın arasına eklendiğini, diğer durakların korunarak rotanın yeniden hesaplandığını doğrulayın.
- Enerji ve şarj planını yeniden üretip yol kontrolü yapın. Beş ara noktalı bir planda tek Google Maps bağlantısını deneyin; beş ara noktanın tamamının mevcut olduğunu açılan uygulamada kontrol edin. Mobil tarayıcı sınırlıyorsa iki veya daha fazla sıralı bölüm bağlantısını kullanın.
- Güzergâhı düzenleyince eski bağlantıların ve eski enerji planının geçersiz kılındığını kontrol edin.

## Test durumu

28 Node test dosyasındaki kontroller başarılı (Firebase mock testi başarı mesajından sonra açık zamanlayıcı nedeniyle ilk toplu komut zaman aşımına uğradı; kalan testler ayrı çalıştırıldı). Yeni testler seçili etap filtreleme, CCS gücü ve EPDK kaynak/kalite kontrolü, tekrar geçiş, uç nokta ve yinelenen istasyon elemesi, 5/9 ara nokta ve 2–32 nokta için bölümlü URL aktarımını kapsar. Gerçek EPDK JSON verisi ve sentetik yol geometrisiyle ek test yapıldı. 1440px ve 390px Chromium'da gerçek rota UI kodu ile taklit yol servisi/EPDK kayıtları kullanıldı. Canlı HeiGIT/Firebase/GitHub Pages ve Google Maps uygulaması/iPhone üzerinde uçtan uca test yapılmadı; kullanıcının kabul testi gerekir.
