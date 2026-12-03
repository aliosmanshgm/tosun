> **v0.24.0d güncellemesi:** Sabit süre/SOC, eş zamanlı/ardışık mola ve şarj dışı yardımcı tüketim için [yeni kullanım kılavuzu](EV_SURE_MOLA_KILAVUZU.md) geçerlidir. Aşağıdaki önceki sürüm açıklamalarındaki sınırlamalar, yeni kılavuzun kapsadığı özellikler için güncellenmiştir.

## v0.22.6 — Dinamik meteoroloji ve SOC kontrolü

Varsayılan yol kontrolü artık şarj ve ziyaret sürelerine göre saatlik hava tahminlerini yeniden değerlendirir; seçili istasyon sırası korunur, hedefler gerekirse artırılır. Ayrıntılar ve sınırlamalar: [EV_DINAMIK_METEOROLOJI_KILAVUZU.md](EV_DINAMIK_METEOROLOJI_KILAVUZU.md). İlk hava örnekleriyle kontrol yalnız açıkça seçilen eski yöntemdir. Önceki sürüm açıklamaları tarihsel olarak korunur.

## v0.22.5 — Maliyet ve sağlayıcı tercihleri

Yeni ekonomik/dengeli planlar ve sağlayıcı filtreleri için [EV_MALIYET_OPTIMIZASYONU_KILAVUZU.md](EV_MALIYET_OPTIMIZASYONU_KILAVUZU.md) geçerlidir. Aşağıdaki eski sürüm açıklamaları tarihsel olarak korunmuştur; “fiyat optimizasyonu yok” ifadesi artık güncel sürüme ait değildir.

## v0.22.4 — Seçili planı kaydetme

Planı hesaplayıp istenen alternatifi seçin; mümkünse yol kontrolü yapın. **Seçili planı yolculuk defterine kaydet** ile fiyatlar, duraklar, süre, enerji ve SOC ölçütlerini sabitleyin. Sonraki tarife değişiklikleri kaydedilmiş tahmini değiştirmez. Fiyat bilinmiyorsa toplam maliyet bilinmiyor kalır. Gerçekleşen değerleri yolculuk sonrasında **Yolculuk Karşılaştırması** ekranına girin. Ayrıntılar: `YOLCULUK_KARSILASTIRMA_KILAVUZU.md`.

## v0.22.3d — Sağlayıcı tarifeleriyle maliyet tahmini

Fiyat varsayımları bölümünde kayıtlı sağlayıcı tarifeleri varsayılan kaynaktır. Eşleşmeyen duraklar toplamı belirsiz kılar; bilinen maliyet ve eksik kWh ayrı gösterilir. Manuel yedek veya tek fiyat açıkça seçilebilir. Yeni fiyat kaydı veya yol kontrolü sonrası maliyet yeniden hesaplanır; fiyat değişimi rota optimizasyonunun amacını değiştirmez. Ayrıntılar: [SARJ_TARIFELERI_KILAVUZU.md](SARJ_TARIFELERI_KILAVUZU.md).

> v0.22.3b2 güncellemesi: dar/otomatik koridor, 1 km varsayılan ve toplam ilave yol sınırı için `EV_AKILLI_KORIDOR_KILAVUZU.md` dosyasına bakın. Aşağıdaki eski sürüm koridor örnekleri güncel varsayılanı belirtmez.

> **v0.22.3b1:** Hesaplanmış güzergâhtan zorunlu DC durağı seçimi ve en çok 9 ara noktalı tam Google Maps aktarımı için `EV_GUZERGAH_DC_KILAVUZU.md` geçerlidir. Eski üç nokta sınırı yalnızca mobil tarayıcı yedek bölümlerinde kullanılır.

> **v0.22.3b:** Çok duraklı rota, zorunlu EPDK CCS, planlı ziyaret süresi ve birleşik yol doğrulaması için `EV_COK_DURAK_KILAVUZU.md` güncel kılavuzunu kullanın. Aşağıdaki eski sürüm açıklamaları tarihsel olarak korunmuştur.

# TOSUN v0.22.2a — Akıllı Şarj Durağı Optimizasyonu

## v0.22.2a — Hızlı ve derin arama

- **Optimizasyon kapsamı:** Hızlı (varsayılan) yoğun koridorda önceki 80 dilim/320 aday örneklemesini korur; Derin, geçerli CCS adaylarının tamamını aramaya dahil eder. Örneğin önceki ekranda 528 aday / 87 değerlendirilen görünüyorsa derin modda aynı filtre ve veriyle 528 / 528 görünmelidir. Bu, her adayın tüm yollarda ziyaret edildiği anlamına gelmez: ulaşılabilir olmayan geçişler rezerv/enerji şartlarıyla elenir.
- Arama Web Worker içinde cihazda yürütülür; ilerleme satırında işlenen durak sayısı gösterilir. **Aramayı iptal et** ile durdurulabilir. Worker yüklenemezse hata gösterilir; sessizce hızlı moda dönülmez. Güncelleme sonrası yeni `ev-charge-opt-worker.js` dosyasının da depoda olduğundan emin olun.
- İki stratejiye ek olarak mümkünse en az durak sayısının bir ve iki fazlası için süre açısından en iyi plan gösterilir; en hızlı plan başka bir sayıda ise ayrıca gösterilir. Örneğin en az 2 durak gerekiyorsa 2/3/4 duraklı seçenekler aranır; en az 3 ise 2 durağın uygun bulunmadığı görülebilir. Şarj gerekmiyorsa sırf alternatif üretmek için durak eklenmez. En fazla 20 durak, 5 yüzde puanlık SOC hedefleri + kullanıcı üst sınırı. Derin arama da gerçek yol erişimi, sürekli SOC veya farklı güzergâhlar üzerinde küresel optimum garantisi değildir.
- **Karşılaştırma tablosu:** durak sayısı, süre, DC şarj süresi, mesafe, varış SOC, enerji, maliyet ve yol kontrolü. Mobilde yatay kaydırın. Aynı ŞRJ sırası ve ayrılış SOC hedefleri varsa iki stratejinin aynı planı bulduğu açıklanır. Aynı durak sayısı tek başına aynı plan demek değildir.
- Yol doğrulaması her benzersiz plan için ayrı saklanır (oturum içi). Aynı istasyon sırası ve SOC hedefi ortaksa aynı doğrulama kullanılır. Başka plana geçince doğrulanmış süreler kaybolmaz. Başlık, karşılaştırma ve detaylar aynı yol kontrolü sonucunu gösterir. Ön plan ile yol kontrollü süreler aynı temelde değildir; zaman farkı yalnızca ikisi de aynı durumdaysa gösterilir. Yol kontrolü başarısız plan navigasyona aktarılmaz. Rota, enerji, istasyon veya optimizasyon ayarı değiştiğinde bütün planlar ve doğrulamalar silinir.
- Yeni optimizasyon EPDK'ya veya HeiGIT'e istek göndermez. Yalnızca kullanıcının açıkça seçtiği yol doğrulaması bir ek rota isteği kullanır. Firebase ve otomasyon aynı kalır.

## 1. Kurulum

Bu paket v0.22.1i üzerine güncellemedir. Önce araç JSON ve EPVYS yedeklerini alın. ZIP içindeki dosyaları mevcut GitHub Pages deponuza, aynı dosya yollarıyla kopyalayın. Önceki sürümlerdeki diğer dosyaları silmeyin. GitHub Pages dağıtımı tamamlanınca Ctrl+F5 ile yenileyin; iPhone'da PWA'yı kapatıp açın. Alt bilgide v0.22.2a görünmelidir. Yeni worker dosyası `sw.js` önbellek listesine eklendi.

Firebase yapılandırması, kullanıcı hesabı, güvenlik kuralları, mevcut EPDK otomasyonu, `EPDK_AUTO_ENABLED`, GitHub Secrets ve Variables aynen kalır. Yeni EPDK dosyası indirmek gerekmez. İstasyonlar mevcut EPVYS/Firebase kaydından okunur. Optimizasyon araç kayıtlarına veya Firebase'e yazmaz; servis kullanım kaydı mevcut API yönetimi mekanizmasını kullanır.

## 2. Uygulama içi kullanım

1. **Batarya & Şarj → Akıllı EV Rota Planlayıcı** bölümünü açın. Başlangıç ve varış adresini veya enlem,boylam koordinatını seçip Rota hesapla düğmesine basın.
2. Topoğrafya, meteoroloji ve enerji modeli bölümünde hareket tarihini/saatini, gerçek hareket SOC değerini, kullanılabilir kapasiteyi, referans tüketimi ve rezerv SOC'yi doğrulayın. Nominal kapasiteyi kullanılabilir kapasite ile karıştırmayın. Rota meteorolojisini alıp Enerji ve varış SOC hesapla düğmesine basın. Hava etkileri eksikse yalnızca açık onayla sıfır kabul edilir.
3. Yeni **Akıllı Şarj Durağı Optimizasyonu** bölümüne geçin. Varış hedefi SOC, şarj üst sınırı, asgari CCS gücü, tahmini araç DC gücü ve arama koridorunu seçin. Kötümser enerji senaryosu önerilen varsayılandır; normal senaryoya geçilebilir. Durak rezervi enerji ekranından alınır; en az %5 olmalıdır. Varış hedefi rezervden düşük olamaz.
4. İsteğe bağlı olarak Şarj eğrisi, sapma ve fiyat varsayımlarını açın. Kayıtlı tarifeleri kullanın; isterseniz açık manuel tek fiyat veya yedek fiyat seçerek TL/kWh girin. Eşleşmeyen fiyat sıfır sayılmaz.
5. **Şarj duraklarını optimize et** düğmesine basın. En hızlı ve en az durak seçenekleri arasında geçiş yapın. İki yöntem aynı sonucu bulabilir. Şarj gerekmiyorsa durak eklenmez. Uygun plan bulunamazsa hareket SOC, koridor, şarj üst sınırı, güç filtresi ve alternatif rota gözden geçirilmelidir; rezervi gereksiz azaltmayın.
6. Durak kartlarında ŞRJ numarası, isim, marka, adres, nominal CCS gücü, varış ve ayrılış SOC, enerji, tahmini şarj süresi, önceki noktadan mesafe, tahmini varış ve ayrılış saatleri gösterilir. Haritada önerilen duraklar mavi görünür. İlk rota çizgisinin üzerinde detour/sapma henüz çizilmez.
7. **Duraklı rotayı yol servisi ile doğrula** düğmesine basın. Bu, başlangıç + seçilen şarj durakları + varış koordinatlarını mevcut HeiGIT ORS API anahtarı ile tek bir ek çok noktalı rota isteği olarak gönderir. Yol mesafesi, süre, rakım ve her durak için SOC tekrar hesaplanır. Başarılıysa harita gerçek yol servisi geometrisini gösterir. Şarj hedefleri korunur, süre ve alınacak enerji gerçek yol tahminine göre tekrar hesaplanır. Yol kontrolünde SOC yetersizse ön plan kullanılmamalıdır ve duraklı navigasyon aktarımı engellenir. Başka plan seçin veya yeniden hesaplayın. Otomatik alternatif yol yeniden araması yapılmaz.
8. Durakları işletmeci uygulamasından teyit edin: cihaz yeri, erişim/yol yönü, çalışma saatleri, arıza, canlı müsaitlik, güç paylaşımı ve ücret. Doğrulanmış plan en fazla üç durakla Google Maps'e aktarılabilir (mobil tarayıcı uyumu için). Daha uzun planlarda her istasyonun ayrı konum bağlantısı vardır. Google Maps kendi rotasını yeniden hesaplayabilir. Seyir halinde plan ekranını kullanmayın.

## 3. Varsayılanlar (kullanıcı tarafından değiştirilebilir)

| Parametre | Varsayılan | Açıklama |
|---|---:|---|
| Varış SOC hedefi | %20 | Varsa araç profilinin tercih edilen alt SOC değeri |
| Durak SOC rezervi | Enerji ekranından | En az %5; mevcut ayar çoğunlukla %15 |
| Şarj üst SOC sınırı | %80 | Varsa profilin tercih edilen üst SOC değeri; hareket SOC'sini düşürmez |
| Asgari CCS soket gücü | 50 kW | 120/180 kW gibi değerlerle değiştirilebilir |
| Araç tahmini DC güç sınırı | 180 kW | Ölçülmüş veya resmî olarak teyit edilmiş kapasite/güç iddiası değildir |
| Güç gerçekleşme oranı | %85 | Şarj sıcaklığı, güç paylaşımı ve benzeri kayıplar için tek tahmini çarpan |
| DC verimi | %96 | Varsa profil ayarından alınır |
| Durak işlem süresi | 6 dk | Bağlantı/ayrılma/işlem; sıra veya gerçek mola süreleri dahil değil |
| Koridor | 5 km | Rota geometrisine kuş uçuşu mesafe, gerçek yol sapması değil |
| Sapma çarpanı | 1,5 | Her yönde kuş uçuşu × çarpan + 0,25 km |
| Sapma hızı | 35 km/sa | Tahmini, yol doğrulamasına kadar |
| Enerji senaryosu | Kötümser | Enerji ekranındaki belirsizlik payı kullanılır |
| Fiyat | Kayıtlı tarifeler | Tarih/saat/nominal güç/sağlayıcı/istisna eşleşmesi; açık manuel seçenek; canlı fiyat veya fiyat optimizasyonu değil |

Şarj eğrisi, araç üst gücüne göre SOC dilimleri: %0–10 = %55; %10–30 = %90; %30–50 = %100; %50–60 = %80; %60–70 = %65; %70–80 = %48; %80–90 = %30; %90–100 = %16. Her dilimde istasyon nominal gücü ile araç sınırının küçüğü, gerçekleşme oranı ve DC verimi uygulanır. Bu eğri gerçek T10X şarj kayıtlarından kalibre edilmiş değildir; v0.22.3 için ayrı geliştirme konusu. Güç gerçekleşme oranını ve araç DC üst gücünü özellikle soğuk batarya veya paylaşılan güç durumunda ihtiyatlı girin.

## 4. Hesap ve veri güvenliği

- Enerji profili mevcut topoğrafya, meteoroloji, kütle, referans tüketim ve senaryo katsayılarına dayanır. Hesapta her segmentin pozitif net tüketimi kullanılır; net negatif segmentlerin batarya doluluğunu artırıcı etkisi planlamaya katılmaz. Böylece SOC kontrolü daha ihtiyatlıdır fakat kalibre edilmiş menzil garantisi değildir.
- Adaylar yalnızca aktif, halka açık EPDK REST kayıtlarından gelir. Aynı soketin DC + CCS (DC_CCS / DC_CCS2) + asgari güç kriterlerini sağlaması şarttır. Konum incelemesindeki resmî koordinatlar, özel/pasif istasyonlar, OCM/Geoapify/HeiGIT tahminleri ve sorunlu soketler otomatik aday değildir. EPDK kaydı üzerindeki kullanıcı teyitli manuel koordinat kabul edilir. Resmî koordinat saha erişimi garantisi değildir.
- Rota üzerinde ilerleyen adaylar arasındaki graf, her durağa varış SOC ve şarj sonrası SOC hedefini hesaplar. Hedefler 5 puanlık basamaklar ve seçilmiş üst sınırdır. İlk kalkış, son varış ve her ara durak rezervi hesapta korunur. Şarj süresi dilim bazlı güç eğrisinden bulunur. En hızlı mod toplam tahmini sürüş + şarj + işlem süresini; en az durak modu önce durak adedini, sonra süreyi değerlendirir. En çok 20 durak. Hızlı aramada en fazla 320 aday; daha yoğun koridorlarda 80 mesafe diliminden yakın, hızlı ve uç konumlu adaylar tutulur. Derin arama örnekleme yapmaz. Sabit durak sayısı, istasyon ve ayrılış SOC durumları dinamik programlama ile değerlendirilir; daha büyük durak sayıları yalnızca iyimser süre alt sınırı mevcut en hızlı sonucu geçemeyecekse veya ulaşılabilir durum kalmamışsa elenir. Sonuç tüm olası istasyonlar, şarj yüzdeleri ve farklı güzergâhlar üzerinde küresel optimum garantisi değildir.
- Kuş uçuşu koridor planı gerçek sürüş yönünü veya yol bağlantılarını bilmiyor. Ön planın sapma enerjisi güzergâhın tahmini tüketimine göre modellenir. ORS doğrulaması, dönen waypoint/segment geometrisini ve rakımı kullanır; waypoint'in 300 m'den uzağa eşlenmesini kabul etmez. Otoyol yönü ve tesise gerçek giriş yine kullanıcı tarafından doğrulanmalıdır. Yol servisi alternatif yol seçebileceğinden doğrulama sonrası mesafe farkı tek tek sapmaların ölçümü değil, ilk rotaya göre toplam farktır.
- Yalnız eski yöntem açıkça seçildiğinde duraklı yol kontrolünde ilk rota üzerindeki en yakın geçerli hava örnekleri (en fazla 35 km mesafe) yeniden kullanılır. v0.22.6 varsayılan dinamik kontrolünde şarj molalarına göre saatlik tahminler yeniden eşleştirilir. Eksik hava varsayımı açıkça kabul edilmediyse yetersiz kapsamda kontrol durur. Canlı trafik, gerçek hız, kuyruk, dinlenme süresi, tarife, doluluk, yol erişim kısıtları ve batarya sıcaklığı tahmini değildir.
- Rota, enerji girdisi, istasyon verisi veya optimizasyon ayarı değişince önceki plan ve navigasyon bağlantısı geçersiz olur; yeniden hesap gerekir. Oturumu kapatınca plan silinir. Optimizasyon için EPDK'ya yeni istek gönderilmez. Yalnızca açıkça istenen yol doğrulamasında ORS isteği yapılır. Koordinatlar yol sağlayıcısıyla paylaşılır; SOC, fiyat ve kişisel araç kayıtları gönderilmez.

## 5. Test ve saha kabulü

23 JavaScript test dosyası gerçek EPDK JSON ve önceki EPVYS yedeğiyle çalıştırıldı. Yeni testler sabit durak sayısı sonuçlarını küçük graf üzerinde bağımsız tüm kombinasyon taramasıyla karşılaştırır; 528 sentetik adayın derin aramada tamamının kullanıldığını, hızlı aramanın örnekleme yaptığını ve farklı amaçların farklı sonuçlar üretebildiğini doğrular. Gerçek EPDK kayıtlarıyla 668 adaylı sentetik güzergâh testinde derin arama 668 adayı değerlendirdi; üç, dört ve beş durak seçenekleri elde edildi. Bu test kullanıcı güzergâhı veya gerçek yol servisi rotası değildir.

Chromium testinde gerçek rota paneli ve gerçek Blob Web Worker (aynı JS kaynakları birleştirilerek) kullanıldı. Canlı URL yüklemesi ortam tarafından engellendi; ORS, istasyon verisi ve harita bileşeni taklit edildi. Derin arama, karşılaştırma, ortak doğrulama, doğrulamanın planlar arasında korunması, 390 px görünüm, uygun plan yok, eski planın geçersizleşmesi ve oturum kapatma kontrolleri yapıldı. Gerçek GitHub Pages worker dosyası yüklemesi, Safari/iPhone, canlı Firebase ve HeiGIT henüz saha kabul testine tabidir. Derin aramanın gerçek cihazdaki süresi aday yoğunluğuna ve işlemciye bağlıdır.

ORS çok noktalı GeoJSON yanıt formatı: https://github.com/GIScience/openrouteservice/blob/main/docs/api-reference/endpoints/directions/requests-and-return-types.md . `instructions:true` ile `segments` ve `way_points` kullanılır.
