# TOSUN v0.22.2 — Akıllı Şarj Durağı Optimizasyonu

## 1. Kurulum

Bu paket v0.22.1i üzerine güncellemedir. Önce araç JSON ve EPVYS yedeklerini alın. ZIP içindeki dosyaları mevcut GitHub Pages deponuza, aynı dosya yollarıyla kopyalayın. Önceki sürümlerdeki diğer dosyaları silmeyin. GitHub Pages dağıtımı tamamlanınca Ctrl+F5 ile yenileyin; iPhone'da PWA'yı kapatıp açın. Alt bilgide v0.22.2 görünmelidir. Yeni JS ve CSS dosyaları `sw.js` önbellek listesine eklendi.

Firebase yapılandırması, kullanıcı hesabı, güvenlik kuralları, mevcut EPDK otomasyonu, `EPDK_AUTO_ENABLED`, GitHub Secrets ve Variables aynen kalır. Yeni EPDK dosyası indirmek gerekmez. İstasyonlar mevcut EPVYS/Firebase kaydından okunur. Optimizasyon araç kayıtlarına veya Firebase'e yazmaz; servis kullanım kaydı mevcut API yönetimi mekanizmasını kullanır.

## 2. Uygulama içi kullanım

1. **Batarya & Şarj → Akıllı EV Rota Planlayıcı** bölümünü açın. Başlangıç ve varış adresini veya enlem,boylam koordinatını seçip Rota hesapla düğmesine basın.
2. Topoğrafya, meteoroloji ve enerji modeli bölümünde hareket tarihini/saatini, gerçek hareket SOC değerini, kullanılabilir kapasiteyi, referans tüketimi ve rezerv SOC'yi doğrulayın. Nominal kapasiteyi kullanılabilir kapasite ile karıştırmayın. Rota meteorolojisini alıp Enerji ve varış SOC hesapla düğmesine basın. Hava etkileri eksikse yalnızca açık onayla sıfır kabul edilir.
3. Yeni **Akıllı Şarj Durağı Optimizasyonu** bölümüne geçin. Varış hedefi SOC, şarj üst sınırı, asgari CCS gücü, tahmini araç DC gücü ve arama koridorunu seçin. Kötümser enerji senaryosu önerilen varsayılandır; normal senaryoya geçilebilir. Durak rezervi enerji ekranından alınır; en az %5 olmalıdır. Varış hedefi rezervden düşük olamaz.
4. İsteğe bağlı olarak Şarj eğrisi, sapma ve fiyat varsayımlarını açın. Tek tarife biliniyorsa TL/kWh yazın; bilinmiyorsa boş bırakın. Fiyat boşken sonuçta maliyet bilinmiyor olarak gösterilir.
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
| Fiyat | Boş | Elle girilen tek tarife; canlı fiyat veya fiyat optimizasyonu değil |

Şarj eğrisi, araç üst gücüne göre SOC dilimleri: %0–10 = %55; %10–30 = %90; %30–50 = %100; %50–60 = %80; %60–70 = %65; %70–80 = %48; %80–90 = %30; %90–100 = %16. Her dilimde istasyon nominal gücü ile araç sınırının küçüğü, gerçekleşme oranı ve DC verimi uygulanır. Bu eğri gerçek T10X şarj kayıtlarından kalibre edilmiş değildir; v0.22.3 için ayrı geliştirme konusu. Güç gerçekleşme oranını ve araç DC üst gücünü özellikle soğuk batarya veya paylaşılan güç durumunda ihtiyatlı girin.

## 4. Hesap ve veri güvenliği

- Enerji profili mevcut topoğrafya, meteoroloji, kütle, referans tüketim ve senaryo katsayılarına dayanır. Hesapta her segmentin pozitif net tüketimi kullanılır; net negatif segmentlerin batarya doluluğunu artırıcı etkisi planlamaya katılmaz. Böylece SOC kontrolü daha ihtiyatlıdır fakat kalibre edilmiş menzil garantisi değildir.
- Adaylar yalnızca aktif, halka açık EPDK REST kayıtlarından gelir. Aynı soketin DC + CCS (DC_CCS / DC_CCS2) + asgari güç kriterlerini sağlaması şarttır. Konum incelemesindeki resmî koordinatlar, özel/pasif istasyonlar, OCM/Geoapify/HeiGIT tahminleri ve sorunlu soketler otomatik aday değildir. EPDK kaydı üzerindeki kullanıcı teyitli manuel koordinat kabul edilir. Resmî koordinat saha erişimi garantisi değildir.
- Rota üzerinde ilerleyen adaylar arasındaki graf, her durağa varış SOC ve şarj sonrası SOC hedefini hesaplar. Hedefler 5 puanlık basamaklar ve seçilmiş üst sınırdır. İlk kalkış, son varış ve her ara durak rezervi hesapta korunur. Şarj süresi dilim bazlı güç eğrisinden bulunur. En hızlı mod toplam tahmini sürüş + şarj + işlem süresini; en az durak modu önce durak adedini, sonra süreyi değerlendirir. En çok 20 durak. En fazla 320 aday; daha yoğun koridorlarda 80 mesafe diliminden yakın, hızlı ve uç konumlu adaylar tutulur. Sonuç tüm olası istasyonlar, şarj yüzdeleri ve farklı güzergâhlar üzerinde küresel optimum garantisi değildir.
- Kuş uçuşu koridor planı gerçek sürüş yönünü veya yol bağlantılarını bilmiyor. Ön planın sapma enerjisi güzergâhın tahmini tüketimine göre modellenir. ORS doğrulaması, dönen waypoint/segment geometrisini ve rakımı kullanır; waypoint'in 300 m'den uzağa eşlenmesini kabul etmez. Otoyol yönü ve tesise gerçek giriş yine kullanıcı tarafından doğrulanmalıdır. Yol servisi alternatif yol seçebileceğinden doğrulama sonrası mesafe farkı tek tek sapmaların ölçümü değil, ilk rotaya göre toplam farktır.
- Duraklı yol kontrolünde ilk rota üzerindeki en yakın geçerli hava örnekleri (en fazla 35 km mesafe) yeniden kullanılır. Hava saatleri şarj molalarına göre yeniden sorgulanmaz. Eksik hava varsayımı açıkça kabul edilmediyse yetersiz kapsamda kontrol durur. Canlı trafik, gerçek hız, kuyruk, dinlenme süresi, tarife, doluluk, yol erişim kısıtları ve batarya sıcaklığı tahmini değildir.
- Rota, enerji girdisi, istasyon verisi veya optimizasyon ayarı değişince önceki plan ve navigasyon bağlantısı geçersiz olur; yeniden hesap gerekir. Oturumu kapatınca plan silinir. Optimizasyon için EPDK'ya yeni istek gönderilmez. Yalnızca açıkça istenen yol doğrulamasında ORS isteği yapılır. Koordinatlar yol sağlayıcısıyla paylaşılır; SOC, fiyat ve kişisel araç kayıtları gönderilmez.

## 5. Test ve saha kabulü

22 JavaScript test dosyası başarıyla çalıştı. Gerçek EPDK JSON ve önceki EPVYS yedeği kullanıldı; 17.295 istasyon / 50.709 soket, önceki aktarım/otomasyon ve kalite testleri korunuyor. Gerçek EPDK istasyonlarıyla test geometrisi üzerinde optimizasyon da yapıldı; bu geometri gerçek yol servisi rotası değildir. Sentetik testlerde rezerv, doğrudan varış, çok durak, güç eğrisi, aynı soket kriteri, veri dışlama, fiyat, alternatif amaç, enerji dengesi, yoğun aday sayısı, yol segmentleri, 300 m eşleme, yetersiz SOC ve hava kapsamı kontrol edildi.

Chromium'da gerçek uygulama rota paneli ve yeni model ile taklit ORS/istasyon/harita bileşenleri kullanıldı: rota, enerji, durak seçimi, yol doğrulama, harita işaretleri, navigasyon, alternatif, uygun plan yok ve oturum kapatma akışları başarılı. 390 px mobil panel taşma testi geçti. Canlı HeiGIT, meteoroloji, Firebase, harita karoları ve gerçek araç şarj süresi bu ortamda test edilmedi. GitHub Pages'te Ankara–Antalya veya Ankara–İstanbul gibi bildiğiniz bir yol üzerinde küçük bir kabul testi yapın; hareket SOC'sini doğrulayın ve her durakta işletmeci verisini kontrol edin.

ORS çok noktalı GeoJSON yanıt formatı: https://github.com/GIScience/openrouteservice/blob/main/docs/api-reference/endpoints/directions/requests-and-return-types.md . `instructions:true` ile `segments` ve `way_points` kullanılır.
