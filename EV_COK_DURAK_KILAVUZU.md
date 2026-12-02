> **v0.22.3b1 güncellemesi:** Hesaplanan etaptan DC istasyonu seçimi ve Google Maps tam rota aktarımı için `EV_GUZERGAH_DC_KILAVUZU.md` kılavuzuna bakın. Aşağıdaki kurulum/aktarımı anlatan v0.22.3b metni yeni sürümde bu kılavuzla birlikte değerlendirilmelidir.

# TOSUN v0.22.3b — Çok duraklı rota planlama

## Kurulum

Bu bir fark paketidir; v0.22.3a üzerine ZIP içeriğini mevcut GitHub deposunun aynı yollarına yükleyin. `tests/` altındaki yeni test dosyasını da kendi klasörüne koyun. Araç ve EPVYS yedeklerini saklayın. GitHub Pages dağıtımı bittikten sonra sayfayı Ctrl+F5 ile yenileyin ve alt bilgide v0.22.3b sürümünü görün. Service Worker önbelleği yeni sürüm adını kullanır. Firebase yapılandırması, güvenlik kuralları, EPDK otomatik güncellemesi, API anahtarları ve kişisel veri şeması değişmedi. HGM/TomTom hesabı gerekmez. Yeni servis satın alınmaz.

## Kullanım

1. Akıllı EV Rota Planlayıcı bölümünde başlangıç adresini arayın veya enlem, boylam girip seçin.
2. **+ Ara durak ekle** ile en fazla 10 manuel ara nokta ekleyin. Bu uygulama sınırıdır, servis kotası değildir. Durak türünü seçin:
   - **Geçiş noktası:** Bu noktadan geçilir, bekleme süresi sıfırdır.
   - **Ziyaret / mola:** Noktaya uğranır ve 0–1440 dk arasında tam dakika cinsinden bekleme eklenir. Varsayılan süre 30 dk.
   - **Zorunlu DC şarj:** Yüklenmiş EPDK REST/Firebase verilerinden isim, işletmeci, adres veya ŞRJ numarası ile arayın; halka açık ve kalite kontrolünü geçmiş CCS soketli istasyonu seçin. İlk 50 eşleşme gösterilir. Optimizasyon, seçilen asgari CCS gücü ve SOC üst sınırını bu durağa da uygular. Seçilen zorunlu istasyonda pozitif enerji alınması gerekir. AC şarj ya da manuel sabit kWh/SOC hedefi bu sürümde tanımlanmaz. Durak süresi, optimizasyonun hesapladığı SOC hedefi ile belirlenir.
3. Yukarı/Aşağı düğmeleriyle durakların sırasını değiştirin; Sil ile kaldırın. Türü değiştirirseniz noktayı yeniden seçin.
4. Varış noktasını seçin ve **Rota hesapla**. HeiGIT, başlangıç + bütün ara duraklar + varış dizisini tek POST isteği ile alır. Her etap için mesafe ve sürüş süresi gösterilir. Toplam sürüş süresi ile ziyaret molaları ayrı hesaplanır. Haritayı açarak noktaları inceleyin. Yakın/aynı ardışık noktalar servis tarafından tek noktaya eşlenirse hata gösterilir; noktaları kontrol edin.
5. Topoğrafya ve meteoroloji bölümünde hareket zamanını ve SOC/kapasiteyi kontrol edin. Kişisel referansı uygularsanız enerji hesabında korunur. Meteorolojiyi alıp enerji tahminini yapın. Planlı ziyaret süreleri meteoroloji geçiş saatlerine eklenir; ilk tahminde şarj molaları dahil değildir; v0.22.6 seçili planın dinamik yol kontrolünde bunları da hesaba katar.
6. Hızlı veya derin şarj optimizasyonunu çalıştırın. Zorunlu CCS duraklarına ek olarak gereken otomatik CCS durakları seçilir. Durak sayısı karşılaştırmasında yalnızca şarj durakları sayılır; ziyaret/geçiş noktaları her planda aynıdır. Tüm etaplarda SOC rezervi ve varış hedefi korunmaya çalışılır. Zorunlu istasyon erişilemezse, asgari güç koşulu sağlanmazsa veya seçilen şarj üst sınırı nedeniyle pozitif şarj mümkün değilse açık hata/uygunsuz plan gösterilir.
7. **Birleşik yolculuk sırası** bölümünde manuel ve otomatik noktaların birleşimini, tahmini varış/ayrılış ve SOC değerlerini kontrol edin. Duraklı rotayı yol servisi ile doğrulayın. Doğrulama isteğinde tüm ziyaret/geçiş ve şarj durakları aynı sırayla yer alır; zorunlu CCS noktasına iki kez uğranmaz. Gerçek yol geometrisi, etap süreleri ve SOC yeniden hesaplanır. Bir nokta 300 m'den daha uzağa eşlenirse veya etap/rezerv kontrolü başarısız olursa plan doğrulanmış sayılmaz.
8. **Google Maps'e aktar**: Tek bağlantıda başlangıç/varış ve en çok üç ara nokta (mobil tarayıcı uyumu için). Daha çok nokta varsa her etap için sırayla ayrı bağlantı üretilir; hiçbir durak sessizce atlanmaz. Harici uygulama kendi rotasını hesaplar, SOC ve mola süreleri aktarılmaz. Apple Maps bağlantısı yalnızca iki noktalı temel rotada sunulur. Şarjlı rota navigasyon bağlantısı ancak yol kontrolü başarılıysa (veya ek şarj durağı yoksa) gösterilir. İlk rota bağlantısı şarj optimizasyonu içermez.

## Hesaplama ve veri güvenliği

- HeiGIT yanıtındaki `way_points` indeksleri ve `segments` bilgileri kullanılır. Ayrı etapların mesafe/süre toplamları özetle karşılaştırılır. Rakım örnekleri ve şarj istasyonlarının rota üzerindeki ilerlemesi etap bazında belirlenir. Aynı istasyona gidiş/dönüş gibi farklı etaplarda tekrar rastlanırsa ayrı aday olabilir; şarj duraklarının kimliği geçiş konumuna göre ayrılır.
- Bütün rota için kesintisiz enerji/SOC hesabı vardır. Ziyarette SOC kendiliğinden sıfırlanmaz. Zorunlu CCS düğümü atlanamayan optimizasyon aşamasıdır; hızlı aday örneklemesi onu çıkarmaz. Ön planda zorunlu istasyona ilave sapma yazılmaz (ilk yol rotasına zaten dahildir).
- Toplam süre = sürüş + planlanan ziyaret + DC şarj + şarj işlem süresi. Dinlenme ve şarj süreleri çakıştırılmaz. Hareketsizken klima/batarya ısıtma tüketimi, şarj sırası ve canlı trafik dahil değildir. Rota üzerindeki sürüş hızı ve fiziksel enerji katsayıları yaklaşık modeldir; SOC tahmini menzil garantisi değildir. v0.22.6 varsayılan dinamik yol kontrolünde saatlik hava verisi yeni güzergâh için alınır ve şarj molalarıyla yeniden eşleştirilir. Eski örneklerin kullanıldığı yöntem ayrıca seçilebilir. Ayrıntılar: EV_DINAMIK_METEOROLOJI_KILAVUZU.md.
- Durakların eklenmesi/silinmesi/sırasının, konumun veya mola süresinin değişmesi önceki rota, hava, enerji, optimizasyon ve doğrulama sonuçlarını geçersiz kılar. EPDK verisi değişirse zorunlu istasyon yeniden seçilmelidir. Oturum kapatıldığında ara duraklar temizlenir. Bu aşamada yolculuk şablonları kalıcı olarak kaydedilmez; v0.22.4 aşamasında planlanan/gerçekleşen kayıtları tasarlanacak.
- En fazla 10 manuel ara durak ve en fazla 20 şarj durağı model sınırı korunur. SOC hedefleri 5 puanlık basamaklar halinde denenir. Hızlı/derin model garantileri önceki sürümle aynıdır; alternatif güzergâhlar ve sağlayıcı tarifeleri sonraki sürümlerdedir.

## Kabul testi

- Daha önce çalışan iki noktalı rotayı tekrar hesaplayın.
- Bir ziyaret (30 dk) ve bir geçiş noktası ekleyin. Etap sayısını, toplam süreyi ve harita noktalarını kontrol edin.
- Başlangıç SOC ve mesafeye uygun bir zorunlu DC istasyonu seçin. Optimizasyonda istasyonun zorunlu olduğunu, varsa ek otomatik şarjların doğru sırada eklendiğini kontrol edin.
- Yol doğrulaması sonrası bütün ara durakların korunduğunu ve varış SOC hedefini kontrol edin.
- Durağı yukarı/aşağı taşıyınca eski plan ve navigasyon bağlantılarının kalktığını görün. Dörtten fazla ara nokta içeren bir planda Google Maps etap bağlantılarının tüm sırayı koruduğunu kontrol edin.

Otomatik test: `node tests/ev-multi-waypoint.test.js`. 27 Node test dosyası (gerçek EPDK JSON'ı ile mevcut regresyonlar dahil) başarılı. Masaüstü 1440px ve mobil 390px Chromium testleri gerçek yerel optimizasyon Web Worker koduyla, taklit HeiGIT/EPDK yanıtları ve test giriş kapısıyla başarılı. Ortam normal tarayıcı ağ navigasyonunu engellediğinden tarayıcı testinde HTML/kod yerel olarak bellekte çalıştırıldı. Canlı HeiGIT, Firebase, GitHub Pages ve iPhone kabul testi kullanıcı ortamında yapılmalıdır.
