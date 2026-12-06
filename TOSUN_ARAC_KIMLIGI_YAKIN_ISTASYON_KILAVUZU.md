# TOSUN v0.26.0b - Dijital arac kimligi, ruhsat, ekspertiz ve yakin istasyonlar

## Kurulum
v0.26.0a uzerine fark paketini uygulayin. Once JSON yedegi alin. GitHub calisma dizinindeki ayni dosyalari degistirin, Commit/Push yapin, v0.26.0b alt bilgisine bakin. Tarayici depolamasini/IndexedDB'yi silmeyin. Tum cihazlari yeni surume guncelleyin.

## Aracim
Dashboard > Dijital arac dosyam > Ruhsat > Ruhsat ve kimligi yonet. Marka, model, varyant, model yili, plaka, VIN, motor numarasi, belge seri/no, ilk tescil, ruhsat duzenleme tarihi, biliniyorsa belge km, renk, donanim ve notlar girilebilir. Yalniz bilinen degerleri girin. Sahiplik tarihi/km, batarya ve enerji ayarlari mevcut kayitlardan okunur; otomatik olarak degismez. VIN girilirse 17 karakter (I/O/Q haric) kontrol edilir. Gelecek/hatali tarihler reddedilir. Ozel numaralar ana ekranda ve arac dosyasinda maskelenir; acikca goster/düzenle islemiyle gorunur, sayfadan cikista gizlenir. Serbest metinlerde kisisel bilgi girmemeye dikkat edin.

## Ekspertiz
Aracim > Ekspertiz gecmisi > Ekspertiz ekle. Satin alma ve sonraki ekspertizler ayri kayitlardir. Tarih/km varsa girin, firma/rapor no, boya/degisen/hasar, mekanik/elektronik/batarya, kusurlar ve notlar eklenebilir. Rapor SOH degeri varsa yontem/kaynak belirtilir (bilinmiyorsa bu sekilde yazilir). Bu SOH degeri mevcut batarya modeli veya SOH testlerine otomatik aktarilmaz. Kartta satin alma ekspertizi varsa o, yoksa en son rapor; daha yeni ayri raporun tarih/km bilgisi de gosterilir. Tarihsiz kayitlar da saklanabilir; tarihli kayitlar onceliklidir.

## Belgeler ve saklama
Ruhsat ve ekspertiz detayinda Belge arsivinde iliskilendir dugmesine basin. Mevcut belge modulunde yeni belge referansi ekleyin veya onceki belgeyi duzenleyerek kayit turu/kimligini secin. Google Drive yukleme ve erisim izinleri mevcut yontemle korunur; dosya herkese acik hale getirilmez. Ayni belgeyi yeniden yuklemek gerekmez. Ekspertize bagli belge varsa kaydin silinmesi engellenir; once belge iliskisini duzenleyin. Yeni bilgiler istege bagli vehicleIdentity nesnesinde, mevcut Firebase appData, yerel kayit ve JSON yedekleri kapsaminda tutulur. Schema 25 ve depolama anahtarlari degismez. Maskeleme sifreleme degildir; Firebase, JSON ve kurtarma yedekleri tam kimlik degerlerini icerebilir. Yedekleri guvenli saklayin. Canli Firebase esitlemesi bu ortamda test edilmedi.

## Yakin istasyon
Dashboard > Istasyon bul > Konumuma yakin istasyonlar > Konumumu kullan. Konum izni verin; varsayilan yaricap 25 km, 5/10/25/50/100 km secenekleri vardir. En yakin siralamasi otomatik secilir. Diger mevcut filtreler (il, marka, tip, soket, guc vb.) gecerlidir; Filtreleri sifirla konumu koruyarak filtreleri sifirlar. Yalniz aktif, halka acik, resmi veya manuel teyitli koordinata ve gecerli sokete sahip EPDK REST kayitlari dahil edilir. Inceleme/yardimci konumlar yakin aramaya dahil degildir. Izin reddi veya hata halinde enlem/boylam elle girilebilir. Konum gecici bellekte tutulur, ekran veya oturum terk edilince silinir, Firebase'e/JSON'a yazilmaz. Konum servisi tarayicinin/isletim sisteminin kendi hizmetini kullanabilir. Listeleme Haversine kus ucusu mesafe ile yerel veri uzerinde calisir; yeni EPDK, OSRM, geocoding veya hava istegi olusturmaz. Harita istege bagli acilir ve normal OSM altlik istekleri internet gerektirir. Harita secili istasyon kapsaminda gosterilir. Mesafe yol mesafesi, erisim suresi veya musaitlik degildir. Operator uygulamasinda dogrulayin. Konumu kapat dugmesi normal aramaya doner. Hizli islemler Duzenle icinden Yakınımdaki istasyonlar kisayolu eklenebilir (varsayilan sekiz kisayol ayni).

## Kabul
- Onceki arac ve enerji kayitlarini karsilastirin, ruhsat kaydedin, maskeyi kontrol edin.
- Satin alma ekspertizi ekleyin, SOH testleri ve enerji modelinin degismedigini dogrulayin.
- Belge arsivindeki mevcut belgeyi ruhsat/ekspertizle iliskilendirin, erisimi test edin.
- Sayfayi yenileyin; Firebase esitleme durumunu ve ayni kayitlari diger cihazda kontrol edin.
- Konum iznini verin, liste ve mesafe siralamasini kontrol edin; 5 km ve CCS >=120 kW filtrelerini deneyin.
- Izin reddi, elle koordinat, yakin aramayi kapatma ve ekran degisimini test edin.
- iPhone Safari/PWA ve gercek EPDK verisiyle kabul yapin.

## Otomatik test kapsam ve sinirlar
62 JavaScript dosyasi gecti. 14 Chromium test paketi gelistirme sirasinda gecti; son kucuk tarih kontrolu degisikliginden sonra yeni butunlesik test tekrar gecti. Kimlik/ekspertiz, belge, gizlilik ve yakin arama testi sentetik kayitlar, taklit konum ve depolama ile yapildi; gercek cihaz/izinler, canli Firebase ve canli istasyon kapsamiyla dogrulanmadi.
