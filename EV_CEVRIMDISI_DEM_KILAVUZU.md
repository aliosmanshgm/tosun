# TOSUN v0.25.0d — Çevrimdışı DEM entegrasyonu

## 1. Kurulum ve kapsam

Fark paketi **v0.25.0c** üzerine uygulanır. Önce mevcut GitHub depo sürümünü ve araç JSON yedeğini saklayın. ZIP dosyalarını klasör yapısını koruyarak GitHub deposuna aktarın, commit/push yapın, dağıtım sonrası alt bilgide `v0.25.0d` göründüğünü doğrulayın. Service Worker yeni modülleri önbelleğe alır. Firebase, mevcut araç veri şeması, hesap bazlı Open-Meteo koordinat önbelleği ve API kota verileri korunur.

Bu sürüm **rakım hesaplamasını** çevrimdışı yapar; yeni yol geometrisi, adres arama, meteoroloji, çevrimiçi harita altlığı, Firebase oturum/veri senkronizasyonu için mevcut çevrimiçi ihtiyaçlar aynen sürer. Yalnız rakım okumak için internet gerekmez. Uygulamanın tamamen çevrimdışı açılması veya canlı rota oluşturması bu sürümün kapsamı değildir. HeiGIT yerleşik rakım davranışı değişmez; yeni seçenekler OSRM bağımsız rakım sağlayıcısına entegre edilir.

**Veri paketi dahil değildir:** Bu çalışma ortamında kaynak AWS uç noktasına canlı erişim/DNS yoktur. Hazırlama aracı ve sentetik testler doğrulanmıştır; gerçek Copernicus verisini aşağıdaki adımlarla kendi Windows bilgisayarınızda hazırlayın. Test rasterları gerçek arazi verisi değildir ve üretim paketine eklenmemiştir.

## 2. Copernicus GLO-90 veri paketi (Windows)

1. Python 3.10+ yükleyin. Komut İstemi/PowerShell'de `py -3 --version` ile doğrulayın. Gerekli Python kütüphaneleri:

```powershell
py -3 -m pip install rasterio numpy
```

2. Güncelleme ZIP'ini bir klasöre çıkarın. O klasörde aşağıdaki komutu çalıştırın. AWS hesabı veya API anahtarı gerekmez; internet yalnız paketi ilk hazırlamak için kullanılır.

```powershell
py -3 tools/prepare_offline_dem.py --region ankara-aydin --output TOSUN-Ankara-Aydin.tdempack
```

Alternatif: `tools/prepare_offline_dem.cmd` dosyasını çift tıklayıp bölgeyi seçin; çıktı Windows İndirilenler klasöründe oluşur. Python ve bağımlılıklar önceden kurulu olmalıdır. Çıktı varsa araç güvenlik amacıyla üzerine yazmaz; farklı dosya adı seçin veya eskisini bilinçli olarak kaldırın.

| Bölge | Coğrafi kutu (batı, güney, doğu, kuzey) | Planlanan 1° parça | İşlenmiş paket azami boyutu |
|---|---|---:|---:|
| Ankara (`--region ankara`) | 32,39,34,41 | 4 | 11,0 MiB |
| Ankara–Aydın (`--region ankara-aydin`) | 27,37,34,41 | 28 | 76,9 MiB |
| Türkiye çevreleyen kutu (`--region turkiye`) | 25,35,46,43 | 168 | 461,4 MiB |

Kutu sınırları alt dahil / üst hariçtir. Türkiye kutusu komşu ülkeleri ve denizleri de kapsar; tam sınır poligonu değildir. AWS okyanus parçalarını sunmayabilir. HTTP 404 olan parçalar atlanır, sıfır rakım varsayılmaz. Gerçek boyut mevcut raster sayısına göre değişir. Hazırlama sırasında çıktı boyutunun yaklaşık iki katı ve bir geçici TIFF kadar boş disk alanı gerekir. İlk kabul için Ankara, sonraki Ankara–Aydın, ihtiyaç oldukça Türkiye kutusu önerilir. Türkiye paketini tek seferde iPhone'a yüklemek yerine bölgesel paketler halinde çalışmak daha güvenli olabilir.

Özel kutu: `--bbox 27 37 34 41` (tam derece). Tam olarak eksik rasterlar: `--tiles "39,32;38,30;37,27"` (güney enlemi, batı boylamı). Bu liste TOSUN kapsam kontrolünden kopyalanabilir. Sadece planlanan URL'leri görmek için `--dry-run`. Önceden AWS'den alınan orijinal TIFF dosyalarını dönüştürmek için `--tiff-dir KLASOR` (ağ kullanılmaz). `--allow-partial` açıkça seçilirse indirme/dönüşüm hatalarına rağmen geçerli parçalarla paket yazılabilir; terminalde eksik ve hatalı liste gösterilir ve hata dönüş kodu 2 olur. Varsayılan diğer hatalarda paket yazılmaz. Ağ hatalarında sınırlı tekrar; 404 dışında hatalar gizlenmez. Tam 1° sınırlarında bilineer örnekleme komşu parça gerektirebilir.

## 3. TOSUN'da içe aktarma

Ayarlar > **Çevrimdışı DEM · yerel rakım veri merkezi**. `.tdempack` dosyasını seçin ve **Paketi içe aktar**. Her parçanın boyutu, koordinatı ve SHA-256 özeti denetlenir; checksum bütünlük kontrolüdür, kaynağın dijital imzası değildir. Yalnız güvenilir kaynaktan hazırlanan paketi kullanın. Her geçerli parça ayrı işlemle saklanır; hata/iptalde tamamlananlar korunur, yeniden yüklemede aynı parçalar atlanır. Her parça 2.880.000 byte (yaklaşık 2,75 MiB). Bir cihazda en fazla 256 parça; tarayıcı kotası daha düşük olabilir.

Yerel veri **IndexedDB**'de, tarayıcı ve site adresine bağlıdır. Kamuya açık rasterlar aynı sitedeki hesaplar arasında ortak; kişisel rota, şarj, SOC veya kimlik bilgileri raster deposuna yazılmaz. Firebase'e aktarılmaz. Windows ve iPhone ayrı cihazlardır; iPhone'a `.tdempack` dosyasını Dosyalar/iCloud üzerinden götürüp aynı şekilde yükleyin. Kalıcı depolama isteği düğmesi tarayıcı iznine tabidir; depolama garantisi değildir. iOS/Safari site verisini silebilir. Paket dosyasını yedekte tutun. Yerel DEM silme işlemleri çevrimiçi nokta önbelleğine/kota/araç kayıtlarına dokunmaz. Raster değiştiğinde önceki yerel/karma EV profili ve doğrulaması geçersiz olur. Mevcut seçili yolun 60 dk geçerli geometrisi mümkünse tekrar kullanılır; başka yol sorgusu gerekmeyebilir.

**Rakımı yerelden oku:** başlangıç testi için `39.92077, 32.85411`. **Mevcut yolun DEM kapsamını kontrol et:** mevcut 2D veya hesaplanmış ana yolun 500 m hedefli örneklerinde yerel kapsam, eksik parça listesi. Bu işlem harici sorgu yapmaz. Gerekirse OSRM yalnız yol modunda önce geometrinizi oluşturun. Eksik listeyi kopyalayıp Windows'ta `--tiles` ile küçük ek paket oluşturun. Bu kontrol nihai şarj sapmalarına veya farklı rotalara garanti vermez; geçerli hücresi olmayan bir raster ayrıca eksik örnek oluşturabilir.

## 4. Rakım sağlayıcı seçenekleri

Akıllı EV Seyahat Asistanı > Rota servisi ve API ayarları (Gelişmiş) > **OSRM** > Rakım sağlayıcısı.

- **Open-Meteo**: eski davranış, varsayılan korunur. Mevcut kalıcı çevrimiçi nokta önbelleği ve ortak kota kullanılır.
- **Karma: önce yerel DEM, eksikler Open-Meteo**: yerel rasterda geçerli dört komşu değeri bulunan koordinatlar yerelden; yalnız eksikler çevrimiçi nokta önbelleği ve mevcut Open-Meteo kota mekanizmasına gider. Yerel/çevrimiçi sayılar ayrı gösterilir. Boş yerel depo geçerli bir durumdur; karma modda bütün noktalar çevrimiçi kaynağa gidebilir. Depo erişim hatası veya değişen veri sessizce çevrimiçine düşürülmez; hatayı giderin veya Open-Meteo seçeneğini açıkça seçin. Kaynaklar aynı DEM ailesinden olsa da enterpolasyon, sürüm ve servis algoritması farklı olabilir; karma geçişlerde küçük yükseklik farkları oluşabilir.
- **Yalnız çevrimdışı DEM**: tek bir eksik örnek bile olsa tamamlanmış rakım/enerji/SOC hesabı üretilmez; sadece yol kalır. Rakım API isteği gönderilmez. Kullanıcı eksik paketi yükleyebilir veya karma moda geçebilir.
- **Yalnız yol**: eski davranış, EV hesabı yapılmaz.

Seçim hesabınız için cihazda saklanır. HeiGIT kullanılırken OSRM alternatifleri de mevcut OSRM rakım seçimine göre karşılaştırılır. OSRM seçimi `none` iken isteğe bağlı EV karşılaştırması önceki Open-Meteo davranışını korur. Ekonomik 2.000 m, dengeli 1.000 m, hassas 500 m ve adaptif eğim sıklaştırması korunur; azami 2.400 yol örneği ve nihai 500 m hedefi değişmez. Yerel modda eski çevrimiçi nokta değerleri veya ankrajlar kullanılmaz. Karma modda yerel değerler çevrimiçi nokta önbelleğine yazılmaz; eksik koordinatlar eski çevrimiçi önbellekten yararlanabilir. Ön plan ve nihai kontrol aynı rakım modu ile yapılır. Tam kapsamda her iki hesapta da 0 rakım HTTP isteği; yol ve hava sorguları aynen devam eder.

## 5. Teknik veri formatı ve lisans

Kaynak: Copernicus DEM GLO-90 AWS COG, 2021 sürümü, 3 yay saniyesi (~90 m enlem çözünürlüğü). Kaynak doküman: https://copernicus-dem-30m.s3.amazonaws.com/readme.html ; veri kaydı: https://registry.opendata.aws/copernicus-dem/ ; veri açıklaması ve lisans: https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM ; DOI: https://doi.org/10.5270/ESA-c5d3d65 .

`tools/prepare_offline_dem.py` yalnız WGS84, 1200×1200, tek bant, beklenen piksel merkezleri ve 3 yay saniyesi aralığı olan orijinal COG'ları kabul eder (±50° enlemler; Türkiye kapsanır). Kayıt formatı `TOSUNDEM1\n` + little-endian uint32 JSON başlık uzunluğu + UTF-8 manifest + sıralı little-endian int16 1200×1200 rasterlar. Rakım metreye yuvarlanır; NoData -32768. Komşu karolardan doğrudan bilineer enterpolasyon; AWS'nin kaldırdığı doğu/güney tekrar satırları doğru komşudan okunur. NoData/eksik komşu için tahmin yapılmaz, geçerli 0 ve negatif rakım korunur. Kaynak veri yüzey modelidir (DSM); bina/bitki örtüsü, köprü, tünel, viyadük ve yol kotu farkları olabilir. 90 m raster çözünürlüğü, 500 m örnekleme aralığı ve dikey doğruluk farklı kavramlardır. Gerçek ölçülmüş yol profili değildir.

Atıf (dönüştürülmüş/uyarlanmış veri): **produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved**. TOSUN rasterı int16 metreye dönüştürür ve örnekleri enterpole eder. Açık kullanım lisansının şartları saklıdır.

## 6. Kabul ve regresyon

- [ ] v0.25.0d yükle, eski araç verilerinin ve 30.000 noktalık çevrimiçi önbelleğin korunduğunu kontrol et.
- [ ] Windows'ta Ankara veya Ankara–Aydın paketi oluştur; terminal hata/eksik listesini kontrol et.
- [ ] Ayarlarda içe aktar; parça sayısını, boyutu, yerel koordinat testini kontrol et. Aynı paketi tekrar yükle; geçerli parçalar atlanmalı.
- [ ] OSRM + yalnız çevrimdışı DEM seç. Kapsam içindeki kısa rotayı ve nihai kontrolü hesapla; rakım HTTP sayısı 0 olmalı, meteoroloji ayrı sorgulanabilir.
- [ ] Ankara–Aydın güzergâhını alternatiflerle dene. Eksikse karma modda yalnız eksik noktaların kota tükettiğini incele; tamamıyla kapsanan adayda rakım HTTP 0.
- [ ] Rakım önbelleği verimlilik merkezinde yerel DEM sayacını ve mevcut API sayaçlarını kontrol et.
- [ ] Gerekirse kapsam raporundaki eksik parçalarla yeni paket oluştur; içe aktarım sonrası önceki EV doğrulaması geçersiz, normal hesap gerekir.
- [ ] Sayfayı kapat/aç; IndexedDB rasterlarının saklandığını, araç hesabı ve GEZ koordinat aktarımının korunduğunu kontrol et. iPhone Dosyalar uygulamasından bölgesel paketi ayrıca yükle.
- [ ] Yalnız çevrimdışı modda eksik bir parça seçili yol için kaldırılırsa tamamlanmış EV/SOC hesabı üretilmemeli; karma modda eksik kısım çevrimiçi kaynağa yönlendirilmeli.

Otomatik test komutları: `node --test tests/*.test.js`, `python tools/test-offline-dem-converter.py`, `python tools/test-offline-dem-browser.py`. Testler sentetik rasterlarla çalışır; gerçek kaynak TIFF indirme ve iPhone/Safari kalıcı IndexedDB kabulü burada yapılmadı. Tarayıcı ortamı URL navigasyonlarını engellediği için DEM testinde IndexedDB işlemleri taklit edilir; gerçek uygulama modülleri, dönüştürücü ve SHA-256 doğrulaması çalıştırılır. Depo davranışını gerçek GitHub Pages ve cihazda doğrulayın.
