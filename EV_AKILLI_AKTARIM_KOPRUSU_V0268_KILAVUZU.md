# TOSUN v0.26.8 – Akıllı Navigasyon Aktarım Köprüsü, EV Optimizasyonu ve Cihaz Konumu

## 1. Güncelleme

v0.26.7 üzerine tam statik uygulama paketi. Firebase şeması, güvenlik kuralları ve araç kayıtları değişmedi. Kendi firebase-config.js dosyanız farklıysa koruyun. GitHub Pages içeriğini güncelleyip uygulamayı yeniden açın. PWA önbelleği yalnız kendi kapsamındaki statik kabuk için v0.26.8 olarak güncellenir. Site verisini silmek gerekli değildir; tarayıcıda saklanan API anahtarını silmemek için özellikle bundan kaçının.

## 2. Cihaz konumu

Yolculuk haritası ve EPDK Şarj İstasyonları Merkezi üzerinde ayrı **Konumumu göster** ve **Konumu kapat** düğmeleri var. Harita açık değilse düğme haritayı açar. Kullanıcı işlemiyle tarayıcının konum izni istenir; mavi cihaz işaretçisi ve bildirilen yaklaşık doğruluk metre olarak gösterilir. İlk konumda harita merkezlenir, sonraki konumlar cihaz işaretçisini günceller. Rota başlangıcı, mevcut güzergâh ve istasyon yakınlık filtresi değişmez. Konumu kapatma, harita kapanışı ve oturum kapanışı takibi durdurur ve işaretçiyi siler. Konum kaydı Firebase'e veya yerel depoya yazılmaz. Harita görüntüleme karoları normal ağ isteklerini kullanır.

HTTPS ve cihaz/tarayıcı izinleri gereklidir. iPhone'da Konum Servisleri ve Safari/site konum iznini kontrol edin. PWA için uygulamayı tamamen kapatıp açın; gerekirse Safari üzerinden HTTPS adresinde deneyin. Cihaz konumu, aracın uzaktan telemetri konumu değildir. GPS cihazda doğrulanmadı; otomatik test sahte konum servisi kullanır. Konum doğruluğu sayısal olarak gösterilir, işaretçi çevresindeki halka sabit görsel vurgudur, ölçekli doğruluk çemberi değildir.

## 3. Optimizasyon

Standart ve gelişmiş modda aynı ayar: Hızlı, Akıllı (varsayılan), Derin. Hızlı önceki ilk uygulanabilir koridor davranışını sürdürür. Akıllı otomatik adaptif koridorun tamamını (20 km; sıkı modda 10 km) başlangıçtan arar, yoğun alanlarda en fazla temsilî 320 aday ve zorunlu duraklar kullanılır. Derin aynı alanın tüm uygun adaylarını örnekleme olmadan arar. Sabit koridor tercihi aynen korunur. Ön arama yerel Worker'da yapılır. Dinamik nihai kontrol, adaptif modda Hızlı/Akıllı için en fazla 5 farklı gerçek durak dizisi ve 2 yerel yeniden arama; Derin için en fazla 8 ve 3. Hızlı ilk yeterli sonuçta durabilir. Akıllı/Derin şarjlı uygun plan bulunsa da alternatifleri arar. Sıkı güzergâh modunda en fazla bir aday. Kota/ağ hatalarında durur ve varsa doğrulanmış aday korunur. Bunlar API HTTP çağrısı toplamı değil, gerçek yol aday sınırlarıdır. Şarj eğrisi, araç gücü, rezerv, EPDK filtreleri, azami ilave yol, meteoroloji ve tarifeler uygulanır. Küresel optimum garanti edilmez; bütün istasyonların gerçek erişim yolları sorgulanmaz.

Tercih edilen şarj istasyonuna varış SOC alt/üst değerleri varsayılan %15–20, ayarlanabilir. İki alan boş bırakılırsa tercih kapalı. Asgari rezerv bu tercihten ayrı ve zorunlu. Rezerv %20 üstündeyse tercih bandı efektif olarak rezervin altına inmez. Tolerans yalnız nihai varış için geçerlidir (varsayılan ±5 yüzde puan, mevcut 0–10 aralığı). Tercih edilen istasyon varış aralığı nihai doğrulanmış adaylarda %1 puan sapma başına 0,15 dk (toplam en fazla 3 dk) yumuşak ağırlık verir; süre/dengeli ve eşdeğer maliyetli adayların sıralamasını etkiler. Gerçek süreyi değiştirmez, rezervi gevşetmez, maliyet stratejisinin birincil ücret kriterini değiştirmez. Yerel ön aday üretimi mevcut şarj modeli/stratejiye dayanır. Model tahminidir, istasyon doluluğu veya şarj gücü garantisi değildir.

## 4. Bağımsız aktarım köprüsü

TomTom için doğrudan ihracat ve arşiv kısıtlaması devam eder. TomTom geometrisi, trafik, otomatik durakları veya onlardan türetilen teknik geçişler başka servise gönderilmez. Bu, TomTom lisansının kesin yasak olduğu anlamına gelmez; yazılı izin teyidi bekleniyor. Köprü, kullanıcının kendi veya bağımsız kaynaktan doğruladığı noktalar ve EPDK kayıtlarıyla ayrı bir plan oluşturur. TomTom arama seçiliyken şarj dışı koordinatlar boş açılır; başka arama seçiliyken mevcut taslak değerleri düzenlenebilir, bağımsız kaynaklı olduğu açıkça teyit edilmelidir. Mevcut kullanıcı tarafından tanımlanmış zorunlu EPDK durakları, molalar ve politikalar korunur; ayrıca bağımsız EPDK aramasıyla sıra belirleyip şarj durağı eklenebilir. Otomatik TomTom şarj önerileri kopyalanmaz. Ana plan yerinde kalır; köprüde ayrı bir referans özeti ve hesap sonuçları gösterilir.

1. TomTom ile planlayın; standart modda hareket SOC teyidi yapın.
2. Ortak Navigasyon Merkezi > Bağımsız aktarım köprüsü (veya yolculuk akışı / harita aktarımı kısayolu).
3. HeiGIT, OSRM veya her ikisini seçin. HeiGIT için anahtar gereklidir. OSRM rakım için Open-Meteo hassas profil kullanır. İsterseniz EPDK kataloğundan zorunlu şarj ekleyin.
4. Kullanıcı noktalarının bağımsız kaynaklı olduğunu doğrulayın; Bağımsız planı oluştur ve doğrula.
5. Ayrı yol, rakım, ilk meteoroloji, yerel EV optimizasyonu, gerçek duraklı yol ve saatlik meteoroloji ile SOC ve azami sapma kontrolü tamamlanır. Tam dinamik kapsam ve kararlı sonuç olmadan bağlantı yok. Her sağlayıcı kendi aday bütçesinde çalışır. Otomatik mod başarılı sonuçları stratejiye göre karşılaştırır. Kaynak/girdi değişikliği, oturum kapanması ve 15 dk sonrasında aktarım geçersizleşir.
6. Google, Apple, Yandex bağlantıları; GEZ/Togg manuel sıralı koordinatlar; GPX/GeoJSON/JSON yalnız bağımsız doğrulanmış rota için kullanılır. Teknik geçişler isteğe bağlı olarak bağımsız rotanın uzun etaplarında 1/3 ve 2/3 civarındaki mevcut geometri noktalarından örneklenir. Kavşak bazında kanıtlanmış optimum sabitleme değildir; dış uygulama kendi yolunu hesaplar. Çok durak sınırında etap bağlantıları sunulur. GEZ doğrudan rota API'si değildir. Dosyalar TOSUN plan geometrisini içerir, alıcı uygulamanın aynı geometriyi navigasyon olarak kullanması garanti edilmez.

## 5. Kabul testi

- v0.26.8 görünümü, önceki kayıt ve API anahtarları korunuyor.
- Her iki haritada Konumumu göster: izin, mavi işaretçi, doğruluk ve kapatma. Rota ve filtrelerin değişmediğini kontrol edin.
- Aynı güzergâhı hızlı/akıllı/derin modlarla deneyin; sonuç, koridor ve sorgu sayısını karşılaştırın.
- Rezerv ile istasyon tercih aralığını ayrı değiştirin. %45 hedef, ±5 tolerans örneğinde alt sınır rezervden düşük olamaz.
- TomTom'da doğrudan aktarım kısıtlı kalmalı. Köprü ile bağımsız rota alınmalı, ana plan kaybolmamalı.
- İptal, yanlış istasyon, koordinat teyidi yok, kota veya eksik hava durumunda hatalı aktarım açılmamalı.
- Google Maps, Apple, Yandex ve GEZ'de zorunlu durakları ve yolu kontrol edin. Teknik geçişlerin mola olmadığını unutmayın.

## 6. Test durumu

95/95 Node model/regresyon testi başarılı. Yeni 4 test geniş koridor, tercih SOC/rezerv, bağımsız kaynak kontrolü, simüle GPS takibi/izin/kapatma davranışını kapsar. Sentetik HeiGIT köprü tarayıcı senaryosu gerçek Worker ve dinamik hava/SOC motorunu çalıştırarak geçti. Eski aktarım penceresi regresyonu da geçti. Gerçek TomTom/HeiGIT/OSRM hesabı, telefon GPS'i, MapLibre/WebGL, navigasyon uygulamalarındaki gerçek sürüş yolu ve Firebase kişisel verileri ile canlı kabul testleri yapılmadı. OSRM köprüsü kodda mevcut; bu sürümün yeni köprü tarayıcı testi HeiGIT dalını kapsadı. TomTom izin cevabı sonrası doğrudan aktarım ve TomTom geometrik rota sadakati ayrıca değerlendirilmelidir.
