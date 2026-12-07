# TOSUN v0.26.3 — Bütünleşik Çoklu Navigasyon Altyapısı

Bu paket v0.26.3a–f geliştirmelerini v0.26.3f tabanından tek dağıtım sürümünde birleştirir. Araç verisi, Firebase şeması, güvenlik kuralları, şablonlar, yerel DEM verileri ve mevcut hesaplama motorları değiştirilmemiştir. Ortak Navigasyon Merkezi yalnız mevcut motor ve kontrollerin durumunu gösterir, yeni bir yol servisi değildir.

## 1. Ortak Navigasyon Merkezi

Yolculuk ekranının başında, Standart ve Gelişmiş modlarda aynı özet yer alır:
- Adres arama, yol, rakım ve trafik sağlayıcıları; yol/rakım seçimi mevcut ayarlardan yapılır.
- TOSUN EV planının adaptif/sıkı modu; ön plan, başarısız, yol kontrollü ve dinamik yol/hava kontrollü durumları ayrı gösterilir.
- Hedef SOC, kabul edilebilir alt sınır, rezerv ve tahmini varış SOC. Hedef üzerindeki varış tek başına ret gerekçesi değildir.
- Bağımsız TomTom EV sonucunun durumu ve karşılaştırma kartına erişim.
- Navigasyon aktarımının gerçek uygunluk durumu. Düğme mevcut ortak aktarım kontrolünü kullanır; başka bir doğrulama yolu açmaz.

Özet ve kısayollar API çağrısı yapmaz. Sağlayıcılar kendiliğinden değiştirilmez. Aktif planı değiştirmek için mevcut seçim ve açık onay akışlarını kullanın.

## 2. Birlikte kullanılabilen servisler

| İşlev | Seçenekler / kural |
|---|---|
| Adres | HeiGIT / Pelias veya TomTom Search (pilot); koordinat/haritadan seçme korunur. |
| Yol | HeiGIT / ORS, OSRM, TomTom Orbis (pilot); uygun olduğunda üç alternatif karşılaştırması. |
| Rakım | HeiGIT yerleşik rakım; OSRM ve TomTom için Open-Meteo, yerel DEM veya mevcut karma seçenekler. Yalnız yol seçeneğinde EV hesabı yapılamaz. |
| Trafik | Yol sağlayıcısının süre tahmini; TomTom Orbis canlı/tarihsel trafik ve bağımsız Flow/Incidents katmanları (pilot). |
| EV | Ana motor TOSUN; ayrı TomTom Long Distance EV Routing sorgusu salt okunur pilot. |
| Şarj | TOSUN resmi, planlamaya uygun EPDK CCS kayıtları, kullanıcı filtreleri, DC eğrisi ve tarifeler. |
| Aktarım | Mevcut doğrulama ve izin şartları sağlandığında GEZ / harita / araç aktarımı. TomTom rota ve bağımsız EV pilot sonuçlarında arşiv ve navigasyon kısıtları devam eder. |

## 3. Hedef odaklı yolculuk

1. Başlangıç, varış ve zorunlu durakları girin; hareket SOC'yi teyit edin. Hedef SOC ve toleransı belirleyin (varsayılan 5 yüzde puan, 0–10 arası). Örneğin %45 hedef ve %15 rezervde alt sınır %40'tır. Rezerv %44 ise alt sınır %44'tür.
2. Adaptif yol varsayılan açık; otomatik istasyon koridoru en fazla 20 km'ye kadar kontrollü genişleyebilir. Belirlediğiniz azami toplam ilave yol, marka/güç ve şarj üst sınırı korunur.
3. İsterseniz doğal alternatifleri inceleyip seçin; ardından rotayı planlayın. İlk plan yalnız tahmindir.
4. Son yol/hava kontrolünde gerçek duraklı yol sorgusu ve gerçek enerji/şarj hesaplaması yapılır. Ana yoldan sapma tek başına ret gerekçesi değildir. Rezerv, gerçek durak sırası, konumsal eşleme, zorunlu durak politikaları ve diğer sınırlar korunur. Sıkı modda önceki rota kilidi geçerlidir.
5. Gerektiğinde en fazla 5 farklı gerçek yol adayı ve 2 yerel yeniden arama. Tam hedefe erişen doğrulanmış adaylar önce, ardından seçili stratejiye göre sıralama yapılır. Sonraki aday sorgusu hata verirse mevcut işlemde daha önce doğrulanmış uygun aday korunabilir. İptal/girdi değişikliği halinde eski sonuç korunmaz.
6. Uygun aday yoksa neden açıklanır ve aktarım kapalı kalır. Deneme sınırları toplam API çağrısı sayısı değildir ve tüm olası yol/istasyon kombinasyonlarının tarandığı anlamına gelmez.

## 4. TomTom EV karşılaştırması

TomTom ürün erişimi ve veri gönderimi onayı ile ayrı EV ön planı hesaplanır. TOSUN hesabı çalışırken karşılaştırmada eski aktif harita verisi yerine sonuç beklenir; yeni seçili plan ve EPDK filtreleri karşılaştırmaya yansır. Ön plan ve yol/hava kontrolü tamamlanan sonuç ayrıştırılır. TomTom tahmini tam hedefi kullanır; TOSUN'un ±5 toleransı dış servise uygulanmaz. Bu motorların hava, rakım, istasyon ve tarife modelleri eşit değildir.

Mor harita katmanı isteğe bağlıdır. En az bir şarj durağı, geçerli geometri, güncel ve eşleşen girdiler, yeterli TomTom etap/varış SOC tahmini ve her durak için tekil EPDK aday eşleşmesi olduğunda aktarım düğmesi açılabilir. Aktarım yalnız başlangıç/varış planında, açık onayla yeni **zorunlu durak taslağı** üretir. Geometri, dış SOC ve şarj hedefleri aktif TOSUN planı olarak kabul edilmez. Seçilen yol sağlayıcısıyla yeni TOSUN hesaplaması ve nihai doğrulama gerekir. EPDK eşleşmesi müsaitlik veya fiziksel erişim garantisi değildir. Dış sonuç 15 dakika sonra veya ilgili girdiler/anahtar değiştiğinde temizlenir.

## 5. Kurulum ve canlı kabul

- Mevcut GitHub Pages deposunun köküne tam paketin içeriğini yükleyin. ZIP dosyasının kendisini değil içeriğini kullanın. Mevcut özel Firebase ayar dosyanız farklı ise koruyun; kullanıcı verisini, yerel önbellek/veri depolarını veya DEM'i silmeyin.
- PWA statik kabuğu v0.26.3; uygulamayı yeniden açıp ekranda sürümü doğrulayın. Önceki yerel kullanıcı verisi anahtarları korunur.
- Ankara–Sivrihisar: hareket %54, hedef %45, tolerans 5; adaptif açık, otomatik koridor, en hızlı, önce HeiGIT ardından OSRM ve TomTom Orbis. İlave yol sınırını ilk testte boş bırakın. Gerçek duraklı yol farklıysa enerji ve şarj hesabı yeni geometri üzerinde yapılmalı; varış en az max(rezerv,40) olmalı. Bu, gerçek menzil veya kesin varış SOC garantisi değildir.
- Aynı senaryoda zorunlu durak, sabit şarj hedefi ve küçük ilave yol sınırını test edin. Uygun olmayan adayın aktarımı açılmamalı. Sıkı modu ayrıca deneyin.
- TomTom EV'yi ayrı hesaplayın, TOSUN sonucu değiştiğinde karşılaştırmayı, mor çizgiyi ve EPDK eşleştirmesini inceleyin. Anahtar iptali ve SOC değişikliğinde sonuçlar temizlenmeli. Pilot lisans/ürün erişimi, gerçek harita/WebGL, istasyon bilgileri ve kota sağlayıcı hesabından ayrıca teyit edilmelidir.

## 6. Alt sürüm kılavuzları

- [Orbis rota](EV_TOMTOM_ORBIS_KILAVUZU.md)
- [Trafik](EV_TOMTOM_TRAFIK_KILAVUZU.md)
- [Arama ve harita](EV_TOMTOM_ARAMA_HARITA_KILAVUZU.md)
- [Bağımsız EV](EV_TOMTOM_BAGIMSIZ_EV_KILAVUZU.md)
- [EV karşılaştırması](EV_TOMTOM_EV_KARSILASTIRMA_KILAVUZU.md)
- [Adaptif planlama](EV_HEDEF_ODAKLI_ADAPTIF_KILAVUZU.md)

## 7. Konsolidasyon test sonuçları

- `node --test tests/*.test.js`: 87/87 başarılı (84 önceki, 3 yeni ortak merkez/SOC/aktarım kuralı testi).
- Tüm üst düzey JavaScript dosyalarında sözdizimi kontrolü başarılı.
- `tools/test-release-browser.py`: başarılı; araç verisi, eski kayıtların korunması ve 6 ekran genişliği.
- `tools/test-navigation-hub-browser.py`: başarılı; bağımsız servis seçimi, SOC alt sınırı, isteksiz ağ çağrısı olmaması, sahte EV yanıtı, şarjsız sonuçta aktarımın kapalı kalması, girdi değişikliğinde temizleme, 4 ekran genişliği ve oturum kapanışı.
- `tools/test-direct-verification-browser.py`: başarılı; sentetik 140,6 km rota (SOC %65 → %50), gerçek Worker, normal nihai kontrol, değişen yolun adaptif enerji/SOC doğrulaması, sıkı mod ret ve açık onayla yeniden planlama, HTTP 429 durumunda sorgu tekrarı yapılmaması ve aktarımın engellenmesi. Tarayıcı JS hatası yok.
- Bunlar yerel ve sentetik servis testleridir; gerçek Ankara–Sivrihisar API cevabı ve canlı MapLibre/WebGL katmanları test edilmedi. Canlı kabul tamamlanmış sayılmamalıdır.
