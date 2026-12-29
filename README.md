# TOSUN v0.56.6 — Tamamlanmış ve durdurulmuş kayıtları düzenleme

Bakım ve Sistem Yönetimi geçmişinde sonlandırılmış kayıtlar ayrıca düzenlenebilir; manuel Kaydet/İptal kullanılır. Orijinal işlem tarihleri, kimlik ve rehber sürümü korunur. Sonuç ve durum tutarlı kalır; eşzamanlı değişikliklerin üzerine sessizce yazılmaz.

Ayrıntılar: [BAKIM_KAYIT_DUZENLEME_V0566.md](BAKIM_KAYIT_DUZENLEME_V0566.md).

# TOSUN v0.56.5 — Tüm işlem kayıtlarını silme

Bakım ve Sistem Yönetimi'nde taslak, tamamlanmış ve durdurulmuş DTC/ECU/yazılım güncelleme kayıtları ayrı ayrı, onaylı silinebilir. Özet ve geçmiş kalan kayıtlara göre güncellenir; otomatik kayıt ve bulut eşitlemesi korunur.

Ayrıntılar: [BAKIM_KAYIT_SILME_V0565.md](BAKIM_KAYIT_SILME_V0565.md).

# TOSUN v0.56.4 — Bakım ve Sistem Yönetimi taslak silme

İşlem geçmişi ve açık taslak ekranından DTC, ECU veya yazılım güncelleme taslakları onayla silinebilir. Tamamlanmış ve durdurulmuş kayıtlar korunur; otomatik kayıt ve mevcut bulut eşitlemesi devam eder.

Ayrıntılar: [BAKIM_TASLAK_SILME_V0564.md](BAKIM_TASLAK_SILME_V0564.md).

# TOSUN v0.56.3 — DTC servis teyidi isteğe bağlı / Bakım ve Sistem Yönetimi v1.2

DTC kontrol listesinde servis teyidi artık zorunlu bir adım değildir. 16 kontrol adımı, resmî olmayan kaynak uyarısı, kritik uyarıda işlem durdurma, sıralı kontrol, çevrimdışı rehber korunur. Eski tamamlanmış kayıtlar değişmez; açık taslaklar v1.2 ile devam eder.

Ayrıntılar: [BAKIM_SISTEM_YONETIMI_V1_2.md](BAKIM_SISTEM_YONETIMI_V1_2.md).

# TOSUN v0.56.2 — Ayrıntılı DTC rehberi / Bakım ve Sistem Yönetimi v1.1

DTC kontrol listesi 17 ayrı adıma genişletildi. Menü geçişleri, düğmeler, onay ve son kontrol görünür. Kullanıcı deneyimi olarak etiketlenmiştir; üretici tarafından 2.2.0 sürümü için doğrulanmış değildir. Servis teyidi ve kritik uyarı engeli korunur. Çevrimdışı rehber güncellenmiştir. Eski v1.0 DTC kayıtları aynen korunur; yeni kayıtlar v1.1 kullanır.

Ayrıntılar: [BAKIM_SISTEM_YONETIMI_V1_1.md](BAKIM_SISTEM_YONETIMI_V1_1.md).

# TOSUN v0.56.1 — Bakım ve Sistem Yönetimi v1.0

**Bakım ve servis → Periyodik bakım → Bakım ve Sistem Yönetimi** bölümünü açın veya hızlı erişimde DTC/ECU arayın. Rehber, sürüm/kilometre, uyarı ve işlem sonucu ile taslak ve bitmiş kayıtları saklar. Yazılım güncelleme kaydı DTC/ECU sıfırlaması gerektirmez. Resmî ECU prosedürü ve doğrulanmamış DTC kullanıcı deneyimi ayrı gösterilir; DTC işlemi servis teyidi gerektirir.

İşlem kayıtları mevcut Firebase Realtime Database ve yerel JSON yedekleme akışına dahildir. Yeni Firebase kuralı gerekmez. Önceden çevrimiçi açılıp servis çalışanı kurulmuş uygulamada, giriş ekranındaki **Bakım / DTC ve ECU rehberi (çevrimdışı)** bağlantısı kişisel veriler olmadan rehberi açar. Kayıt yönetimi mevcut oturum güvenliğiyle korunur.

Kurulum, kaynaklar ve test kapsamı: [BAKIM_SISTEM_YONETIMI_V1_0.md](BAKIM_SISTEM_YONETIMI_V1_0.md).

# TOSUN v0.55.2 — Parkta SOC düşüşleri

Ana ekranda **Araç Durumunu Güncelle** ile kilometre ve SOC kaydetmeye devam edin. Belirli bir olayı izlemek için önce ve sonra aynı kilometrede SOC kaydı almak yeterli. **Parkta SOC düşüşleri** kısayolu ilgili filtreyi açar. Enerji → Sürüş ve SOC Kayıtları ekranında da aynı filtre bulunur.

Aynı kilometredeki ardışık iki geçerli gözlem arasında şarj veya kayıtlı sürüş bulunmuyorsa düşüş, başlangıç ve bitiş saatiyle SOC puanı olarak gösterilir. Kayıtlı şarjın saati veya süresi eksikse çakışan zaman dilimi ihtiyatla dışarıda kalır. Kayıt kapsamı gözlenen park aralıklarını belirler. Gözlemin nedeni bilinmiyorsa seçim alanını boş bırakabilirsiniz. Neden seçimi o iki okumaya bağlı saklanır.

Kapasite analizinde 3 puan ve üzeri düşüş veya nedeni girilmiş düşüş, seçilen ölçüm aralığına giriyorsa inceleme gerektirir. Bu durumda kayıt geçmişinden alınan kapasite önerisi bekletilir. Sayaç kWh değeri aynı kalır. TOSUN park için ölçülmemiş kWh üretmez.

Seyahat Asistanında son kayıtlı SOC ve saati görünür. **Son kayıtlı SOC’yi al** düğmesi yalnız hareket alanına aktarır ve hareket SOC’sini yeniden teyit etmenizi ister.

v0.55.1 üzerinde güncelleme paketindeki yedi dosyayı uygulama köküne birlikte kopyalayın ve uygulamayı yeniden açın.

# TOSUN v0.55.1 — Şarj durağı koordinatları

Akıllı EV Seyahat Asistanı → Ortak navigasyon merkezi → TomTom planındaki DC durak koordinatları bölümünden sıralı durakları açın. Enlem ve boylam, istasyonun güncel EPDK kaydından alınır. İstasyon kimliği ve zorunlu veya otomatik seçildiği bilgisi gösterilir. Koordinatlar tek tek seçilebilir. Kopyalama düğmesi uygun istasyonların listesini panoya alır.

Bağımsız aktarım köprüsü, taslaktaki zorunlu EPDK duraklarını devralır. Diğer DC duraklarını yeni HeiGIT veya OSRM yolu ve enerji hesabına göre seçer. Belirli bir istasyonu korumak için köprüde EPDK kimliğini arayın, sırasını seçin ve zorunlu şarj olarak ekleyin. Sonuçta iki planın farklı istasyonları veya değişen sırası gösterilir. TomTom yol geometrisi, teknik geçiş noktaları ve trafik verisi için pilot aktarım kısıtı sürer.

v0.55.0 üzerinde güncelleme paketindeki dosyaları uygulama köküne birlikte yükleyin ve uygulamayı yeniden açın.

# TOSUN v0.55.0 — Menü ve günlük kullanım

- **Diğer → Ayarlar** sayfasında araç tercihleri, servis bağlantıları, bulut ve veri yönetimi için dört açılır bölüm bulunur. Araç ayarları konuya göre gruplanır.
- **Enerji → Sürüş ve SOC Kayıtları** ekranı; sürüş, araç durumu ve AC/DC şarj kayıtlarını yeniden eskiye gösterir. Şarj satırında başlangıç ve bitiş saati, SOC, kilometre ve kayıtlı enerji görünür. Düzenle, mevcut şarj formunu açar. **Son şarjdan beri tüketim geçmişi** de bu ekrandadır.
- **Ana ekran → Dijital araç dosyam** bakım, muayene ve trafik sigortası durumlarını özetler. Ayrıntılı dosya Aracım menüsünden açılır.
- Ana ekran **Hızlı araç durumu** ile günlük km ve SOC kaydı alır. Açık bir eski sürüş varsa bitiş alanları gösterilir. Geçmiş sürüşler Sürüş ve SOC Kayıtları ekranında görünür.
- **Analizler → Menzil ve enerji dengesi** kişisel menzil, mevsim karşılaştırması ve enerji dengesi ayrıntılarını içerir.
- **Yolculuk → Akıllı EV Seyahat Asistanı** ekranında güzergâh girişleri, ara durak sırası ve harita kontrolleri aynı sütundadır. Adres arama servisi kendi açılır alanındadır. Ara duraklar daraltılabilir. Sayfanın sonundaki **Mesafeye göre şarj hesabı** kilometre ve tüketim elle girildiğinde hareket öncesi hedefi hesaplar.

v0.54.0 kullanıyorsanız JSON yedeği alın, güncelleme paketindeki dosyaları uygulama köküne birlikte kopyalayın ve uygulamayı yeniden açın.

# TOSUN v0.54.0 — Batarya kapasitesi ve şarj çevrimleri

v0.53.2 üzerinde Veri bölümünden JSON yedeği alın. Güncelleme paketindeki beş dosyayı uygulama köküne kopyalayın. Sekmeleri kapatıp uygulamayı yeniden açın.

## Çevrimler

Enerji → SOH Testleri → Kullanılabilir kapasite → Şarj çevrimleri ve ara okumalar bölümünden başlangıç şarjını, sonraki şarjı ve kullanılan sayaç okumasını inceleyin. Tarih ve saat Türkiye saatindedir. Kayıtlı süre yoksa şarj bitiş saati bilinmiyor olarak gösterilir. Sonraki şarjda saat eksikse, o günün gözlemleri belirsiz çevrime eklenmez. Şarj öncesi sayaç önceki çevrime, şarj bitiminden sonraki okumalar yeni çevrime aittir.

Kapasite hesaplamasında en az 30 puan SOC düşüşü aranır. Çevrim içinde 10 puan ve üzeri ara SOC farkları ayrıca denetlenir. Ara tahmin son çevrim değerinden %25 üzerinde ayrışırsa veya aynı kilometrede en az 3 SOC puanı değişimi görünürse çevrim inceleme için işaretlenir. Uygun kapasite aralığında ilgili işaret görüldüğünde geçmişten rota kapasitesi önerisi bekletilir. Başlangıç şarjı ile çevrim tahmini arasında %10 üzeri fark da gösterilir.

## Kapasite ve sağlık

Medyan ve ağırlıklı tahmin birlikte gösterilir. 50 SOC puanı ve üzeri aralıklar iki kat ağırlık alır. Medyandan %10 üzerinde ayrışan veya inceleme işaretli aralıklar yarım ağırlık alır. Aynı çevrimin 10–29 puanlık gözlemleri yalnızca yardımcı hesapta ve en çok bir kez kullanılır. Ortadaki %50 ölçüm, en az beş örnek varsa gözlenen dağılımı gösterir.

Batarya sağlığı alanına, belgenizde yer alıyorsa fabrika çıkışı **net kullanılabilir** kapasiteyi girin. Korunma tahmini, son 180 günün medyanını bu değerle karşılaştırır. Mevsim ve kilometre karşılaştırmasında aynı mevsime ait en az üçer ölçüm günü ve dönemlerin medyan kilometreleri arasında en az 10.000 km fark aranır. BMS/servis geçmişi kendi ölçümleriyle gösterilir.

## AC/DC karşılaştırması

Uyumlu verim yüzdesi, aynı çevrimin sayaç kapasitesi × şarj SOC artışı (puan) / şarj kWh hesabından elde edilir. En az üç uygun ayrı gün ve medyandan en fazla üç puan sapma varsa kullanıcı onaylı verim ayarı önerilir. Bu değer, şebeke ölçümü ve bağımsız batarya kapasitesi ile doğrulanabilir. Varsayılan kayıp hesabı, kayıtlı oturum enerjisine ayarlı verimi uygular. Ücret bilgisi varsa şarj bedelinin enerji oranına düşen kısmı yaklaşık kayıp bedeli olarak gösterilir.

# TOSUN v0.53.2 — Sürüş ve SOC kayıtları

Ana ekranda Araç Durumunu Güncelle bölümündeki **Sürüş ve SOC kayıtlarım** düğmesi geçmişi açar. Kayıt türüne göre filtreleyebilir, tarih veya kilometreyle arayabilirsiniz.

- Araç durumu kaydında tarih, saat, km, SOC ve dış sıcaklık düzenlenebilir.
- Sürüş / park kayıtlarında başlangıç ve bitiş değerleri, sürüş tüketimi ve dış sıcaklık düzenlenebilir. Başlangıcı bilinmeyen kayıtta bitiş bilgileri düzenlenebilir.
- Elle girilmiş sürüşlerde Düzenle, başlangıç ve bitiş SOC dahil kayıt formunu açar.
- Tam sürüşte mesafe km farkından hesaplanır. Bağlı SOC noktaları ve sürüş özeti aynı kayıtta güncellenir. Saat veya km değiştiğinde aynı kayda bağlı hızlı tüketim sayacı eşleşmesi de taşınır. En güncel durum kaydı düzeltilirse araç durum bilgileri de güncellenir.

v0.53.1 kullanıyorsanız JSON yedeği aldıktan sonra güncelleme ZIP dosyasındaki altı dosyayı uygulama köküne kopyalayın. Uygulama sekmelerini kapatıp tekrar açın.

# TOSUN v0.53.1 — Hızlı gözlemlerle kapasite takibi

v0.53.0 için önce Veri bölümünden JSON yedeği alın. Güncellemedeki dört dosyayı proje köküne birlikte yükleyin. Tüm sekmeleri kapatıp uygulamayı tekrar açın. Kayıtları silmeyin. Eski sürüme dönüş için v0.53.0 uygulama dosyalarını birlikte geri yükleyin.

## Günlük kullanım

Araç Durumunu Güncelle ekranında km, SOC ve varsa son şarjdan beri ortalamayı birlikte kaydedin. Sıcaklık isteğe bağlıdır. Sürüş başlatmak gerekmez. Şarj kayıtlarına tarih, saat, süre, km, SOC ve alınan kWh değerlerini ekleyin. Analizler bölümünde yalnızca kayıtların eksiksiz olduğu ve sayacın her şarjda sıfırlandığı dönemi teyit edin.

## Enerji → SOH Testleri

Tüm gözlemler ve menzil aralıkları ana ekrandaki yöntemle sayılır. Tüketimle eşleşme aynı zaman ve kilometredeki geçerli okumayı ifade eder. Kapasite özeti son 180 günü, ayrıntılar tüm geçmişi kapsar.

Şarj çevrimleri ve ara okumalar bölümünde başlangıç şarjı, gözlemler, birikimli enerji ve seçilen tahmini inceleyin. Bağımsız şarj kontrolü uygun tüm şarjları sayar. Başlangıç şarjıyla eşleşen çevrimlerde iki yöntem aynı çevrimde incelenebilir. Eşleşme tek başına doğruluk garantisi vermez.

Birikimli kWh = şarjdan sonraki km farkı × araç ortalaması / 100. Kapasite = birikimli kWh × 100 / SOC düşüşü. En az 30 puan düşüş sağlayan son geçerli sayaç ve SOC çifti seçilir. İki ardışık geçerli sayaç okuması arasında en az 10 puanlık düşüşte enerji farkından ek kontrol gösterilir. Bu kontrol medyana eklenmez. 30 puan eşiğini geçen geçerli ara tahmin son seçilen değerden %10 fazla ayrışırsa rota önerisi bekletilir. Bunlar uygulama için seçilen eşiklerdir. Park tüketimi ve sıcaklık sonuçları etkileyebilir. BMS sağlık kayıtları ayrı kalır.
# TOSUN v0.53.0 — Kayıtlardan kullanılabilir kapasite

Önce Veri bölümünden JSON yedeği alın. v0.52.0 üzerinde güncelleme paketini uygulama köküne çıkarın. Tüm sekmeleri kapatıp yeniden açın. Depolamayı silmeyin. Geri dönüş için v0.52.0 uygulama dosyalarını birlikte geri yükleyin.

## Kayıt düzeni

- Şarjın başlangıç saatini, süresini, km, başlangıç ve bitiş SOC değerlerini ve alınan kWh bilgisini kaydedin. Şarj öncesi son şarjdan beri ortalaması önceki aralığa aittir.
- Sürüş başlangıcını ve bitişini kaydedin. Sürüş ortalaması alanına o sürüşün değerini, son şarjdan beri alanına araçtaki birikimli ortalamayı girin. Tek değer biliyorsanız yalnız doğru alana girin. Hızlı kayıtta km ve SOC ile aynı anda girdiğiniz sayaç değeri birlikte eşleştirilir.
- Analizler → Akıllı Tüketim ve Şarj Çevrimi Analizi altında yalnız şarj kayıtlarının tam olduğu ve sayacın her şarjda sıfırlandığı tarih aralığını teyit edin. Bu teyit olmadan sayaç kullanılmaz. Sürüş ve şarj kontrolleri bağımsız çalışır.
- Enerji → SOH Testleri → Kullanılabilir kapasite altında aralıkları ve dışlama gerekçelerini inceleyin. Araçtan otomatik veri alınmaz.

## Yöntem ve sınırlar

Mesafe × ortalama tüketim / 100 sürüş enerjisini verir. Enerji × 100 / SOC düşüşü ile eşdeğer kapasite tahmin edilir. Örneğin 200 km × 20 kWh/100 km ve 50 puan düşüş 80 kWh verir. En az 30 puan değişim aranır. Kısa sürüşler arada şarj yoksa, km ve SOC kesintisizse en fazla yedi günlük dizilerde birleşebilir. Bitiş SOC bilgisi bulunmayan açık sayaç aralığı kullanılamaz. Her çevrimin son geçerli birikimli okuması esas alınır. Aynı mesafeyi kapsayan sürüşlerin toplamı ile enerji farkı %10 veya SOC farkı 3 puanı aşarsa eşleşme dışlanır. Bağlı yolculuk ve sürüş çift sayılmaz.

Şarj tahmini alınan enerji × ayarlı verim yüzdesi / SOC artışıdır. Verim bir varsayımdır. Zaten bataryaya aktarılan net kWh girilirse kayıp ikinci kez düşülebilir. Şarj ve sürüş medyanları ayrı hesaplanır. 20–150 kWh aralığı ve varsa referans kapasitenin %55–112 aralığı dışındaki sonuçlar elenir. Bu filtreler gerçek uç değerleri gizleyebilir.

Son 180 günün medyanları ile tüm geçmişin aylık ve mevsimlik dağılımı ayrı gösterilir. Parkta tüketim, ısıtma ve soğutma, mevsim, sayaç kapsamı ve SOC yuvarlaması tahminleri etkiler. Doğrudan BMS/servis SOH kayıtları ayrı tutulur. Bu ekranla kesin kapasite kaybı veya garanti sonucu belirlenemez.

## Rota

Son 180 günde en az 8 ayrı ölçüm günü, son 45 günde bir ölçüm, medyana göre en fazla %6 medyan mutlak sapma ve %15 tekil sapma aranır. Ayrıca en az 3 ayrı şarj günü, iki medyan arasında en fazla %8 fark ve aracın alımından beri eksiksiz şarj defteri teyidi gerekir. Bunlar uygulama için seçilmiş filtrelerdir. Eksik kayıt varsa teyit vermeyin.

Standart planlayıcıda Profil ve kişisel model tercihleri altında Bu rota için kullan seçeneğini kullanıp yeniden hesaplayın. Öneri profil kapasitesini aşmaz. Profil kapasitesine dön ile geri alın. Bu işlem rota formundaki kapasiteyi değiştirir. Yeni bir rota için form değerini kontrol edin. Araç ayarı ve rezerv korunur.
# TOSUN v0.52.0 — Güzergâh deneyimi

v0.51.0 kullanıyorsanız önce Veri bölümünden JSON yedeği alın. Güncelleme ZIP dosyasının içeriğini aynı dizin yapısıyla uygulama köküne kopyalayın. Tüm uygulama sekmelerini kapatıp yeniden açın ve sürümü kontrol edin. Verileri temizlemeyin. Geri dönmek için önceki sürümün uygulama dosyalarını birlikte geri yükleyin.

Standart rota planında kişisel model açıkken “Benzer yolculuklar ve DC istasyon geçmişimi kullan” varsayılan olarak seçilidir. Hesapla ve karşılaştır ile ana rotanın normal senaryosunu inceleyin. Kutuyu kaldırıp yeniden hesapladığınızda iki yeni düzeltme de devre dışı kalır. Referans mevcut araç profili ve hava ayarlarını içerir.

Aynı yönde, başlangıç ve bitişi yaklaşık 2 km içinde kalan, uzunluğu en fazla %10 değişen yolculuklar değerlendirilir. Yeniden planlanan yolculuklar dışarıda kalır. Önce ±5 °C içinde en az üç örnek, sonra aynı mevsim, ardından tüm mevsimler aranır. Önceki düzeltme referanstan ayrılır. Gerçekleşen tüketimin referansa oranının medyanı kullanılır. Medyan 0,65–1,50 dışındaysa veya medyan mutlak sapma 0,15'i aşarsa referans korunur.

3–4 örnekte yalnız artış yönünde yarım ağırlık, 5 ve üzerinde %75 ağırlık uygulanır. En az 8 örnekte sapma 0,05 veya altındaysa tam ağırlık kullanılır. Baz tüketim düzeltmesi −%5 ile +%10 arasındadır. Güven etiketi örnek sayısı ve tutarlılığa dayalı bir göstergedir. Rezerv ayarı değişmez.

En az üç DC oturumunun ölçülen ortalama gücü aynı istasyonda süre hesabını uzatabilir. Soket gücü ve tarife eşleştirmesi korunur. Geçmiş ölçümler anlık güç veya müsaitlik garantisi vermez. Araçtan otomatik telemetri alınmaz.

# TOSUN v0.51.0 | Teknik denetim ve güncelleme notları

15 Aralık 2026 · v0.50.0 üzerinden geçiş

## Kurulum

1. Mevcut JSON yedeğinizi indirin. Aktif takip ayrı bir cihaz kaydıdır ve genel JSON yedeğine girmez. Güncelleme öncesi açık bir takip varsa duraklatın. Yalnız sekmede tutulan pilot veya eski takiplerin raporunu kapatmadan indirin.
2. Güncelleme paketindeki 10 dosyayı uygulamanın mevcut dizinine birlikte yayımlayın. Diğer dosyaları ve tarayıcı verilerini koruyun.
3. Açık uygulama sekmelerini kapatıp yeniden açın. Sürümü kontrol edin. Yeniden içe aktarma gerekmez.
4. Ayarlar → Veri Güvenliği & Tutarlılık → Kayıtları Kontrol Et yolunu izleyin. Hızlı aramada “sistem denetimi” de kullanılabilir.

## Bulgular ve düzeltmeler

| Alan | Bulgu | v0.51.0 davranışı |
|---|---|---|
| Şarj geçmişi | Tek fiş aynı gün aynı noktadaki diğer DC ziyaretlerini de ortalamadan çıkarabiliyordu. | Defterdeki her uygun fiş en fazla bir arşiv oturumuyla eşleşir. Enerji ve süre açısından en yakın oturum seçilir. |
| İstasyon karşılaştırması | Her aday için bütün kayıtlar baştan okunuyordu. | Kayıtlar bir kez istasyona ve akım türüne göre gruplanır. Veri veya gün değiştiğinde manuel karşılaştırmadaki gruplama yenilenir. |
| Kaydetme | Başarısız değişiklik bellekte kalabiliyordu. | T10XApp.updateData ve replaceData işlemlerinde kalıcı yazım öncesi hata olursa önceki veri korunur. Bu koruma ortak iki işlevle sınırlıdır. |
| Yolculuk arşivi | Takip kimliği çakışması başarı sayılabiliyor veya eski bozuk kayıtlar yeniden yazımda kaybolabiliyordu. | Çakışma ve okunamayan kayıt halinde işlem durur. Diğer yolculuklar otomatik düzeltilmez. |
| Kurtarma | Başarısız arşivlemeden sonra rapor sekmeyle birlikte kaybolabiliyordu. | Yeterli alan varsa tamamlanan takip aynı hesap ve cihazda bekletilir. Sorun giderildiğinde Arşivlemeyi yeniden dene kullanılır. |
| Bozuk takip | Okunamayan verinin üzerine yeni takip yazılabiliyordu. | Yeni kayıt engellenir. Önce Ham takibi indir ile kopya alınabilir. Silme ayrı onay ister. |

## Denetim paneli

Ölçüm zamanı ve sırası, kilometre, SOC, eksik veya geçersiz tutar, takip kimliği, başlangıç ve bitiş zamanı, şarj sayısı ve son SOC tutarlılığı kontrol edilir. Ücretsiz şarj sıfır TL olarak kabul edilir. Çoklu DC günü, aynı istasyonda o gün birden çok süre ve enerji bilgili DC kaydı olduğunu gösterir. Bu sayı tek başına mükerrer kayıt kanıtı değildir. Otomatik fiş eşleştirme yaklaşık sonuç verir. Eşleşme kaynak kayıtları silmez veya birleştirmez.

## Doğrulama

- 228 otomatik test ve 24 tarayıcı senaryosu geçti. Depolama hatası, arşivlemeyi yeniden deneme, hesap değişimi, pilot kısıtları, rota karşılaştırması, bakım, batarya ve rapor çıktıları kapsam dahilindedir.
- İstasyon geçmişi ölçümünde 1.500 şarj, 400 yolculuk ve 20 istasyon kullanıldı. Dokuz tekrarın ortancası aynı sonuçlar için v0.50.0'da 49,27 ms, v0.51.0'da 2,72 ms oldu. Test yalnızca istasyon güç geçmişi hesabını ölçer. Cihaz ve veri dağılımına göre değişir.
- Ölçümü tekrarlamak için tam proje dizininden `node tools/benchmark51.cjs /path/to/unpacked-v0.50.0` çalıştırılabilir.
- Testler yerel örnek veriler ve benzetilmiş servis yanıtlarıyla yapıldı. Canlı Firebase hesabına, gerçek araç verisine, fiziksel telefona veya üretim ortamına erişilmedi. Bu çalışma uygulama genelinde bağımsız güvenlik sertifikasyonu değildir.

# TOSUN v0.50.0 • Yolculuk arşivi ve kişisel öğrenme

## Kurulum

v0.49.0 verilerinizi JSON olarak yedekleyin. Güncellemenin dokuz dosyasını dizin yapısını koruyarak birlikte yayımlayın. Diğer dosyaları silmeyin. Açık sekmeleri kapatıp uygulamayı yeniden açın. Yeniden içe aktarma gerekmez. Önceki sürümde sekmede başlatılmış yolculuğun raporunu güncellemeden önce indirin. Eski takibin ilk planı eksikse otomatik arşivlenemez.

## Takip

Standart planı doğrulayın ve Yolculuk takibi bölümünden başlatın. Takip aynı hesap ve tarayıcıda yerel olarak korunur. Kapatıp tekrar açtığınızda duraklatılmış halde gelir. Devam et ile sürdürün. Tarayıcı verilerini temizlemek yerel takibi siler. GPS, rota ve ölçüm bilgileri kullanıcıya ayrılmış tarayıcı alanında bulunur. Ortak cihazlarda takip verilerini işiniz bittiğinde temizleyin. Yerel alan doluysa uyarıyı dikkate alın.

Park hâlindeyken isteğe bağlı ek alanları kullanın. Şarj tamamlandı düğmesi istasyon enerjisi, dakika ve TL tutarını ölçüme ekler. Yolculuğu tamamla düğmesi yolculuğun tamamı için gerçek km, sürüş enerjisi ve ortalama sıcaklığı kaydeder. Bilinmeyen değerleri boş bırakın. Ücretsiz şarj için 0 TL girin. Süre duraklatmalar dahil duvar saatine göre hesaplanır.

## Kalıcı kayıt

Tamamlama onayı ilk planı, plan noktalarını, durakları ve ölçüm günlüğünü mevcut Yolculuk Defteri'ne ekler. Ayrıntılı GPS izi aktarılmaz. Firebase eşitlemesi için bulut göstergesini kontrol edin. Eşitleme tamamlanana kadar başka cihazda görünmeyebilir. TomTom pilotu içeren takipler sekmeyle sınırlıdır. Takip şarj defterine veya giderlere ikinci bir kayıt üretmez.

Aynı hareket zamanı, rota, SOC, mesafe ve istasyon dizisiyle önceden kaydedilmiş tek bir boş plan varsa tamamlanır. Çakışma veya mevcut gerçekleşme varsa üzerine yazılmaz. Arşiv kaydı başarısız olursa raporu sekmeyi kapatmadan indirin.

## Arşiv ve rapor

Hızlı aramada Yolculuk arşivi yazın. Tamamlanan bir kayıt seçin. PDF görüntü tabanlıdır. Excel dört sekme içerir. Fark, gerçekleşen değer eksi ilk plandır. Ücretler bildirilen DC duraklar içindir. Rota kilometresi gerçek sayaç mesafesi yerine kullanılmaz.

Benzerlik aynı yöndeki başlangıç ve hedef için ayrı ayrı en çok 2 km ve toplam uzunlukta ±%10 toleransla hesaplanır. Farklı yollar da eşleşebilir. Tüketim için en az üç geçerli plan ve ölçüm çifti aranır. Yeniden planlanmış veya gerçek mesafesi %10'dan fazla farklı kayıtlar tüketim hesabına katılmaz. Gerçekleşen / planlanan tüketim oranının ortancası yeni planın tüketimiyle çarpılır. Rota hava örneklerinin ortalamasına ±5 °C yakın en az üç uygun kayıt varsa bunlar tercih edilir. Sonuç karşılaştırma kartlarında bilgi amaçlıdır. SOC, rezerv ve durak seçimi değişmez.

İstasyonda aynı gün aynı DC kimliğine ait süre ve enerji bilgili bir şarj defteri kaydı varsa arşiv oturumu güç hesabına tekrar girmez. Ayrı oturumlar aynı güne denk gelirse bu kural bazılarını dışarıda tutabilir.

Denemelerde örnek GPS, yol, hava ve Firebase yanıtları kullanıldı. Canlı hesapta, fiziksel telefonda veya araçta doğrulama yapılmadı.

# TOSUN v0.49.0 • Yolculuk takibi

## Kullanım

1. Standart yolculuk planlayıcısında başlangıcı ve hedefi seçin. SOC değerini teyit edip Rotada istasyon seç → Hesapla ve karşılaştır ile son yol kontrolünü tamamlayın. Planı seçin ve Yolculuk takibine git → Takibi başlat düğmelerini kullanın.
2. Yalnızca park hâlindeyken güncelleyin. Konumla km bul düğmesi tek seferlik GPS okumasını etkin güzergâha eşler. Kesişimde, rota dışında veya hassasiyet düşükse aktif rotanın başlangıcından itibaren kat ettiğiniz km değerini elle girin. Araç sayacının tamamını girmeyin. Güncel SOC değerini araçtan okuyup Ölçümü kaydet düğmesine dokunun.
3. Duraklar arasında beklenen SOC mesafeye göre doğrusal hesaplanır. Güncel SOC farkı sıradaki istasyonun veya hedefin planlanan varış SOC değerine eklenir. Planın 5 puan veya daha fazla altında kalınca ya da varış tahmini rezerv altına inince uyarı çıkar. Eğim ve hava kısa kesimlerde bu tahmini etkileyebilir. Tam yol ve enerji kontrolü için yeniden hesaplayın.
4. Planlı istasyona varınca İstasyondayım ile km değerini doldurun. Varış SOC değerini kaydedebilirsiniz. Şarjdan sonra güncel SOC değerini girip Şarj tamamlandı düğmesini kullanın. Şarj alınmadıysa Şarjı atla seçeneğini kullanın. Bu işlemler şarj defterine ödeme veya enerji eklemez.
5. Kalan yolu yeniden planla son ölçümle, şimdiki hareket saatiyle ve ilerideki zorunlu noktalarla çalışır. GPS ölçümü kaydedilmediyse rota üzerinde kilometreye karşılık gelen yaklaşık nokta kullanılır. Mevcut planlayıcı yol ve hava servislerine sorgu gönderir. Otomatik seçilen sıradaki istasyonu dışlamak için alternatif arama kutusunu işaretleyin. Uygun seçenek bulunmayabilir. Eski takip yeni rota onaylanana kadar korunur.
6. Yeni yolculuk planını seçip Seçili planı takibe al düğmesine dokunun. Kalan rota için kilometre sıfırdan başlar. İlk rotanın tahmini ve önceki ölçümler raporda saklanır.
7. Hedefte varış SOC değerini girin ve Yolculuğu tamamla düğmesini kullanın. Raporu TXT biçiminde indirin. Süre molaları ve duraklatmaları içerir. Mesafe rota uzunluğundan hesaplanır. Gerçek araç sayacı ölçümü değildir.

## Veri ve kapsam

Takip manuel kontrol noktalarına dayanır. Sürekli konum, araç telemetrisi ve arka plan bildirimi yoktur. Duraklatma sırasında ölçüm girilemez. Uygulama takibi kullanıcıya özel sekme oturumunda, depolama kullanılamıyorsa bellekte tutar. Oturum kapatıldığında temizlenir. Sekmeyi kapatmadan önce raporu indirin. Kayıtlı yolculuklar, şarjlar ve Firebase veri yapısı değişmez.

## v0.48.0 üzerinden geçiş

JSON yedeği alın. Sekiz dosyayı mevcut dizin yapısıyla birlikte yayımlayın. Diğer dosyaları koruyun. Açık uygulama sekmelerini kapatıp yeniden açın. Yeniden veri aktarımı gerekmez.

Denemelerde örnek kayıtlar ve benzetilmiş GPS, yol ve hava yanıtları kullanılmıştır. Canlı Firebase, araç ve fiziksel telefon denenmemiştir.
# TOSUN v0.48.0 • Rotada istasyon seç

Yolculuk ekranında standart planlayıcının Yolculuk tercihleri bölümünü açın. Hızlı aramada “Rotada istasyon seç” yazabilir veya Türkiye Şarj İstasyonları → İstasyon karşılaştır → Rotada otomatik karşılaştır yolunu kullanabilirsiniz.

1. Hedefi ve varsa zorunlu ara noktaları seçin. Başlangıç için kayıtlı noktayı kullanın veya “Başlangıcı cihaz konumumla değiştir” seçeneğini işaretleyin. Bu seçenek her hesaplamadan sonra kapanır. Konum alınamazsa başlangıcı elle seçin.
2. Hareket SOC değerini teyit edin. Rezervi, hedef SOC değerini ve sağlayıcı filtrelerini kontrol edin. Kişisel model tercihi açıksa yeterli veride tüketim önerisi kullanılır. Kullanılan profil sonuçlarda belirtilir.
3. Hesapla ve karşılaştır düğmesi seçilen yol hizmetini, rakım ve hava hesaplarını, DC durak aramasını ve gereken son kontrolü başlatır. Konum ve rota noktaları mevcut planlayıcının kullandığı hizmetlere iletilir. Bağlantı ve sağlayıcı kotası gerekir. Mevcut sonucu göster seçeneği yeni yol sorgusu başlatmaz.
4. Yalnızca kontrolü geçen planlar listelenir. Her şarj durağında tahmini varış SOC değeri belirlenen rezervi karşılamalıdır. İstasyon ve nihai hedef ayrı değerlendirilir. Sapma, tüm duraklı yol ile ana rota arasındaki net kilometre farkıdır.
5. “Bu duraklarla planı seç” ilgili durakların tamamını etkin yolculuk planına alır. Harici navigasyon aktarımı ayrı bir adımdır. Konum, tarife veya plan değişince karşılaştırmayı yenileyin.

Arama kapsamı mevcut koridor, filtre, strateji ve doğrulama bütçesine bağlıdır. Tek seçenek veya şarjsız rota çıkabilir. İki veya daha fazla plan varsa en kısa süre işaretlenir. Tüm planlarda maliyet biliniyorsa en düşük şarj ödemesi, ayrıca zaman değeri tanımlıysa ödeme + toplam saat × TL/saat karşılaştırılır. Tutar yalnız yol üzerindeki şarjları kapsar. Elle girilen veya yedek fiyatlar işaretlenir. SOC, süre ve enerji tahminidir. Canlı soket müsaitliği kontrol edilmez.

v0.47.0 manuel karşılaştırması korunur. Manuel adaylar otomatik rotaya kendiliğinden eklenmez. Güncellemeden önce JSON yedeği alın. Dokuz dosyayı mevcut dizine birlikte yayımlayın. Diğer dosyaları koruyun. Açık sekmeleri kapatıp uygulamayı yeniden açın. Veri aktarımı gerekmez.

Tarayıcı testlerinde örnek kayıtlar, benzetilmiş konum, yol ve hava yanıtları kullanıldı. Fiziksel telefon, araç, canlı Firebase ve dış yol servisleri sınanmadı.

# TOSUN v0.47.0 • İstasyon karşılaştırma

Yolculuk → Türkiye Şarj İstasyonları → İstasyon karşılaştır. Hızlı aramada “sapma” da kullanılabilir.

1. Hesap ayarlarını açın. Başlangıçta 40 kWh net enerji, 20 kWh/100 km tüketim, 40 km/sa sapma hızı, 120 TL/sa zaman değeri ve geçmiş yoksa AC için 7, DC için 80 kW varsayılır. Bunları yolculuğunuza göre değiştirin.
2. Yerel EPDK kayıtlarından ad, operatör, il veya kimlikle arayın. İlk 10 eşleşme gösterilir. En az iki farklı istasyon seçin. Type 2 veya CCS soketini kontrol edin.
3. Her durak için navigasyonda duraklı ve duraksız rotalar arasındaki toplam ek kilometreyi girin. Rotanın üzerindeyse 0 yazın. Beklemeyi dakika olarak girin. Varsayılan bekleme sıfırdır.
4. Teyitli güncel fiyatı bulunmayan soketler sıralanmaz. Mevcut tarife motorunun hesap anında uygulayabildiği kişisel haklar ve kampanyalar dahildir. İndirim ve tarife geçerliliğini yolculuk öncesinde kontrol edin.
5. Ek enerji = toplam ek km × tüketim / 100. Ödeme = (net enerji + ek enerji) × birim fiyat. Güç, aynı istasyon ve akım türünde süre bilgisi bulunan geçmiş şarjların toplam kWh / saat değeridir. Soket gücü üst sınırdır.
6. Süre yalnızca ek sürüş, şarj ve beklemeyi kapsar. Dengeli sıralamada ödemeye saat cinsinden sürenin parasal karşılığı eklenir. İki farklı pozitif fiyat varsa diğer istasyonun ek yolu sabit tutularak ucuz istasyonun başabaş mesafesi gösterilir.

Bu ekran bağımsız bir senaryo hesabıdır. Sapma otomatik alınmaz. Canlı müsaitlik, şarj kayıpları, SOC eğrisi, batarya kapasitesine sığma ve rezerv kontrolü yoktur. Erişilebilirliği rota planında ayrıca kontrol edin. Seçimler geçicidir. Bölümden çıkınca veya veriler yenilenince sıfırlanır.

## v0.46.0 üzerinden güncelleme

JSON yedeğinizi alın. Beş dosyayı aynı dizin yapısıyla birlikte yayımlayın. Diğer dosyaları koruyun. Uygulamayı ve açık sekmeleri kapatıp yeniden açın. Veri aktarımı gerekmez.
# TOSUN v0.46.0 • Şarj stratejisi ve tasarruf

Aramada “Şarj stratejisi” yazın veya Sahiplik Maliyetleri ekranını açın. Dönem filtresi AC/DC karşılaştırmalarını değiştirir. Kaydırıcı, seçili dönemdeki DC enerjisinin yüzde kaçını AC ile almış olacağınızı belirler. Başlangıç değeri %25'tir. Hesap toplam istasyon enerjisini sabit tutar. Şarj kaybı, bekleme süresi ve istasyona sapma maliyeti modellenmez.

Operatör bazında aynı türdeki toplam kWh, ilgili operatörde ödediğiniz ortalama TL/kWh ile çarpılır. Ücretsiz oturumlar dahildir. Türü, enerjisi veya bedeli eksik kayıtlar karşılaştırılmaz. Gider dışı ve önceki sahip kayıtları kapsam dışındadır. İndirimler kaydettiğiniz tutara yansıdığı ölçüde geçerlidir. Ayrı listelenen kayıtlı genel tarifelere kişisel indirim uygulanmaz. Fiyatlar çevrimiçi sorgulanmaz.

İstasyon kimliği yoksa ad ve il kullanılır. Aynı isimli noktalar birleşebilir. Ortalama güç, süreli kayıtların toplam enerjisinin toplam saate bölünmesiyle hesaplanır. Batarya doluluğu ve sıcaklık gibi etkenler düzeltilmez.

Gelecek ayın bütçesi dönem filtresinden bağımsızdır. Son üç tamamlanmış takvim ayındaki ortalama şarj ödemesini gösterir. Eksik ay, dönem içinde başlayan sahiplik veya eksik ödeme tahmini engeller. Hiç girilmemiş oturumlar saptanamaz.

## Güncelleme

v0.45.0 için JSON yedeği alın. Güncelleme arşivindeki dosyaları aynı dizin yapısıyla birlikte yayımlayın. Diğer dosyaları koruyun. Tüm sekmeleri ve uygulamayı kapatıp yeniden açın. Veri aktarımı gerekmez. Yeni bölüm kayıtları değiştirmez.

# TOSUN v0.45.0 • Yıllık sahiplik raporu

Aracım → Araç ve Servis Raporları bölümünde yılı seçin. Özetin altındaki bölümleri açabilir veya dokuz tabloyu Excel ve PDF olarak indirebilirsiniz. PDF sayfaları görüntü biçimindedir. Sayısal analiz için Excel kullanın.

İçinde bulunduğunuz yıl bugüne kadar, önceki yıl aynı güne kadar hesaplanır. Geçmiş yıllar takvim yılı olarak karşılaştırılır. Sahiplik başlangıcı dönemleri kısaltabilir. Tarihleri Kapsam bölümünden kontrol edin. Fark seçili dönemden önceki dönemin çıkarılmasıyla bulunur.

Sayaç farkı yalnız tutarlı okumaların kapsadığı aralığı gösterir. Sahiplik boyunca kat edilen mesafe güncel değer olarak Kapsam bölümündedir. Tüketim mesafe ağırlıklıdır. Ay veya mevsim sınırını aşan sürüşler alt dönem hesabına girmez. İstasyon enerjisi ile sürüş tüketimi farklı ölçümlerdir.

Ödemesi bilinmeyen şarjlar birim bedel hesabına girmez. Ücretsiz şarjlar sıfır TL olarak girer. Gider dışında bırakılan ödemeler şarj defterinde kalır. Eksik kayıt varsa toplamlar yalnız bilinen tutarları içerir. SOH değişimi ilk ve son geçerli ölçüm arasındaki puan farkıdır. Garanti sınırları mevcut kayıtlardan gelir.

## v0.44.0 üzerinden güncelleme

JSON yedeğinizi alın. Güncelleme paketindeki sekiz dosyayı aynı dizin yapısıyla birlikte yayımlayın. Diğer dosyaları koruyun. Açık sekmeleri ve uygulamayı kapatıp yeniden açın. Sürümü ve önceki kayıtları kontrol edin. Veri aktarımı gerekmez.

Tarayıcı denemeleri yerel örnek kayıtlarla yapıldı. Canlı Firebase ve fiziksel telefon denenmedi.

# TOSUN v0.44.0 | Kişisel yolculuk stratejisi

## Geçiş

v0.43.0 dağıtımını saklayın. Eşitleme tamamlanınca JSON yedeğinizi indirin. Güncelleme paketindeki beş dosyayı aynı uygulama köküne birlikte yükleyin. Açık sekmeleri kapatıp uygulamayı aynı adreste yeniden açın. Alt bilgide v0.44.0 sürümünü ve önceki kayıtlarınızı kontrol edin. Normal geçişte yedek içe aktarılmaz. Geri dönüş için önceki dağıtımı aynı adrese yükleyin. Veri şeması 25 olarak kalır.

## Öneriyi oluşturma

1. Yolculuk bölümünde Akıllı EV Seyahat Asistanı ile rotayı oluşturun. Başlangıç SOC değerini, kapasiteyi, rezervi, varış hedefini ve toleransı kontrol edin. Şarj duraklı adayların son yol ve hava doğrulamasını tamamlayın.
2. Kişisel planları karşılaştır düğmesini veya gelişmiş görünümde Kişisel rota karşılaştırması ve aktarım bölümünü açın. Bu panel yeni rota üretmez. Karşılaştırmak istediğiniz başka bir plan listede yoksa o planın son kontrolünü de çalıştırın.
3. Yolculuk önceliğinizi belirleyin. Kişisel geçmişi kullan seçiliyken varsayılan profil ilk adayın toplam mesafesine göre 50 km altı veya en az 50 km sürüşleri kullanır. Koşulları kendim seçeyim ile yol türü, mesafe, ortalama hız, sıcaklık, mevsim ve dönemi bir arada seçebilirsiniz. Aynı profil tüm adaylara uygulanır. Hız ve sıcaklık filtreleri geçmiş kayıtları seçer. Rota hızını veya hava tahminini değiştirmez.
4. Planları karşılaştır düğmesine basın. Öneri kartındaki farklar seçili plana göredir. Etaplara göre SOC kontrolünü açın. Seçimi değiştirmek için Bu planı seç düğmesini kullanın, gereken son kontrolleri tamamlayın. Aktarım seçili planı kullanır.

## Karar sırası

Önce rezerv ve varış alt sınırı kontrol edilir. Sınamayı geçenler arasında hedefi karşılayanlara öncelik verilir. İzin verilen alt aralıktaki adaylar daha sonra gelir. Hedefin üzerinde kalan SOC korunur.

- Dengeli seçim şarj bedeli ile zaman değerini toplar. Fiyat eksikse süreye döner.
- Hızlı seçim bekleme, şarj süresi düzeltmesi ve aksama payı dahil toplam süreyi karşılaştırır.
- Ekonomik seçim yol üzerindeki şarj bedelini karşılaştırır. Adaylardan birinin fiyatı eksikse ekonomik öneri verilmez. Sıfır bedel geçerlidir.
- İhtiyatlı seçim en dar SOC payı en yüksek olan planı öne alır. Uygun kişisel model varsa modelin sapma payını tüketim tahminine ekler. Yetersiz veri halinde rota değerleri kullanılır ve kişisel tüketimin uygulanmadığı belirtilir.

## Sonuçları okuma

Varış alt sınırı, rezerv ile hedef eksi toleranstan büyük olanıdır. Örneğin %15 rezerv ve %20 ±5 hedefte alt sınır %15 olur. Her etapta rota enerjisi ile kişisel tüketimden hesaplanan enerji karşılaştırılır. Daha yüksek olan esas alınır. Kişisel kapasite daha düşükse bu değer kullanılır. Hesap ilave enerji açığını ileri taşır, planlanan şarj miktarını sabit tutar. Hava ve eğim etkileri rota enerjisinde bulunduğu ölçüde hesaba katılır. Yeniden eklenmez.

Kişisel sınama planın özgün SOC tahminini veya duraklarını değiştirmez. Eksi pay çıkan aday bu panelde önerilmez. Daha fazla şarj veya farklı bir durakla yeniden planlayın. Başlangıçtan alternatif, belirli istasyona uğramayan başka bir adaydır. Mevcut konumdan o istasyona erişim veya canlı müsaitlik garantisi vermez.
# TOSUN v0.43.0 | Sürüş profili ve koşullara göre tüketim

## v0.42.0 üzerinden geçiş

Eşitleme tamamlanınca JSON yedeğinizi alın ve mevcut dağıtımı saklayın. Güncelleme paketindeki yedi dosyayı aynı uygulama köküne birlikte yükleyin. Tüm açık TOSUN sekmelerini kapatıp yeniden açın. Alt bilgide v0.43.0 sürümünü ve sürüş geçmişinizi kontrol edin. Normal geçişte eski JSON yedeğinizi içe aktarmayın. Veri şeması 25 olarak korunmuştur. Önceki sürüme dönecekseniz güncel yedeği ayrıca alın. Eski sürüm yeni alanları düzenleme sırasında korumayabilir.

## İlk kullanım

Enerji → Tüketim / Sürüş bölümünde Sürüş profilim kartını açın. Ayrıntılı sürüş kayıtlarına yol türü ve aracın bildirdiği ortalama hızı ekleyebilirsiniz. Emin değilseniz boş bırakın. Tarih ve mesafeden şehir içi veya şehirler arası ayrımı yapılmaz. Sürüş CSV dosyasına yol türü ve ortalama hız sütunları eklendi.

Dönem kartları Türkiye'de bugün dahil son 30, 90 ve 365 günü kapsar. Bu dönemler iç içedir. Toplam enerji / toplam mesafe × 100 gösterilir. Geçerli, tamamlanmış ve çakışmasız sayaç çevrimleri de dönem hesabına girebilir. Yol türü, mesafe, mevsim, hız ve sıcaklık karşılaştırmaları yalnız sürüşlerden üretilir. Mevsimler Aralık–Şubat, Mart–Mayıs, Haziran–Ağustos ve Eylül–Kasım olarak ayrılır. Gruplar arası farklar diğer koşullardan da etkilenir.

## Menzili karşılaştırma

Ana ekran → Kişisel menzil bölümünde mesafe, sıcaklık (±5 °C), yol türü, ortalama hız (±10 km/sa), mevsim ve dönem birlikte seçilebilir. Koşul için bilgisi olmayan kayıtlar o filtrede hesaba girmez. Sonuç için en az 5 bağımsız kayıt, 3 farklı bitiş günü ve 300 km gerekir. Aşırı değişken gruplarda menzil gösterilmez. Veri yetersizse filtreleri tek tek kaldırın.

Profildeki gözlenen ortalamadan farklı olarak tahminde her sürüşün mesafe ağırlığı 200 km ile sınırlıdır ve her 90 günde yarıya iner. Yeni kayıt geldikçe geçmiş yeniden hesaplanır. Son 30 uygun kaydın her biri için yalnız başlangıç gününden önce bitmiş seçili dönem kayıtlarıyla tahmin yapılır. En az 3 sınama varsa ortalama mutlak hata ve yönlü sapma gösterilir. Filtre veri kümesini daraltıyorsa aynı sürüşlerde yalnız dönem kısıtlı genel tahminin hatasıyla karşılaştırılır. Az gözlemle alınan sonuç kalıcı üstünlük göstermez.

İhtiyatlı menzil, tüketim sapmasını ve rezervi dikkate alan örnek senaryodur. Bu kişisel karşılaştırma ana menzili ve rota planlama parametrelerini otomatik değiştirmez.
# TOSUN v0.42.0 | Kişisel ana ekran

## Geçiş

v0.41.0 dağıtımını saklayın ve eşitleme tamamlandığında güncel JSON yedeği alın. Güncelleme paketinin altı dosyasını mevcut uygulama köküne birlikte yükleyin. Tüm açık sekmeleri kapatıp aynı adreste yeniden açın. Alt bilgide v0.42.0 sürümünü kontrol edin. Normal geçişte yedeği içe aktarmayın. Geri dönüş için önceki dağıtımı aynı konuma yükleyin. Veri şeması 25 olarak kaldı.

## Kullanım

Ana ekranda Kartları düzenle düğmesine dokunun. Beş kartın yanındaki kutular görünürlüğü, oklar sıralamayı belirler. Kaydet ile düzeni uygulayın. Vazgeç veya Esc değişiklikleri iptal eder. Varsayılan sıra ve ardından Kaydet ile başlangıç düzenine dönebilirsiniz. Önceki kısayollar ve bilgi yoğunluğu ayarları ayrı korunur. Tercihler bu tarayıcı ve hesaba özeldir. Firebase ile diğer cihazlara taşınmaz.

Araç durumu üstte kalır. Takip kartını yalnız kritik görev varsa göster seçeneği açıksa kritik olmayan hatırlatmalar görev merkezinde kalır. Kritik görev oluştuğunda takip kartı geri gelir ve üst düğmede sayı görünür. Analiz dönemi seçimi, görünür ilk analiz kartının önünde yer alır. Analiz kartlarının tamamını gizlediyseniz varsayılan dönemi Görünümü düzenle ile seçebilirsiniz.

Son şarj fiyatı son kişisel şarj kaydındaki ödemenin aynı kaydın kWh değerine bölümüdür. Ücretsiz şarj 0,00 TL/kWh görünür. Enerji veya ödeme eksikse çizgi gösterilir. Tüketim seçili dönem için enerji özetiyle aynı hesaptan gelir. Bakım tarihi ve kilometre eşiği birlikte gösterilir. Araç ve batarya garantisi kayıtlı sınırların durumunu gösterir. Teyit için garanti belgelerinizi esas alın.

Son şarj, tüketim, sonraki bakım ve garanti kutularına dokunarak ilgili bölümü açın. Şarj ekle ve Km ve SOC düğmeleri formu açar. Veri kaydı için formu tamamlayın. Bu sürüm araçtan otomatik veri okumaz.
# TOSUN v0.41.0 | Hızlı erişim ve menü düzeni

## Geçiş

v0.40.0 dağıtımını saklayın. Eşitleme tamamlandığında Veri menüsünden güncel JSON yedeğinizi indirin. Güncelleme paketindeki index.html, sw.js, quick-menu.js ve quick-menu.css dosyalarını uygulamanın kök dizinine birlikte yükleyin. Tüm açık sekmeleri kapatıp aynı adresi yeniden açın. Sürüm numarasını ve üstteki büyüteci kontrol edin. Normal güncellemede yedeği içe aktarmayın. Geri dönmek için v0.40.0 dağıtımını aynı adrese yükleyin.

## Kullanım

Üst çubuktaki büyüteç veya Ctrl+K (Mac’te ⌘K) ile açın. Arama ekran adları, işlem adları ve ilgili sözcüklerde çalışır. Özel kayıtların içeriğini taramaz. Türkçe karakterler isteğe bağlıdır. Örneğin “sarj kaydet”, “kilometre”, “ariza”, “tasarruf” veya “yedek” yazın. Yön tuşlarıyla ilerleyin, Enter ile seçin. Arama alanında Enter ilk sonucu açar. Esc ile kapatın.

Altı sabit kısayol şarj kaydı, km ve SOC, rota, yakın istasyonlar, favoriler ve bakım takvimini açar. Bölüm filtresi veya arama yoluyla arıza bildirimi, sürüş kaydı, geçmiş sayaç girişi, şarj ekonomisi, SOH ölçümü, tahmin doğruluğu, uyarı kuralları ve veri kontrolüne de geçebilirsiniz. Tümü düğmesi aramayı ve filtreyi sıfırlar.

Favori kısayolu kişisel istasyon kartlarına favori filtresini uygular. Yakın istasyonlar konum bölümünü açar. Konum isteğini kendiniz başlatırsınız. Kısayollar kayıt oluşturmaz. Son açılan üç sekme bellekte tutulur ve yenileme veya oturum kilidinde silinir. Ana ekranın kişisel kısayolları değişmez.

## Kapsam

Mevcut beş ana menü girişi ve 28 ekran korunmuştur. Menüye alt başlıklar eklenmiştir. Kullanıcı verisi, eşitleme, hesaplamalar ve şema 25 değiştirilmemiştir.
# TOSUN v0.40.0 | Tutarlılık ve kararlılık

## v0.39.0 üzerinden geçiş

1. Bekleyen eşitlemenin tamamlandığını kontrol edin. Çakışma varsa kopyaları incelemeden birini diğerinin üzerine yazmayın.
2. Güncel JSON yedeğinizi ve eski dağıtımı saklayın. Şarj, SOH ve yolculuk kayıt sayılarınızı not edin.
3. Güncelleme arşivindeki sekiz dosyayı aynı uygulama köküne birlikte yükleyin. Mevcut Firebase yapılandırmanızı koruyun.
4. Açık TOSUN sekmelerini kapatın. Aynı adreste yeniden açıp v0.40.0 alt bilgisini kontrol edin. Normal geçişte yedeği içe aktarmayın.
5. Ayarlar bölümündeki Veri Güvenliği & Tutarlılık kartından kayıtları kontrol edin. Şarj, SOH ve yolculuk defteri ekranlarını açarak not aldığınız sayılarla karşılaştırın. Sarı işaretler inceleme içindir. Otomatik düzeltme yapılmaz.
6. Geri dönüşte önce güncel verinin ayrı bir JSON kopyasını alın. Önceki dağıtımı aynı adrese yeniden yükleyin. Kodun geri alınması bulut kayıtlarını eski tarihe döndürmez.

## Değişen hesaplamalar

Ana ekran ve batarya görünümü aynı SOH değerlendirmesini kullanır. Gelecek tarihler ve aynı gün çelişen BMS değerleri elenir. Geçerli BMS yoksa referans hesabında uygun net enerji tahmini kullanılabilir. Bu değer saha kestirimi olarak etiketlenir. Aynı kayıtlar korunurken gösterilen referans ve buna bağlı menzil değişebilir.

Güncel kilometre hesabında ayarlardaki güncel ve takip başlangıç sayaçları ile sahiplik döneminde bugüne kadar girilmiş kişisel şarj, tüketim, SOH, SOC ve sürüş oturumu kayıtlarındaki en yüksek geçerli değer kullanılır. Önceki sahibin şarjı dışlanır. Ayarlar'daki sayaç kendiliğinden değiştirilmez. Sahiplik maliyeti raporunun tüm dönem hesabı beyan edilen başlangıç ve güncel sayaçlara, şarj ekonomisi ise şarjlar arasındaki mesafeye dayanır.

## Eşitleme ve kurtarma

Geciken eşitleme yanıtlarında oturum kontrolü güçlendirildi. Kaydedilmeyi bekleyen değişiklikler varken bulut yedeğini geri yükleme başlatılmaz. Geri yükleme sırasında seçilen yedek veya yerel kayıtlar değişirse işlem durur. Günlük bulut yedeğinin tarih anahtarı Türkiye gününe göre oluşur. Manuel yedek günlük yedek işaretini değiştirmez. Veri şeması 25 olarak kaldı.

## Doğrulama

182 otomatik test geçti. Tarayıcıda 18 ayrı senaryo grubu içinde ana ekran, görevler, bakım, servis, SOH, şarj maliyeti, istasyonlar, tüketim, menzil, yolculuk karşılaştırması, rota alternatifleri ve navigasyon aktarımı denendi. Akıllı uyarılar testi 13 kuralı adıyla denetleyecek şekilde güncellendi. Firebase işlemleri bellekte benzetildi. Gerçek hesap, gerçek telefon, canlı rota hizmetleri ve fiziksel araç üzerinde doğrulama yapılmadı.
# TOSUN v0.39.0 | Kişisel istasyonlarım

## Kurulum

v0.38.0 dağıtımını saklayıp JSON yedeğinizi indirin. Güncelleme paketindeki yedi dosyayı aynı uygulama köküne birlikte yükleyin. Açık TOSUN sekmelerini kapatıp yeniden açın. Alt bilgiden sürümü, ardından şarj kayıtlarınızı ve favorilerinizi kontrol edin. Normal güncellemede JSON içe aktarmayın. Önceki dağıtımı aynı adrese yükleyerek geri dönebilirsiniz.

## Yolculuk bölümündeki istasyon merkezi

Kişisel istasyonlarım kartları kayıtlı istasyon kimliklerini kullanır. Yalnızca sağlayıcı adı veya serbest metin konumuyla eşleştirme yapılmaz. İlk kayıt için rehberden bir istasyonun detayını açarak Deneyimlerim ve favoriler düğmesini kullanın. Yıldız kişisel favoriyi değiştirir. Deneyimlerim ile başarısız deneme kaydedebilir ya da mevcut şarj oturumuna not, bekleme süresi ve erişim bilgisi ekleyebilirsiniz.

Sık kullandıklarım başarılı şarj sayısına göre sıralanır. Favorilerim ve Son ziyaretler son ziyaret tarihine göre sıralanır. Sorun yaşadıklarım başarısız deneme sayısını esas alır. Kartlar rehberin il ve marka filtrelerinden bağımsızdır.

Başarı oranı kişisel başarılı şarj sayısının toplam geçerli denemeye bölümüdür. Üçten az denemede kartta yalnız sayılar yer alır. Bekleme ortalaması süre girilmiş deneyimleri kapsar. AC ve DC ayrı hesaplanır. Ortalama güç, geçerli enerji toplamının saat cinsinden süre toplamına bölümüdür. Birim maliyet ödeme ve enerji bilgisi birlikte bulunan şarjlardaki toplam ödemenin toplam kWh değerine bölümüdür. Ücretsiz oturumlar hesaba girer. Şarj defteri esas alınır, sahiplik raporuna özel gider hariç tutmaları uygulanmaz.

Yol tarifi, rehberde tek bir halka açık ve teyitli EPDK kaydı eşleştiğinde Google Haritalar'a hedef koordinatını iletir. Bu işlem çok duraklı planı aktarmaz. Kişisel rota karşılaştırmasında geçmiş kullanım açıkken son sorun ve geçmiş DC maliyeti bilgi amaçlı görünür. Geçmiş bedel güncel tarifeyi değiştirmez. İstasyonun o anki durumunu yola çıkmadan kontrol edin.
# TOSUN v0.38.0 | Kişisel şarj ekonomisi

## Geçiş

Mevcut v0.37.0 dağıtımını saklayın ve JSON yedeğinizi alın. Güncelleme paketinin beş dosyasını birlikte uygulama köküne yükleyin. Sekmeleri kapatıp uygulamayı yeniden açın. Alt bilgiden sürümü ve önceki kayıt sayılarını kontrol edin. Normal geçişte yedeği içe aktarmayın. Geri dönüş için eski dağıtımı aynı adrese yükleyin.

## Araç Sahiplik Maliyetleri

Dönem seçip Raporu Hesapla düğmesini kullanın. Şarj ekonomisi kartı kişisel şarj defterini kullanır. Önceki sahibin kayıtları, ileri tarihli oturumlar, sahiplik raporunda hariç tutulan ve manuel giderle değiştirilmiş şarjlar toplama girmez. Manuel giderler burada ayrıca eklenmez.

Kayıtlı ödeme enerji bilgisi eksik olan ödemeleri de içerir. Birim fiyat, hem enerji hem ödeme bulunan oturumlarda ödenen toplamın toplam kWh değerine bölümüdür. Sıfır TL ücretsiz şarj, boş alan bilinmeyen tutar sayılır. Sağlayıcı, ay ve yıl satırlarında sağdaki kesir eşleşen oturum sayısını gösterir.

TL/km ilk şarjdan sonra yapılan ödemelerin ilk ve son şarj arasındaki kilometre farkına bölümüdür. Kayıt atlanması veya iki şarjın farklı dolulukta bitmesi sonucu etkiler. Eksik ödeme, eksik sayaç veya gerileyen kilometre varsa hesap yapılmaz.

Ev, evim, evde, ev şarjı, ev tipi, konut ve home etiketleri sağlayıcı veya konum alanında tam eşleşirse ev sayılır. Sağlayıcı seçimi o sağlayıcının tüm kayıtlarına uygulanır. Diğer DC, istasyon kimlikli, EPDK kaynaklı veya açık dış konum etiketli oturumlar dışarı sayılır. Kalanlar belirsizdir. Seçimler geçicidir.

Kayıtlı genel tarife seçildiğinde yalnız aynı akım türü karşılaştırılır. Elle fiyat girildiğinde eşleşen tüm AC ve DC enerjisine aynı fiyat uygulanır. Sonuç aynı kWh için fiyat farkıdır. Canlı fiyat sorgulanmaz. Kampanya, üyelik, istasyon, saat, güç, ek ücret, yol sapması ve şarj kaybı farkları modellenmez. Geçmiş ödemeleriniz değişmez.
# TOSUN v0.37.0 | Batarya sağlığı ve değişimi

## Geçiş

v0.36.0 dağıtımını ve güncel JSON yedeğinizi saklayın. Güncelleme paketindeki beş dosyayı uygulamanın kök dizinine birlikte yükleyin. Tüm açık sekmeleri kapatıp yeniden açın. Sürüm numarasını, SOH ve şarj kayıtlarını kontrol edin. Şema değişmedi. Normal geçişte yedeği içe aktarmayın. Geri dönüş için önceki dağıtımı aynı adrese yeniden yükleyin.

## Enerji bölümündeki SOH ekranı

BMS veya servis raporunuzdaki yüzdeyi, ölçüm tarihini ve mümkünse o günkü kilometreyi girin. TOSUN araca bağlanmaz. Yalnızca aynı bataryaya ait karşılaştırılabilir raporları birlikte değerlendirin. Batarya değişimi otomatik algılanmaz.

Kart ilk ve son geçerli BMS/servis kaydını karşılaştırır. Örneğin %99’dan %97’ye düşüş −2 yüzde puanıdır. Yıllık karşılık fark × 365 / gün, kilometre karşılığı fark × 10.000 / km olarak hesaplanır. 90 gün ve 1.000 km ayrı analiz eşikleridir. Bunlar üretici şartları değildir. Sonuçlar geleceğe yönelik kapasite tahmini veya garanti kararı vermez.

Aynı tarihte farklı yüzde ya da kilometre girilmişse o gün eğilimden çıkarılır. Tekrarlanan eş kayıtlar bir kez sayılır. Başlangıç veya bitiş kilometresi eksikse ya da sayaç gerilemişse kilometreye göre değişim gösterilmez. Net enerji ve referans kapasiteyle hesaplanmış son geçerli saha tahmini ayrı gösterilir. Sayaç senaryoları eğilime katılmaz.

Garanti bölümü kayıtlı batarya garantisini ve uygulamadaki güncel kilometreyi kullanır. Şarj dönemi seçimi sadece şarj alışkanlıklarını etkiler. AC/DC payı oturum adedi üzerinden hesaplanır. SOC tablosu yalnızca geçerli ve artan başlangıç-bitiş çiftlerini sayar. Önceki sahibin oturumları dışarıda bırakılır.
# TOSUN v0.36.0 | Bakım ve garanti takvimi

## Kurulum

v0.35.0 sürümünü ve güncel JSON yedeğinizi saklayın. Güncelleme paketindeki altı dosyayı birlikte uygulamanın kök dizinine yükleyin. Açık sekmeleri kapatıp uygulamayı yeniden açın. Alt bilgide v0.36.0 yazısını ve kayıt sayılarınızı kontrol edin. Veri şeması değişmedi. Normal geçişte JSON içe aktarmayın. Geri dönüş için önceki dağıtımı aynı konuma yeniden yükleyin.

## Kullanım

Aracım bölümünden periyodik bakım ekranını açın. Akıllı Bakım ve Garanti Takip Merkezi içinde Yaklaşan işlemler bölümüne gidin. Güncel kilometreyi, bakım başlangıcını ve garanti sınırlarını kendi belgelerinizle kontrol edin.

30, 60, 90 gün veya tüm tarihleri seçin. Geciken, tarihsiz ya da km uyarı sınırına giren işler dönem dışında da görünür. Sıradaki bakım ve geçerli garanti kayıtlarında tahmini kilometre tarihi takvimden erkense tahmin gösterilir. Yeterli geçmiş yoksa takvim tarihi kullanılır. Kilometre sınırı dolmuşsa yapay tarih üretilmez. Tarihi geçmiş garantileri alttaki garanti tablosunda inceleyin.

Servis geçmişini genişleterek ziyaretlere bağlı işlemleri görebilirsiniz. Arıza çözüldüğünde ayrıca açık kalan parça ve takip işleri belirtilir. Gerçekten tamamlanan işleri Servis ve arızalar bölümünden ayrıca kapatın. Ziyaret durumları ayrı yönetilir.

Takvime indir düğmesi bugünkü ve gelecekteki tarihli satırlar için tüm günlük ICS etkinlikleri üretir. İçerik servis açıklamalarını içerebilir. Kişisel takviminizi seçin. Bu bir anlık kopyadır. Kaynak değiştiğinde eski etkinlikleri kontrol edin. Tekrar içe aktarma bazı uygulamalarda mükerrer kayıt oluşturabilir. Alarm eklenmez.
# TOSUN v0.35.0 | Yolculuk tahminlerinin doğruluğu

## Geçiş

v0.34.0 dağıtımınızı saklayın ve güncel JSON yedeğini indirin. Güncelleme paketindeki beş dosyayı aynı uygulama köküne birlikte yayınlayın. Tüm açık TOSUN sekmelerini kapatıp yeniden açın. Alt bilgide v0.35.0 sürümünü ve önceki kayıt sayılarını kontrol edin. Normal geçişte yedeği içe aktarmayın. Geri dönüş için önceki dağıtımı aynı adrese yeniden yayınlayın. Veri şeması ve eşitleme ayarları değişmedi.

## Yolculuk Karşılaştırması

Kaydettiğiniz planı seçin. Gerçekleşen tarih aralığını ve bildiğiniz değerleri girip kaydedin. Bilinmeyen değerleri boş bırakın. Sayfanın altındaki “Tahminler ne kadar tuttu?” kartı kayıtlı yolculukları gösterir. Son 90 veya 365 gün hesabı Türkiye takvimine göre bugünü içerir. Yol kontrolü filtresi kayıt anındaki durumu kullanır.

Her yolculuk eşit ağırlıktadır. Varış SOC için ±3 yüzde puanı, tüketim için ±%7, toplam süre için ±%10, DC şarj süresi için ±%15 ve yol üzerindeki DC bedeli için ±%5 analiz eşiği kullanılır. Sınırlar dahildir. Tüketim sürüş enerjisinin mesafeye bölünüp 100 ile çarpılmasıyla bulunur. Eksik çiftler ilgili ölçütten çıkarılır. Plan sıfırsa göreli sapma hesaplanmaz. Örneğin plansız 15 dakikalık şarj ortalama süre farkına girer.

Ortalama farkın −2 puan olması, varış şarjının ortalama 2 puan düşük kaldığını gösterir. Farklı başlangıç şarjları, güzergâh ve hava koşulları sapmayı etkileyebilir. Az sayıda kayıtla kalıcı ayar değişikliği yapmadan önce tekil karşılaştırmaları inceleyin. Rezerv göstergesi yalnızca varış anını değerlendirir. Ara duraklardaki en düşük şarjı göstermez. CSV yalnızca filtrelenmiş özeti içerir.
# TOSUN v0.34.0 | Kişisel rota karşılaştırması ve aktarım

## Kurulum

v0.33.0 üzerinden geçerken JSON yedeğini indirin ve mevcut dağıtımı saklayın. Güncelleme paketinin yedi dosyasını birlikte ana dizine yükleyin. index.html, sw.js, ev-charge-opt-ui.js, ev-charge-opt.css ve ev-navigation-export-ui.js değişir. route-choice-model.js ile route-choice-ui.js eklenir. Firebase ayarlarını, receipt klasörünü, hesap ve adresi koruyun. Sekmeleri kapatıp yeniden açın. Sürüm etiketini ve kişisel verileri kontrol edin. Şema 25 korunur. JSON içe aktarmaya gerek yoktur. Geri dönüşte değişen beş dosyanın önceki sürümünü birlikte geri yükleyin.

## Kullanım

1. Yolculuk ekranında başlangıcı, zorunlu durakları, hareket SOC değerini, kapasiteyi, rezervi ve varış hedefini kontrol edin. Planı oluşturup son yol ve dinamik hava kontrolünü tamamlayın.
2. Yolculuk sonucundaki Kişisel planları karşılaştır düğmesini kullanın. Gelişmiş modda Kişisel rota karşılaştırması ve aktarım bölümünü açın. Aynı yol üzerinde doğrulanmış farklı şarj planları gösterilir. Tek aday görünürse farklı stratejiyi seçip son kontrolü çalıştırın. Aynı durak ve çıkış SOC dizisine sahip planlar tek sayılır. Birbirinden farklı yol geometrilerini karşılaştırmak için mevcut yol seçenekleri ekranını kullanın.
3. Kişisel geçmişi kullan seçeneğini kapatıp açarak farkı görün. Zaman değeri mevcut optimizasyon ayarından gelir. Varsayılan aksama süresini ihtiyaca göre değiştirin. Planları karşılaştır düğmesi ek ağ isteği yapmaz.
4. Öneri seçili planı otomatik değiştirmez. Bu planı seç ile tercihinizi uygulayın. Yeniden doğrulama gerektiğinde son kontrolü tamamlayın. Ek süreler yalnız karşılaştırmada kullanılır. Aktarılan durak saatleri, hava tahmini ve tarife orijinal doğrulanmış plandan gelir.
5. Seçili planı aktar mevcut navigasyon panelini açar. Yalnız doğrudan aktarım filtresi plan koşullarını denetler. Son aşamada mevcut hesap, SOC ve düzenleme kontrolleri ayrıca geçerlidir. TomTom pilot verileri doğrudan aktarılmaz. Bağımsız aktarım köprüsünde yeni sağlayıcının hesapladığı yolu, istasyonları ve SOC değerlerini ayrıca kontrol edin. Yedek CCS listesinde kişisel istasyon özetleri görünür. Bu liste ve favoriler dışa aktarılan durakları kendiliğinden değiştirmez.

## Sıralama

- Yol ve dinamik hava kontrolü gerektiren ön planlar, doğrulama başarısızlıkları, eksik hava kapsamı, değişen tarife ve rezerv ihlalleri elenir. Duraksız planlarda mevcut doğrulama istisnası korunur. Varış alt sınırı rezerv ile hedef eksi toleransın büyük olanıdır. Hedefe ulaşan adaylar tolerans kullananlara göre önceliklidir.
- Seçili yol mesafesi 50 km altında ise kısa, diğer durumlarda uzun sürüş geçmişi kullanılır. Her etapta rota modelinin tüketimi ile kişisel kWh/100 km tahmininin büyük olanı alınır. Düşük kayıtlı kullanılabilir kapasite varsa tüketim yüzdesi bu kapasiteyle sınanır. Ek tüketim farkı biriktirilir. Bu ihtiyat hesabı sabit duraklı bir duyarlılık sınamasıdır. Negatif payı olan aday önerilmez. Veri yetersizse asıl doğrulama korunur.
- İstasyon başına en az iki süre kaydı varsa ortalama bekleme eklenir. En az üç uygun DC kaydı varsa enerji ve gerçekleşen ortalama güçten tahmin edilen süre ile planlı şarj ve ek mola arasındaki pozitif fark kullanılır. Daha hızlı şarj varsayımıyla süre kısaltılmaz.
- En az üç deneme varsa aksama payı, başarısız girişim oranı × kullanıcı tarafından belirlenen dakika olarak puana girer. 20 dakika başlangıç varsayımıdır. Geçmişi olmayan istasyonlara düzeltme eklenmez. Bu durum iyimser tahmine yol açabilir.
- Tüm bedeller biliniyorsa puan, şarj bedeli + (düzeltilmiş dakika + aksama payı) × zaman değeri / 60 olarak hesaplanır. Bu puan fatura tutarı değildir. Eksik fiyat varsa tüm adaylar dakika üzerinden karşılaştırılır. Favori eşitliği bozar.
- Başlangıçtan alternatif, en az bir planlı istasyonu kullanmayan farklı bir doğrulanmış plandır. Arıza noktasından bu istasyona erişim doğrulanmış sayılmaz. Mevcut konum ve SOC ile yeniden planlayın.

## Doğrulama

165 otomatik test geçti. Chromium üzerinde sentetik adaylar ve benzetilmiş harita, yol ve hava servisleri kullanıldı. Canlı saha, gerçek navigasyon uygulamalarında rota takibi, kişisel veriler ve fiziksel telefon denenmedi.
# TOSUN v0.33.0 | İstasyon deneyimlerim

## v0.32.0 üzerinden kurulum

JSON yedeğinizi indirin ve önceki dağıtımı saklayın. Güncelleme paketindeki sekiz dosyayı aynı dizinde birlikte yayımlayın. index.html, app.js, sw.js, data-safety.js, epdk-center-ui.js ve epdk-center.css değişir. station-memory-model.js ve station-memory-ui.js eklenir. Aynı hesap ve site adresiyle devam edin. receipt klasörünü ve Firebase yapılandırmasını koruyun. Sekmeleri kapatıp yeniden açın. Sürüm etiketini, kilometreyi ve son şarjı kontrol edin. JSON içe aktarma gerekmez.

## İlk kullanım

Yolculuk → Türkiye Şarj İstasyonları → İstasyon rehberi → Detay → Deneyimlerim ve favoriler.

- Favori eklemek için şarj geçmişi gerekmez. İstasyon deneyimlerim bölümünde favorileri, deneyim bulunan istasyonları, başarısız denemeleri, WC veya yeme içme gözlemlerini filtreleyebilirsiniz. Diğer filtreler ve yakınlık yarıçapı geçerliliğini korur. Geçmişten aç seçimi bu filtrelerden bağımsızdır.
- Başarılı işlem için önce normal şarj formunda EPDK istasyonunu seçerek kaydedin. Eski bir kayıtta yalnız marka varsa ilgili şarj kaydını düzenleyip doğru istasyonu bağlayın. Marka veya serbest konum metni tek başına yeterli değildir.
- Kayıtlı şarjı değerlendir seçeneğinde oturumu seçip bekleme, erişim, imkânlar ve notu girin. Her şarj için tek değerlendirme eklenebilir. Bekleme bilinmiyorsa boş bırakın. Beklemediyseniz 0 girin.
- Başarısız girişim için Şarj edemedim seçeneğini, Türkiye saatini ve nedeni girin. Aynı istasyon ve dakikada ikinci deneme kaydı engellenir. Deneyim geçmişinden düzenleme ve silme işlemleri asıl şarjı değiştirmez.
- Bir şarj silinir veya başka istasyona bağlanırsa eski değerlendirme hesap dışında kalır. Ayarlardaki tutarlılık taramasında kontrol edebilirsiniz.

## Hesaplama ve sınırlar

Kişisel başarı oranı, bağlı başarılı şarj sayısının bu şarjlar ve kaydedilmiş başarısız denemelerin toplamına oranıdır. Şarj sayımı için pozitif enerji veya geçerli SOC artışı gerekir. Aynı kimlikli ya da aynı istasyonda aynı dakika, enerji ve tür bilgisine sahip olası tekrarlar tek sayılır. Önceki sahip ve özel sağlayıcı kayıtları kapsam dışıdır. Bir ziyarette farklı dakikalardaki ayrı denemeler ayrı sayılır.

AC ve DC ortalama güçleri, geçerli kWh toplamı × 60 / dakika toplamı ile ayrı hesaplanır. 500 kW üzerindeki olağandışı oturum ortalamaları güç hesabına girmez. İstasyonun sunabileceği azami güç ve canlı müsaitlik bu hesapla belirlenemez. İmkânlar geçmişteki gözlemleri, erişim ise son bildirilen değerlendirmeyi gösterir. Kişisel filtreler EPDK verisini ve rota sıralamasını değiştirmez.

Şema 25 korunur. Yeni kayıtlar araç verisindeki isteğe bağlı stationMemory alanında saklanır. JSON yedeğine ve mevcut eşitleme akışına dahildir. Eski bir JSON yedeğini geri yüklemek sonradan eklenen deneyimleri kaldırabilir. Geri dönüş öncesinde yeni JSON yedeği alın ve önceki altı uygulama dosyasını birlikte geri yükleyin.

## Doğrulama

157 otomatik test geçti. Chromium ile örnek istasyonlar kullanılarak 320, 390, 430, 768 ve 1440 piksel genişliklerde deneyim penceresi kontrol edildi. Ana ekran ve kişisel menzil testleri de geçti. Gerçek kişisel kayıtlar, canlı Firebase, canlı EPDK ve fiziksel telefon denenmedi.
# TOSUN v0.32.0 | Kişisel tüketim ve menzil

## Güncelleme

v0.31.0 kullanıyorsanız JSON yedeğinizi indirin ve mevcut dağıtımı arşivleyin. Güncelleme paketindeki altı dosyayı aynı dizinde birlikte yayımlayın. index.html, app.js, dashboard-v26.css ve sw.js değişir. personal-range-model.js ile personal-range-ui.js eklenir. Mevcut receipt klasörünü, Firebase yapılandırmasını ve site adresini koruyun. Açık sekmeleri kapatıp yeniden açın. Sürüm etiketini, kilometreyi ve son şarjı kontrol edin. Şema 25 değişmedi. İçe aktarma gerekmez. Geri dönmek için önceki dört dosyayı birlikte yükleyin.

## Kullanım

Ana ekran → Araç durumu → Kişisel menzil. SOC ve güncelleme zamanını kontrol edin. Mesafe grubu ve sıcaklık isteğe bağlıdır. 0 °C seçimi −5 ile +5 °C arasındaki sıcaklığı kayıtlı sürüşlere bakar. 50 km eşiği yalnızca mesafe ayrımıdır. Kısa sürüşlerin tamamı şehir içi kabul edilmez. Filtreler yalnız bu karşılaştırmayı etkiler. Sürüş ekle bağlantısıyla tarih, km, ortalama tüketim ve biliniyorsa dış sıcaklığı kaydedin.

Ana ekrandaki genel tahmin ile yeni panel farklı veri seçimi nedeniyle farklı sonuç verebilir. Rota hesabına ikinci kez sıcaklık etkisi uygulanmaması için değerler otomatik aktarılmaz. Sürüş kayıtlarıyla şarj enerjisi birbirine eklenmez. Nominal kapasite kullanıldığında menzil iyimser kalabilir.

## Yöntem

- Son 365 takvim günü içinde kullanıcının sürüşleri ve tamamlanmış sürüş dönemleri değerlendirilir. Mevcut veri modelinin sahiplik, tekrar ve çakışma denetimleri korunur. Filtresiz grupta teyitli sayaçlardan eksiksiz kapanan şarj çevrimleri de tek gözlem olarak sayılır. Bir çevrimin toplam mesafesi tek bir sürüş veya tek sıcaklık olarak yorumlanmaz.
- En az beş kayıt, üç ayrı bitiş günü ve 300 km aranır. Ağırlık min(km, 200) × 0,5^(yaş / 90 gün) olarak hesaplanır. Eşikler tasarım tercihleridir.
- Kullanılabilir enerji, kapasite ile rezerv üzerindeki SOC payının çarpımıdır. Kalan km, 100 × enerji / kişisel tüketim olarak hesaplanır ve aşağı yuvarlanır.
- En yeni 30 gözlem için yalnız başlangıç gününden önce biten kayıtlarla yeniden tahmin yapılır. En az üç yeterli sınama varsa ortalama mutlak tüketim hatası ve tahmine göre mutlak göreli hataların 90. yüzdeliği gösterilir. Bu değerler varış SOC hatasını ölçmez.
- İhtiyat payı mesafe ağırlıklı göreli karekök ortalama sapma, varsa sınama hatalarının 90. yüzdeliği ve %15 alt sınırının en büyüğüdür. Üçten az sınamada alt sınır %20 olur. Sapma %40'ı aşarsa menzil bastırılır. Sonuçlar istatistiksel güven aralığı değildir.

## Kontrol

Örnek senaryo görseli sentetik kayıtlarla hazırlanmıştır. Kayıtlı kapasite 84 kWh, SOC %80 ve rezerv %15 varsayılmıştır. 23 kWh/100 km ortalamada 237 km, %20 ek tüketimle 197 km elde edilir. Bunlar araca ait ölçüm sonuçları değildir. Canlı hesap, fiziksel telefon ve gerçek yol tüketimi henüz doğrulanmadı.
# TOSUN v0.31.0 | Belgeden şarj girişi

## Kurulum

v0.30.0 üzerinde JSON yedeği alın. Eski dağıtımı saklayın. Güncelleme paketini açarak index.html, app.css, sw.js, receipt-model.js, receipt-ui.js ve receipt klasörünü birlikte sitenin ana dizinine yükleyin. Klasör adını ve dosya yollarını değiştirmeyin. Firebase yapılandırmasını ve mevcut site adresini koruyun. GitHub Pages gibi HTTPS sunucusu kullanın. PDF modülleri için .mjs dosyaları JavaScript olarak sunulmalıdır. İlk kurulumda internet gerekir. Açık sekmeleri kapatıp uygulamayı yeniden açın. Sürümü ve kayıtlarınızı kontrol edin. Şema 25 değişmedi. Önceki sürüme dönüş için önceki index.html, app.css ve sw.js dosyalarını birlikte geri yükleyin.

## Kullanım

1. Şarj ekle ekranında yeni kayıtta Fatura veya ekran görüntüsünden şarj ekle bölümünü açın.
2. Tek oturumu içeren JPEG, PNG, WebP veya PDF seçin. Sınır 15 MB. PDF'de yalnız seçili sayfa işlenir. Metin katmanı bozuksa görsel okuma kutusunu işaretleyin. PDF parola korumalıysa ilgili kısmın ekran görüntüsünü kullanın.
3. Belgeyi oku düğmesine dokunun. Alternatif olarak metni yapıştırıp Metni incele seçeneğini kullanın. Açık renkli zemin üzerinde net ve yatay yazı tercih edin.
4. Her adayın altındaki kaynak satırını orijinal belge ile karşılaştırın. Metni düzeltirseniz tekrar inceleyin. Çelişen alanlar seçilemez. İşaretlediğiniz değerleri forma aktarın. Eski bir kaydı düzenlerken aktarım kapalıdır.
5. Fatura kesim tarihi ile şarj başlangıcını, kW ile kWh değerini ve ücret ile birim fiyatı karıştırmayın. Başlangıç bulunamazsa formun varsayılan tarihi kalır. Kayıt dönemi, kilometre, EPDK sağlayıcısı ve istasyonu doğrulayın. Sağlayıcı değişirse istasyonu yeniden seçin. Kaydet düğmesini yalnız kontrol sonrası kullanın.

## Kapsam

Tarih ve saat, EPDK listesindeki eşleşen marka, AC/DC, enerji, toplam ödeme, süre, başlangıç ve bitiş SOC, maksimum güç için aday üretilebilir. Süre en yakın dakikaya yuvarlanır. Birden fazla oturum içeren toplu faturaları tek tek ayırın. Aynı başlangıç dakikası ve enerjiye sahip kişisel kayıt varsa belge aktarımı durur. Bu kontrol tüm olası tekrarları yakalamaz.

Türkçe OCR ve PDF.js yerel uygulama kaynaklarıdır. Belge ve metin araç verisine eklenmez. Kaydedilen form alanları mevcut bulut eşitlemesine tabidir. Paylaşılan cihazda Belgeyi temizle düğmesini kullanın.

140 Node testi geçti. Chromium'da 390 px genişlikte sentetik tek oturum PDF ve PNG ile sekiz aday doğrulandı. PNG'den forma aktarım denendi. Ana ekran ayrıca altı farklı genişlikte kontrol edildi. Canlı Firebase, gerçek operatör şablonları ve fiziksel iPhone doğrulanmadı.
# TOSUN v0.30.0 | Bugün

## v0.29.0 üzerinden kurulum

Önce mevcut JSON yedeğini indirin ve önceki uygulama dosyalarını saklayın. Güncelleme paketindeki beş dosyayı aynı dizine birlikte yükleyin. index.html, sw.js, dashboard-v26-model.js, dashboard-v26-ui.js ve dashboard-v26.css dosyaları değişir. Aynı site adresini, hesabı ve Firebase ayarlarını koruyun. Açık sekmeleri kapatıp yeniden açın. Site verilerini temizlemeyin. Şema 25 korunur. JSON içe aktarma gerekmez. Geri dönüş için aynı beş dosyanın önceki sürümünü birlikte yükleyin.

## Ana ekran

Araç durumu kayıtlı verilere dayanır. SOC kayıt zamanı bilinmiyorsa hareket öncesi doğrulayın. Menzil mevcut hesaplama modelindeki rezerv seviyesine kadardır. Şarj ekle kayıt formunu, Rota planla seyahat ekranını, Km ve SOC hızlı giriş alanını, Yakınımda ise istasyon merkezinin yakın istasyon bölümünü açar. Konum için ayrıca Konumumu kullan düğmesine dokunun. Kalibrasyon bağlantısı ayarlardaki karşılaştırma panelini açar.

Son şarj geçmişin tamamından gelir. Enerji ve gider bugünü ve önceki 29 takvim gününü kapsar. Önceki sahip ve ileri tarihli günler dışlanır. Eksik kayıtlarda toplam yalnızca bilinen değerlerden oluşur. Sıfır fiyat geçerlidir. Enerji istasyondan alınan miktardır. Dönem seçicisi aşağıdaki ayrıntılı analizlere uygulanır. Olası çift kayıtlar için ayarlardaki tutarlılık kontrolünü kullanın.

## Kurulum sonrası kontrol

Son kilometreyi, kayıtlı SOC değerini, görevleri ve kişisel kısayolları karşılaştırın. Telefonun dikey görünümünde dört düğmenin doğru ekranları açtığını kontrol edin. 133 otomatik test geçti. Gerçek mobil tarayıcı, canlı Firebase ve GPS saha testi yapılmadı.
# TOSUN v0.29.0 | T10X profili ve enerji kalibrasyonu

## Kurulum

v0.28.0 kullanıyorsanız JSON yedeğinizi indirin, mevcut dağıtımı arşivleyin. Güncelleme paketindeki altı dosyayı aynı dizine birlikte yerleştirin. index.html, sw.js, app.js ve vehicle-identity-ui.js değişir. calibration-model.js ve calibration-ui.js eklenir. Hesap, adres ve Firebase ayarlarınızı koruyun. Tam kaynak paketinde önceki sürümün yapılandırma dosyaları da vardır. Site verilerini silmeyin. Sekmeleri kapatıp yeniden açın. Sürüm etiketini, kilometreyi ve son şarjı kontrol edin. Şema 25 aynıdır. İçe aktarma gerekmez.

## Kullanım

1. Dijital araç dosyasında araç kimliğini düzenleyin. T10X şablonu yalnızca boş alanları doldurur. Varyant ve donanımı kontrol ederek kaydedin. Tescil günü ve plaka otomatik girilmez.
2. Ayarlarda Araç profili ve enerji kalibrasyonu bölümünü açın. Son 365 gün içinde SOC artışı en az 30 puan olan kendi oturumlarınız incelenir. Geçersiz tarihler, eksik enerji, kimlik veya zaman-km-enerji-SOC tekrarı ve 20–150 kWh dışındaki hesap sonuçları dışlanır. AC ve DC için ayrı ayrı en az beş uygun oturum varsa medyan ve çeyrekler gösterilir. Bu eşikler uygulama tercihidir.
3. Tahmini batarya enerjisi istasyon kWh değeriyle kayıtlı verim oranının çarpımıdır. Bu enerjiyi SOC artışının kesir karşılığına bölerek oturum kapasitesi tahmin edilir. Örneğin 50 kWh × 0,90 ÷ 0,50 = 90 kWh. Verim varsayımı değişince sonuç da değişir. Ortadaki %50 oturum dağılımını gösterir, istatistiksel güven aralığı değildir. SOH veya garanti değerlendirmesi için kullanmayın.
4. Mesafe ve tüketim örneklerini değiştirin. Deneme kapasitesi kaydedilmez. Karşılaştırma kayıtlı SOC ve rezervle çalışır. Aynı yolculuk için %80 başlangıç, %15 rezerv, 250 km ve 22 kWh/100 km varsayımında 88,5 kWh ile %17,85, 84 kWh ile %14,52 varış hesaplanır. 84 kWh örnek değerdir.
5. Doğrulanmış kullanılabilir kapasiteniz varsa araç ayarlarına kaydedin. Rota girdilerinde Yalnız kapasiteyi profilden al düğmesi diğer girdileri korur ve eski hesabı geçersiz kılar. Rotayı tekrar hesaplayın. Kullanılabilir kapasite boşsa referans kullanılır.

## Kontrol ve geri dönüş

128 otomatik test geçti. Arayüz testi benzetilmiş DOM ile yapıldı. Canlı oturum, gerçek şarj geçmişi ve saha koşulları doğrulanmadı. Önceki sürüme dönüş için önceki dört dosyayı birlikte geri yükleyin. İki yeni modül eski sürümde kullanılmaz. Kullanıcının kaydettiği ayarlar sürüm geri alındığında da kalır.
# TOSUN v0.28.0 | Veri bütünlüğü

## Güncelleme

1. Mevcut uygulamada JSON dışa aktarımı yapın. Dosyayı ayrıca saklayın. Son kilometre, şarj sayısı ve son servis kaydını not edin.
2. Mevcut dağıtımı yedekleyin. Aynı alan adı, dizin ve kullanıcı hesabını koruyun. Yalnızca app.js, data-safety.js, index.html ve sw.js dosyalarını birlikte güncelleyin. Kendi Firebase ayarlarınızı ve erişim kurallarınızı koruyun.
3. Açık uygulama sekmelerini kapatıp yeniden açın. v0.28.0 etiketini ve önceki kayıtları doğrulayın. Site verilerini silmeyin. Şema 25 korunur. Güncelleme için JSON yüklemek gerekmez.
4. Veri Güvenliği & Tutarlılık bölümünde Kayıtları Kontrol Et seçeneğini çalıştırın. Aynı kapsam, başlangıç zaman metni, km, enerji ve SOC değerleri eşleşen şarjlar inceleme için işaretlenir. Fişleri kontrol edin. Hiçbir kayıt otomatik silinmez. Tüm bulgular sayılır, ekranda hatalar önce olmak üzere ilk 40 gösterilir.
5. Beklenmeyen fark varsa kayıt girmeden önce önceki dört dosyayı birlikte geri alın. Tarayıcı verilerini temizlemeyin.

## Geri yükleme

JSON ve yerel kurtarma işlemleri kayıtların yerine geçer. Onaydan önce en çok 10 değişen liste sayısı gösterilir. Sayı eşitliği içerik eşitliği anlamına gelmez. Yapısal bozukluk, daha yeni şema, dönüşümde kontrol edilen listelerde eksilme veya yetersiz yerel alan işlemi durdurur. Tutarlılık uyarıları geçmiş kayıtlara erişimi engellemez. Tarayıcı indirmesinin tamamlandığını kullanıcı kontrol etmelidir. Bulut eşitlemesi açıksa geri yükleme buluta yansıyabilir. Deneme yedeğini canlı hesapta açmayın.

## Kapsam

Gerçek araç verileri, Firebase ve Drive üzerinde işlem yapılmadı. Tarayıcı ve canlı eşitleme saha kabulü bekliyor. Hesaplama ve rota modelleri aynen korundu. Otomatik test komutu `node --test tests/*.test.js`.
# v0.27.4b — Logo kütüphanesi kapasite düzeltmesi

- 750.000 karakterlik görsel verisi sınırı 6.000.000 ASCII bayta, toplam UTF-8 JSON sınırı 7 MB’a çıkarıldı; 300 marka kaydı sınırı korundu.
- Yeni 96×96 PNG görseller 14.000 karakteri geçmeyecek şekilde optimize edilir; orijinal dosya korunur. Eski logolar otomatik değiştirilmez.
- UID bazlı IndexedDB önbelleği, eski yerel önbelleğin korunması, kapasite göstergesi, 9 MB JSON yedek sınırı ve büyük Drive yedeği için yükleme oturumu. Drive arşiv işaretlemesi tek marka kaydına uygulanır.
- 116 otomatik test; 177 sentetik markalı kontrollü tarayıcı testi ve kaynak kataloğu regresyon testi. Gerçek Firebase, Google Drive ve tarayıcı IndexedDB saha kabulü yapılmadı. [Kılavuz](TOSUN_V0274B_LOGO_KAPASITE_KILAVUZU.md).

---

# v0.27.4a — Logo kaynak erişimi düzeltmesi

- CORS/ağ, HTTP ve zaman aşımı ayrımı; tek satırdan yerel dosya ile devam.
- Kaydedilmiş tam HTML sayfası ve görsel klasörü ile toplu marka eşleştirme. Mevcut logolar korunur.
- 114 önceki otomatik test ve yeni kontrollü Chromium kabul testi. Canlı kaynak erişimi doğrulanmadı. [Kullanım](TOSUN_V0274A_LOGO_KAYNAK_DUZELTME_KILAVUZU.md).

---

# v0.27.4 — Merkezi sağlayıcı logo kütüphanesi

- Firebase Realtime Database üzerinde UID kapsamlı küçük logo kütüphanesi ve güvenli marka bazlı eşitleme.
- Eski v0.27.3 yerel logolarını açık onayla kayıpsız aktarım; başka cihazdaki kayıtların üzerine otomatik yazılmaz.
- Google Drive özel orijinal görsel ve JSON yedek arşivi, ayrı 96×96 eski kopya seçeneği, yerel önbellek ve arşiv durumu.
- 114 otomatik test ve kontrollü Chromium kabul testi. Canlı Firebase/Drive doğrulaması kullanıcı kabulünde yapılır. [Kurulum ve kullanım](TOSUN_V0274_MERKEZI_LOGO_KILAVUZU.md).

---

# v0.27.3 — Güncel şarj fiyatları, harita etiketleri ve logo kataloğu

- Kampanya yöntemine göre açık alan etiketi ve güncel genel fiyat üzerinden canlı taslak hesap.
- EPDK soket bazında AC/DC fiyatları, geçerli kişisel/kampanyalı fiyat, bilinmeyen ve farklı fiyat aralığı; istasyon listesi, detay ve iki haritada yerel fiyat etiketleri.
- TümŞarjlar kaynak bağlantıları, yerel HTML katalog eşleştirmesi ve çoklu logo dosyası yükleme. Gerçek üçüncü taraf logoları pakete dahil edilmemiştir.
- Excel önizlemesi kullanıcı teyidinden önce yapılabilir; onay ve ücretsiz tarife kontrolü kaydetme aşamasında zorunludur.
- 108 otomatik test, kontrollü tarayıcı kabulü. [Kullanım ve sınırlar](TOSUN_V0273_FIYAT_HARITA_LOGO_KILAVUZU.md).

---

# v0.27.2 — Akıllı şarj tarifeleri, kampanya, kişisel hak ve marka simgeleri

- Genel fiyat geçmişinden bağımsız tarihli yüzde, tutar ve sabit fiyat kampanyaları; sağlayıcıya özel kişisel hak, araç marka/model, nominal güç, istasyon/soket ve saat koşulları. Teyitsiz uzatma ve indirim birleştirme yok.
- Uygun normal fiyat üzerinden otomatik indirim, süre dolunca normal fiyata dönüş; EV maliyet optimizasyonu, fiyat kontrolü ve uygulama içi son gün hatırlatmaları.
- Üç sayfalı XLSX export/import, hatada tamamı reddedilir. Eski Excel, genel tarife geçmişi ve gerçekleşen şarj tutarları korunur.
- Marka kısaltmaları ve kullanıcı yüklemeli logo; Trugo ve ZES için onaylı kaynak alımı. İki haritanın yakınlaştırılmış istasyon katmanlarına eklenen semboller. Gerçek logo dosyaları paketlenmemiştir.
- 105/105 otomatik test; izole DOM ve MapLibre simülasyonlu tarayıcı kabulü. Canlı kullanıcı kabulü gerekli.
- [Kullanım, kaynak ve kabul notu](TOSUN_V0272_TARIFE_KAMPANYA_LOGO_KILAVUZU.md).

---

# v0.27.1 — EPDK sağlayıcı/istasyon eşleştirme ve Excel tarife yönetimi

- Tarife özeti ve yeni şarj kayıtları, EPDK REST marka listesine dayanır. Eski kişisel adlar arşivde ve geçmiş kayıt eşleştirme panelinde korunur.
- Eski kayıtları topluca marka ile eşleştirme, kayıt bazında kesin EPDK istasyonu seçme ve yalnız kimliği değiştirme. Gerçekleşen tutar/enerji/SOC/km değişmez.
- AC/DC boş şablon + yürürlükteki tarifeleri gerçek XLSX olarak indir, düzenle, doğrula ve onayla. Fiyat sürümü geçmişi, boş/ücretsiz fiyat ayrımı, mükerrer ve hatalı veri kontrolleri korunur.
- 101/101 otomatik test ve iki kontrollü tarayıcı testi başarılı. Canlı kullanıcı kabulü bekleniyor.
- [Ayrıntılı kullanım ve kabul notu](TOSUN_V0271_TARIFE_EPDK_KILAVUZU.md).

---

# v0.27.0 — Kararlı bütünleşik EV yolculuk planlama ve aktarım altyapısı

- Bağımsız aktarım köprüsü ve doğrudan uygun planlar aynı aktarım panelini kullanır; GEZ teyitleri, yedek istasyonlar, etaplar ve dosyalar ortak.
- Bağımsız doğrulanmış geometriye göre sınırlı teknik geçişler, sağlayıcı ve SOC tutarlılık kontrolü. TomTom doğrudan aktarım izni bekleniyor.
- 98/98 otomatik test; sentetik tarayıcı testleri ve gerçek cihaz kabul sınırları: [Kullanım ve kabul kılavuzu](TOSUN_V0270_KILAVUZU.md).

# v0.26.8 — Akıllı navigasyon aktarım köprüsü, EV optimizasyonu ve cihaz konumu

- TomTom pilotunun doğrudan aktarım kısıtı korunur. Kullanıcı teyitli bağımsız noktalar ve EPDK verileriyle HeiGIT/OSRM üzerinde ayrı yol, rakım, hava, EV ve aktarım hesabı yapılır.
- Hızlı / Akıllı (varsayılan) / Derin şarj araması; tercih edilen şarj istasyonu varış SOC aralığı (15–20, değiştirilebilir) güvenli rezervden ayrıdır.
- Her iki haritada görünür cihaz konumu kontrolü; rota başlangıcı ve filtreler bağımsız kalır.
- [Ayrıntılı kullanım, sınırlar ve kabul testi](EV_AKILLI_AKTARIM_KOPRUSU_V0268_KILAVUZU.md).

# v0.26.7 — Navigasyon aktarım merkezi ve aktarım teşhisi

TOSUN planlar; harici navigasyon uygulaması kendi yolunu hesaplar. Aktarım engelleri görünür; ortak panel tek açılış işlevini kullanır. JSON çıktısı tüm noktaları, rota geometrisini ve SOC özetini de içerir. TomTom pilot kısıtı korunur. [Kullanım ve test kılavuzu](EV_AKTARIM_V0267_KILAVUZU.md).

# v0.26.6 — Akıllı Bakım ve Garanti Takip Merkezi

- Bakım takvimi ve kayıtlı kilometreye dayalı sınır tahminleri.
- Garanti/ek teminat durumları, aktif servis işleri, işlem kararları ve parça geçmişi tek merkezde.
- Mevcut sahiplik maliyeti uzlaştırması ve kaynak formlara kısayollar; yeni veri şeması yok.
- [Kullanım ve kabul testi kılavuzu](TOSUN_V0266_KILAVUZU.md).

# v0.26.5 — Bütünleşik servis ve arıza yaşam döngüsü, cihaz konumu ve TomTom anahtarı

- Dosyalar & gelişmeler: bağlı ziyaretler, işlemler, bekleyen işler ve gerekçeli durum geçmişi.
- Yolculuk haritasında izinli cihaz konumu ve doğruluk çemberi; isteğe bağlı takip.
- TomTom anahtarı ve pilot onayı isteğe bağlı olarak bu tarayıcıda hatırlanır, araç verilerine gönderilmez.
- [Kullanım ve kabul testi kılavuzu](TOSUN_V0265_KILAVUZU.md).

# v0.26.4 — Servis ve bakım görev eşitlemesi

Dashboard, Görev Merkezi ve hatırlatmalar servis kayıtlarının güncel durumundan üretilir. Eski randevu bildirimleri tarihçe olarak korunur; tamamlanmış arızalar veya bağlantılı tamamlanmış/iptal edilmiş randevular artık eski randevu uyarısı üretmez. Güncel planlı ziyaretler ve açık parça/takip kayıtları korunur. [Kullanım ve test kılavuzu](SERVIS_BAKIM_GOREV_KILAVUZU.md).

# v0.26.3 — Bütünleşik Çoklu Navigasyon Altyapısı

v0.26.3a–f tam kaynak paketi konsolidasyonu. Standart/Gelişmiş modda ortak navigasyon merkezi, bağımsız sağlayıcı özeti, hedef ve rezerv SOC durumu, TOSUN/TomTom karşılaştırması ve mevcut güvenli aktarım kapısı. Adaptif motor ve pilot kısıtları korunur; dış EV sonucu tekil EPDK eşleşmesi ile yalnız yeni durak taslağına alınabilir. Mevcut araç/Firebase veri modeli değişmez. [Kurulum, işleyiş ve kabul kılavuzu](EV_ORTAK_NAVIGASYON_KILAVUZU.md).

# v0.26.3f — Hedef Odaklı Adaptif EV Yolculuk Optimizasyonu

- Ayarlanabilir varış SOC toleransı (varsayılan 5 yüzde puan), rezerv ve zorunlu duraklar korunur.
- Gerçek duraklı alternatif yol üzerinde yeniden enerji, şarj ve meteoroloji hesabı; sınırlı alternatif aday araması.
- [Kullanım ve kabul testi kılavuzu](EV_HEDEF_ODAKLI_ADAPTIF_KILAVUZU.md).

# v0.26.3e — Güzergâh Doğrulama ve EV Plan Karşılaştırması

- [Kullanım ve kabul testi](EV_TOMTOM_EV_KARSILASTIRMA_KILAVUZU.md).
- Geometrik uyuşmazlıkta iki farklı sabitleme denemesi; TomTom için sıralı eşleşme, geometri uzunluk farkı, bağımsız EV karşılaştırması ve kontrollü EPDK durak taslağı aktarımı.

# v0.26.3d — Bağımsız EV Planlama Entegrasyonu

- TomTom Long Distance EV Routing v1 ayrı, salt okunur pilot; [kabul kılavuzu](EV_TOMTOM_BAGIMSIZ_EV_KILAVUZU.md).

# v0.26.3c — TomTom Arama ve Harita Katmanları

Bkz. [kullanım kılavuzu](EV_TOMTOM_ARAMA_HARITA_KILAVUZU.md).

# v0.26.3b — Akıllı Trafik Entegrasyonu

- TomTom canlı/tarihsel trafik, hareket saati, olay kesitleri, trafik gecikmesi ve sıralı mola süreleri. Gecikme ikinci kez eklenmez; gerçek durak doğrulaması ve bağımsız DEM korunur.
- Oturum içi trafik güncelliği, değişen hareket zamanı/modu ile rota geçersizliği; otomatik sorgu yok. Pilot arşiv/aktarım sınırları devam eder.
- v0.26.3a üzerine fark paketi. [Trafik ve kabul kılavuzu](EV_TOMTOM_TRAFIK_KILAVUZU.md). Araç veri şeması ve Firebase kuralları değişmez.

# v0.26.3a — TomTom Orbis v3 rota sağlayıcısı (pilot)

- Üçüncü rota sağlayıcısı; tarihsel trafik, sıralı etaplar, alternatifler, bağımsız DEM ve TOSUN EV doğrulaması. Mevcut OSRM ve HeiGIT korunur.
- Açık onay, varsayılan oturumluk anahtar (v0.26.5 ile isteğe bağlı cihazda hatırlama), ayrı 24 saat/30 UTC gün yerel kota koruması. TomTom geometrisi/planı pilotta arşive veya GEZ/GPX/GeoJSON aktarılmaz. Canlı servis ve lisans kabulü kullanıcıya bağlı.
- v0.26.2 üzerine fark paketi. [Kurulum, kota ve kabul kılavuzu](EV_TOMTOM_ORBIS_KILAVUZU.md). Firebase şeması ve güvenlik kuralları değişmez.

# v0.26.2 — Akıllı Tüketim ve Şarj Çevrimi Analizi

- Ortak bağımsız sürüş/sayaç aralığı hesabı: Dashboard, aylık rapor, sahiplik karşılaştırması ve kişisel EV kalibrasyonuna aynı sayaç çözümleyici. Şarj öncesi tüketim alanı isteğe bağlı; yeni çevrim kaydı oluşturmaz.
- Analizler ekranında kalıcı sayaç teyidi ve isteğe bağlı teyit başlangıcı; ayrı sahiplik kWh defteri teyidi korunur. Şarj çevrimleri, eksik/çakışan aralıklar, dönemsel ve sıcaklık grupları, CSV. Ay/tarih sınırları keyfi bölünmez. SOC tahmini ve istasyon enerjisi ayrı gösterilir.
- Mevcut v0.26.1 üzerine fark paketi. [Kurulum, hesaplama ve kayıt kılavuzu](TOSUN_AKILLI_TUKETIM_SARJ_CEVRIMI_KILAVUZU.md). Firebase şema sürümü, güvenlik kuralları ve yerel veri anahtarları değişmedi.

# v0.26.1 — Akıllı Güzergâh Doğrulama Optimizasyonu

- Seçilen adayın ilk nihai yol kontrolü yalnız gerçek olaylar ve varsa zorunlu keşif kısıtı ile; otomatik sabitleme yalnız uyuşmayan geçerli yol yanıtında. En fazla iki ek kontrollü deneme; koridor ve SOC güvenlik şartları korunur.
- Tek doğal ana yol etiketi, yaklaşık fark ölçütleri, açık onayla yeni ön plana geçiş ve yeniden doğrulama. OSRM yerel hız sınırı gözetilir. Mevcut kayıt ve veri şeması değişmez.
- v0.26.0 üzerine fark paketi. [Kurulum, akış ve kabul kılavuzu](EV_AKILLI_GUZERGAH_DOGRULAMA_KILAVUZU.md).

# v0.26.0 — Bütünleşik Akıllı Araç Yönetim Merkezi

v0.26.0a–e konsolide edildi. V4 Dashboard, araç kimliği, ekspertiz, bütünleşik belge/araç dosyası, zaman çizelgesi ve akıllı uyarılar korunur. Kararlı sürümde eksik sahiplik SOC’sinin mevcut km/SOC’yi sıfırlaması engellendi; statik PWA önbelleği uygulama kapsamına ayrıldı; araç dosyası ve belge listesi görünürken oluşturulur; salt okunur veri tutarlılık kontrolü genişletildi. Firebase veri şeması/kuralları ve yerel veri anahtarları değişmedi. [Kurulum, değişiklikler ve kabul kılavuzu](TOSUN_V0260_KARARLI_SURUM_KILAVUZU.md).

## v0.26.0e — Akıllı Uyarılar ve Kişiselleştirme

Kategori bazlı erken/öncelikli tarih-km uyarıları, kritik kaynak uyarılarının korunması, kişisel km görevleri ve V4 Dashboard görünüm tercihleri. Kurulum ve sınırlar: [TOSUN_AKILLI_UYARILAR_KILAVUZU.md](TOSUN_AKILLI_UYARILAR_KILAVUZU.md). Mevcut araç verilerini, Firebase kurallarını ve yerel DEM verilerini silmeyin.

# v0.26.0d - Araç yaşam döngüsü ve zaman çizelgesi

Aracım menüsünde salt okunur kronolojik araç geçmişi, tarih/km ve kategori filtreleri, ayrı plan/sınır görünümü, mevcut maliyet mutabakatı, belge referansları ve filtreli CSV. Onaylı V4 Dashboard kartları ve mevcut kayıt modelleri korunur. Kurulum ve kabul: `TOSUN_ARAC_YASAM_DONGUSU_KILAVUZU.md`.

# v0.26.0c - Bütünleşik araç dosyası ve belge merkezi

- Kategori ve kayıt bazlı araç dosyası, belge referansları ve mevcut kaynak bağlantıları; filtre, ilişki kontrolü, mükerrer önleme ve CSV.
- MTV dönem/ödeme takibi ve yol yardım kapsamı/tarih/km kayıtları, görev merkezi entegrasyonu. Mevcut giderler ikinci kez sayılmaz, tarihler tahmin edilmez.
- v0.26.0b üzerine fark paketi. 63 JS ve ilgili üç Chromium kabul testi başarılı. [Kurulum ve kabul kılavuzu](TOSUN_BUTUNLESIK_ARAC_DOSYASI_KILAVUZU.md).

# v0.26.0b - Dijital Araç Kimliği, Ruhsat, Ekspertiz ve Yakın İstasyonlar

- Onaylı Dashboard V4 üzerinde ruhsat ve ekspertiz kayıtları, tarih/km, özel bilgi maskeleme, mevcut belge arşivi ilişkileri.
- İstasyon merkezinde isteğe bağlı cihaz konumu, yerel EPDK verisi ile kuş uçuşu mesafe, yarıçap ve mevcut filtreler.
- Önceki Firebase/JSON, enerji, navigasyon ve DEM depolama sistemleri korunur. Kurulum: `TOSUN_ARAC_KIMLIGI_YAKIN_ISTASYON_KILAVUZU.md`.

# v0.26.0a — Yeni Dashboard ve Navigasyon Menüsü

- Onaylı V4: yedi ana kart, kayıtlı tarih/km bilgileri, 12 araç dosyası alt kartı, masaüstü sol menü ve mobil alt menü. Eski menüler, hızlı kayıt ve teknik analizler korunur.
- Gerçek mevcut araç/enerji/maliyet/görev modellerinden salt okunur özet; eksik değerler belirtilir. Ruhsat ve ekspertiz yapılandırması v0.26.0b, MTV/yol yardım yapılandırması sonraki aşamalar. Yeni Firebase şeması yok; kısayollar cihaz ve hesap bazında yerel tercih olarak saklanır.
- v0.25.0d üzerine fark paketi. 60 JS ve 13 Chromium test paketi başarılı (simüle dış servisler/kimlik/depolama; gerçek cihaz kabulü gerekli). [Kurulum ve kabul kılavuzu](TOSUN_DASHBOARD_V26_KILAVUZU.md).

# v0.25.0d — Çevrimdışı DEM entegrasyonu

- OSRM için yerel Copernicus GLO-90 ve karma rakım modları; 1° rasterlar IndexedDB, gerçek yol örneklerinde bilineer enterpolasyon. Tam yerel kapsamda rakım HTTP 0, karma modda yalnız eksikler mevcut çevrimiçi önbellek/kotaya gider. Eksik yerel profilden EV hesabı yapılmaz.
- Windows paket hazırlama: `tools/prepare_offline_dem.py` / `.cmd`. Kaynak veri bu fark ZIP'inde yoktur; Ankara, Ankara–Aydın ve Türkiye kutusu seçenekleri, özel eksik parça listesi.
- c üzerine fark güncellemesi. [Çevrimdışı DEM kurulum, veri kaynağı ve kabul kılavuzu](EV_CEVRIMDISI_DEM_KILAVUZU.md).

# v0.25.0c — Bütünleşik Akıllı Yolculuk Asistanı

- c1–c5-r1 geliştirmeleri tek beş aşamalı canlı iş akışında: duraklar, isteğe bağlı alternatif/EV karşılaştırması, EV planı, son kontrol, GEZ/harita aktarımı. Aşama kısayolları mevcut denetleyicileri çağırır; yeni hesap motoru veya otomatik API sorgusu yoktur.
- Alternatif önizleme açıkken standart doğrulama, kayıt ve aktarım engellenir; mevcut plan saklanır ve yeni sorgu olmadan geri dönülebilir. SOC teyidi standart karşılaştırma ve normal hesap için aynı kesin değer kontrolünü kullanır. Başarısızlık nedeni üst panelde görünür.
- Fark paketi v0.25.0c5-r1 üzerine; c serisi toplu fark paketi v0.25.0b-r2 üzerine uygulanabilir. Firebase, yerel GEZ kayıtları, API kota/kalıcı DEM ve enerji motorları korunur. [Bütünleşik akış ve kabul kılavuzu](EV_BUTUNLESIK_AKILLI_YOLCULUK_KILAVUZU.md).

> **v0.25.0c5-r1:** Gerçek iPhone testinde çalışan GEZ koordinat kopyala/yapıştır yöntemi ön plana alındı. Her hedefte kopyalama ve manuel ekleme teyidi; hesap ve yolculuk kimliğine bağlı yerel kayıt; deneysel paylaşım ayrı. [Manuel GEZ aktarım kılavuzu](EV_GEZ_MANUEL_AKTARIM_KILAVUZU.md).

> **v0.25.0c5 güncellemesi:** GEZ için tekil konum URL paylaşımı, Google Maps üzerinden aktarım alternatifi, kullanıcı teyitli sıralı hedef takibi ve yedek DC konumu paylaşımı. Doğrudan Togg API/araç teslimi doğrulanmadı. [GEZ köprüsü ve iPhone kabul kılavuzu](EV_TRUMORE_GEZ_KOPRUSU_KILAVUZU.md).

> **v0.25.0c4-r2 güncellemesi:** Navigasyon aktarımı varsayılan olarak gerçek yolculuk noktalarını içerir. Keşif geçişi veya bütün teknik sabitlemeler isteğe bağlıdır. Yedek EPDK CCS adayları ayrı listelenir; otomatik aktarılmaz. Ayrıntılar: [sade aktarım ve yedek istasyonlar](EV_SADE_AKTARIM_KILAVUZU.md).

> **v0.25.0c4-r1 güncellemesi:** OSRM etap sınırı kontrolü, metre bazlı sınırlı uzlaştırma ve çakışan isteğe bağlı teknik nokta için tek kontrollü tekrar. Ayrıntılar: [OSRM etap düzeltme kılavuzu](EV_OSRM_ETAP_DUZELTME_KILAVUZU.md).

## v0.25.0c4 — Güzergâh sabitleme motoru

- Seçili alternatifin keşif noktası, yol tercihleri ve sıralı otomatik DC durakları ile en fazla iki nihai yol denemesi; adaptif teknik geçişler, sınırlı yerel DC sapması ve aralık bazlı geometri doğrulaması. Teknik geçişler gerçek mola veya şarj değildir.
- Nihai EV hesabı gerçek yol mesafe/sürelerini kullanır. Korunamayan yol kırmızı kesikli gösterilir; harita özetinde neden, aktarımda doğrulanmış teknik noktalar. Şarjsız seçili alternatif için de nihai kontrol gerekir.
- Kullanıcı zorunlu nokta listesini değiştirirse aday yeniden seçilir. Firebase ve kota/rakım kayıtları korunur. v0.25.0c3-r2 üzerine fark paketi. [Kullanım, sınırlar ve kabul testi](EV_GUZERGAH_SABITLEME_KILAVUZU.md).

## v0.25.0c3-r2 — Harita özeti eşitleme düzeltmesi

- Manuel keşif noktası seçilince haritada teknik nokta ve hesaplanmamış keşif taslağı görünür. Yol sorgusu sonuçlanınca manuel aday varsa otomatik vurgulanır. Harita çizgisi veya kart seçimi ilgili adayın mesafe ve sürüş süresini gösterir; EV karşılaştırması bitince yalnız uygun adayın tahmini EV değerleri gösterilir.
- Seçilen gerçek adayın çizgisi normal hesaplamadan önce de görünür. Önizlemede eski planın enerji/SOC değerleri, doğrulama ve aktarım kısayolları kullanılmaz. Eski aktif plan kullanıcı seçimine kadar korunur. Görünüm değişince normal plan özeti döner. Yeni API sorgusu, kayıt veya kota değişikliği yoktur.
- c3-r1 üzerine fark paketi. [Kabul adımları](EV_HARITA_OZET_DUZELTME_KILAVUZU.md).

## v0.25.0c3-r1 — Akıllı alternatif güzergâh keşfi

- Doğal adaylar yetersizse uzun etaplarda en fazla dört ek yol isteğiyle HeiGIT yol tercih filtreleri ve geometrik koridor denemeleri. 2/3 aday hedefi, keşif mesafe sınırı, elle harita/koordinat geçişi, ret açıklamaları. Teknik noktalar kullanıcı duraklarına dönüşmez. c3 EV ön hesabı korunur; c4 nihai güzergâh sabitleme henüz yoktur. [Kullanım ve kabul kılavuzu](EV_AKILLI_GUZERGAH_KESFI_KILAVUZU.md).

## v0.25.0c3 — Akıllı EV rota karşılaştırması

- En fazla üç gerçek aday için aynı araç ve şarj stratejisiyle bağımsız EV ön tahmini; varsayılan hava hariç, isteğe bağlı hareket saati meteorolojisi; ortak kota ve rakım önbelleği. Enerji, SOC, süre, duraklar ve bilinen yol üzeri maliyetler karşılaştırılır. Ön tahmin aktif planı değiştirmez; seçili aday normal ve nihai kontrole geçer. [Kullanım ve kabul kılavuzu](EV_AKILLI_ROTA_KARSILASTIRMA_KILAVUZU.md).

## v0.25.0c2 — Alternatif rota üretim motoru

- Durak sihirbazından veya planlayıcıdan aynı sıralı duraklar için iki sağlayıcının gerçek yol adaylarını isteyin. En çok üç farklı yol; benzer geometri birleştirme, renkli harita, seçili gerçek yolun ilk planlamada yeniden kullanılması. c3 enerji karşılaştırması ve c4 güzergâh sabitleme henüz yoktur. Ayrıntılar: `EV_ALTERNATIF_ROTA_KILAVUZU.md`.

## v0.25.0c1 — Etkileşimli harita ve durak sihirbazı

- Önceden hesaplanmış rota olmadan başlangıç, varış, geçiş, ziyaret, konaklama ve zorunlu EPDK CCS durakları için harita üzerinden soru-cevap taslağı. Serbest durak sıralaması, gerçek istasyon ve güç/sağlayıcı kontrolü, sabit net şarj süresi/SOC, eş zamanlı/ardışık mola.
- Uygulayana kadar rota, rakım ve meteoroloji sorgusu yapılmaz; girdilere aktar veya uygula ve hesapla seçenekleri. İptal mevcut planı korur. Eski etap bazlı düzenleyici ve r2 kota/önbellek altyapısı korunur.
- v0.25.0b-r2 üzerine fark paketi. [Durak sihirbazı kullanım ve kabul kılavuzu](EV_DURAK_SIHIRBAZI_KILAVUZU.md).

## v0.25.0b-r2 — Rakım önbelleği verimlilik analizi ve performans iyileştirmesi

- Ön planlama, nihai doğrulama ve karşılaştırma için benzersiz koordinat eşleşmesi, gönderilen HTTP/koordinat, teorik önlenen paket ve süre ölçümleri; başarısızlık, iptal ve tam profil tekrarları ayrı. Adaptif sıklaştırma aynı işlemde yeni alınmış noktaları tekrar tasarruf saymaz.
- Hesap bazlı cihaz istatistiği (konum/rota adı yok), yaş ve kapasite analizi, 60 işlem geçmişi, yerel koordinat haritası (altlık veya ağ çağrısı yok). Mevcut b4 kayıt anahtarları ve r1 kota/örnekleme davranışı korunur. Tekrar okumalarda ayrıştırma ve sıralama iyileştirildi.
- v0.25.0b-r1 üzerine fark paketi. [Kullanım, ölçüt tanımları, sınırlamalar ve kabul testi](EV_RAKIM_VERIMLILIK_KILAVUZU.md).

## v0.25.0b-r1 — Akıllı rakım örnekleme ve kota optimizasyonu

- Ekonomik 2.000 m, varsayılan Dengeli 1.000 m, Hassas 500 m hedefi; ölçülmüş belirgin ortalama eğimlerde tek sıklaştırma turu. Eski kayıtlar aynı koordinatlarda veya yol üzerinde 0,15 m yuvarlama toleransıyla örnek olarak tekrar kullanılır; yakın yollar karıştırılmaz. Gerçek örnek aralığı ve yeni/önbellek sayıları gösterilir.
- Ortak yerel kota sınırları değişmedi. Rakım sorgularına 60 birim hava payı, 1–100 noktalık dinamik paket, ön analiz ve yerel kota / sunucu 429 ayrımı eklendi. Eski önbellek ve sayaç anahtarları korunur.
- Ekonomik/Dengeli ön plan nihai doğrulama değildir; OSRM nihai 500 m kontrolü, şarjsız ön planlarda da uygulanır. v0.25.0b üzerine fark paketi. [Kurulum, teknik sınırlar ve kabul testi](EV_AKILLI_RAKIM_KOTA_KILAVUZU.md).

## v0.25.0b — Çoklu rota sağlayıcı yönetimi

- Aktif Firebase hesabı için cihazda yol/rakım sağlayıcı seçimi hatırlanır; varsayılan HeiGIT. API anahtarı ve koordinat bu tercih kaydına yazılmaz.
- Yerel Open-Meteo bütçesi, servis bekleme kilitleri ve HeiGIT anahtar varlığıyla alternatif önerilir. Otomatik geçiş/yeniden deneme yoktur; kullanıcı onayı ile seçim değişir, duraklar korunur, eski doğrulama temizlenir.
- Aynı sıralı noktalar için açık istekle HeiGIT–OSRM karşılaştırması: mesafe, sürüş süresi, rakım, tırmanış/iniş, mevcut güncel EV girdileriyle hava/şarj hariç enerji ve şarjsız SOC, tek ölçümlük servis süreleri. Karşılaştırma mevcut planı değiştirmez. Geçerli aktif yol önbelleği kullanılır; alternatif ayrı sorgulanır. Kısmi başarısızlık açıkça gösterilir.
- b4 kalıcı rakım/kota anahtarları ve araç/Firebase veri şeması korunur. v0.25.0b4 üzerine fark paketi. [Kullanım, sınırlar ve kabul testi](EV_COKLU_ROTA_SAGLAYICI_KILAVUZU.md).

## v0.25.0b4 — Kalıcı rakım önbelleği ve bütünleşik API kota yönetimi

- Hesap bazlı, isteğe bağlı cihaz rakım önbelleği: 365 gün, 30.000 nokta, tam koordinat eşleşmesi, geçerli paketlerin ayrı kaydı.
- Open-Meteo rakım/hava için ortak kalıcı yerel bütçe ve 429 kilidi; OSRM/HeiGIT ayrı izleme; mevcut EPDK/OCM kuralları korunur.
- API ayarlarında kota/önbellek paneli, silme ve yenileme. Firebase/araç veri şeması değişmedi. b3-r1 üzerine fark paketi. [Kurulum ve kabul testi](EV_API_KOTA_ONBELLEK_KILAVUZU.md).

## v0.25.0b3-r1 — Rakım HTTP 429 düzeltmesi

500 m hedef örnekleme korunur. 500 yeni koordinat/61 saniye yerel güvenlik bütçesi, HTTP 429 bekleme kilidi, başarılı paketlerin oturumluk nokta önbelleği ve standart modda ilerleme mesajları eklendi. Uzun rotalarda kota beklemeleri normaldir. Tüm verileri yeniden sorgula önbelleği atlar fakat kota korumasını atlamaz. Firebase ve kayıt şeması değişmedi. Ayrıntılar: `EV_BAGIMSIZ_RAKIM_KILAVUZU.md`.

## v0.25.0b3 — Bağımsız rakım sağlayıcı mimarisi

- OSRM yol geometrisi Open-Meteo / Copernicus DEM GLO-90 arazi rakımıyla zenginleştirilir. Standart EV planlama, enerji/SOC, meteoroloji, şarj optimizasyonu ve aynı sağlayıcılarla nihai dinamik doğrulama etkinleşir.
- Her etap yaklaşık 500 m aralıkla örneklenir; 2.400 örnek tavanı, 100 koordinat/paket, sıralı istek, aynı koordinatın tek rota içinde tekrar sorgulanmaması. Geometri ve durak sırası korunur; enterpolasyon bilgisi gösterilir. Köprü/tünel ve kısa eğim sınırlamaları vardır.
- Bağımsız bağlantı testi, rakımsız yol seçeneği, geçersiz/kısmi profilin reddi, yalnız rakımı yeniden deneme, oturumluk önbellek ve iptal desteği. Varsayılan HeiGIT ve adres arama davranışı korunur.
- v0.25.0b2 üzerine fark paketi. Firebase ve araç kayıtları değiştirilmez. [Kurulum / kabul testi](EV_BAGIMSIZ_RAKIM_KILAVUZU.md).

---

## v0.25.0b2 — OSRM rota sağlayıcı entegrasyonu

- HeiGIT varsayılan ve rakımlı rota sağlayıcısı olarak korunur. Akıllı EV Seyahat Asistanı > Rota servisi ve API ayarları bölümünden OSRM (anahtarsız / deneysel) açık oturum için seçilebilir.
- OSRM `route/v1/driving`, GeoJSON tam geometri, adım ve etap bilgileri ile `tosun-road-v1` modeline dönüştürülür. Tekrar geçilen yollar ve sıralı duraklar korunur; sağlayıcılar arası otomatik geçiş yapılmaz.
- Standart modda OSRM yalnız yol hesaplar; hareket SOC teyidi veya HeiGIT anahtarı istemez. Harita, yol mesafesi/süresi, etaplar, ziyaret molaları ve uygun EPDK CCS koridoru kullanılabilir. Rakım, enerji/SOC, otomatik şarj planı ve nihai EV doğrulaması b3 aşamasına kadar kapalıdır.
- Ayarlar > API ve Servis Ayarları > OSRM bağlantı testi ayrı çalışır. Metin adres araması hâlâ HeiGIT/Pelias gerektirir; koordinat girişi anahtarsızdır.
- Kamu demo servisi hafif kişisel kullanım içindir; sayfa başına 1,1 saniye asgari istek aralığı, tek eşzamanlı istek, önbellek, zaman aşımı ve otomatik yeniden deneme olmaması. Canlı trafik ve servis garantisi yoktur. [Kullanım koşulları](https://routing.openstreetmap.de/about.html).
- v0.25.0b1-r1 üzerine fark paketi. Firebase, güvenlik kuralları, araç veri şeması ve mevcut kayıtlar değişmez. [Kurulum / kabul testi](EV_OSRM_KILAVUZU.md).

## v0.25.0b1 — Ortak rota sağlayıcı mimarisi

- Tek HeiGIT adaptörü üzerinden ilk rota, taze duraklı doğrulama ve API bağlantı testi; `tosun-road-v1` ortak geometri/etap sözleşmesi.
- Sağlayıcı, servis adresi ve profil bazlı oturum önbelleği; doğrulamada sağlayıcı kimliği sabit. Anahtar değişiminde plan/istekler iptal edilir. Mevcut EV hesaplamaları ve harita arayüzü korunur.
- r1: geçersiz rakım tipleri sıfıra dönüştürülmez; eksik rakımda enerji ve nihai SOC hesabı engellenir. Service Worker önbelleği yenilenir.
- OSRM ve bağımsız rakım sonraki aşamalarda etkinleştirilecek. v0.25.0a1 veya mevcut v0.25.0b1 üzerine fark paketi. [Teknik kılavuz ve kabul testi](EV_ROTA_SAGLAYICI_KILAVUZU.md).

## v0.25.0a1 — Harita merkezli seyahat planlayıcı

- Masaüstünde dar, bağımsız kaydırılabilir giriş paneli ve geniş etkileşimli harita.
- Standart ve gelişmiş mod aynı kontrolleri kullanır; rota, enerji, doğrulama ve çoklu navigasyon aktarımı korunur.
- Harita yalnızca aktif planlayıcıda; masaüstünde otomatik, mobilde isteğe bağlı açılır. Türkiye geneli istasyon katmanı otomatik yüklenmez.
- Harita üzerindeki özet mevcut rota/plan değerlerinden alınır.
- Kurulum ve kabul adımları: [EV_HARITA_MERKEZLI_PLANLAYICI_KILAVUZU.md](EV_HARITA_MERKEZLI_PLANLAYICI_KILAVUZU.md).

## v0.25.0a — Çoklu platform navigasyon aktarım motoru

- Ortak aktarım paneli: Google Maps (9/3 ara nokta ve bölümler), Apple Unified Maps (çoklu waypoint ve eski cihaz etapları), Yandex Maps web (birleşik deneme / iki noktalı etaplar), Trumore/Togg koordinat ve sistem paylaşımı. Yandex Navigator erişim anahtarı/imzası ve Trumore doğrudan araç entegrasyonu henüz yoktur.
- Mevcut sıralı yolculuk modeli üzerinden tüm duraklar, altı ondalıklı koordinatlar, JSON, GPX ve GeoJSON. Plan değişince panel geçersiz olur; dinamik kontrol tamamlanmadan DC planı ortak panelden aktarılamaz. Harici navigasyon yolu yeniden hesaplar. Yeni API sorgusu veya Firebase yazımı yoktur.
- v0.24.0 üzerine fark paketi. [Kullanım ve gerçek cihaz kabul testi](EV_NAVIGASYON_AKTARIM_KILAVUZU.md).

## v0.24.0 — Bütünleşik etkileşimli akıllı seyahat planlayıcı

- Standart modda tanımla → haritada düzenle → onayla akışı. Aynı şablon/bütçe alanları Gelişmiş modla paylaşılır. Seçili planın sıralı zaman çizelgesi, süre dağılımı, SOC ve rakım profili, sıcaklık ve geçiş saati tablosu; fiyat ve yardımcı tüketim ayrıntıları. Ön plan ve yol/dinamik hava kontrolü ayrı gösterilir. Başarısız kontrol sonrası rapor ve navigasyon temizlenir. Mevcut hesaplama motorları korunur.
- v0.24.0d üzerine fark paketi. [Kullanım kılavuzu](EV_BUTUNLESIK_PLANLAYICI_KILAVUZU.md) · [32 maddelik kabul testi](TOSUN_KABUL_TESTI_v0240.md).

## v0.24.0d — Süreye göre şarj ve eş zamanlı mola

- Harita taslağında zorunlu DC duraklarına otomatik, sabit net süre veya sabit SOC hedefi; eş zamanlı/ardışık yemek molası ve 0–10 kW şarj dışı yardımcı güç tanımlanabilir. Ziyaret yardımcı enerjisi, optimizasyon, dinamik meteoroloji, maliyet ve yolculuk kaydına yansır. Sabit tercihler sessizce değiştirilmez. Şablonlar yeni isteğe bağlı alanları korur; önceki kayıtlar değiştirilmez. Kısıtlı durumlarda yaklaşık arama yapılır.
- v0.24.0c üzerine fark paketi. [Kullanım ve kabul testi](EV_SURE_MOLA_KILAVUZU.md).

## v0.24.0c — Değişikliklere bağlı akıllı yeniden hesaplama

- Standart modda rota/rakım 60 dk ve tam saatlik meteoroloji 30 dk oturum belleğinde; yeni koordinatlar, süre ve saat kapsamı kontrol edilir. Sağlayıcıya özel değişiklikte güncel enerji tahmini korunabilir. Yeni hesapta şarj optimizasyonu ve son doğrulama yeniden gereklidir. Zorla yenileme seçeneği ve aşama kaynak bilgileri eklendi. Gelişmiş manuel istekler değişmez.
- v0.24.0b üzerine fark paketi. [Kullanım ve kabul testi](EV_AKILLI_YENIDEN_HESAPLAMA_KILAVUZU.md).

## v0.24.0b — Harita üzerinden mola ve şarj planlama

Standart/gelişmiş planlayıcıda etap seçimiyle serbest mola veya geçiş noktası ve filtrelenmiş EPDK zorunlu DC istasyonu ekleyen, mevcut durakları düzenleyen geri alınabilir harita taslağı. Toplu uygulama standart hesaplama zincirini yeniden başlatır; eski navigasyon taslakta erişilemez. Serbest nokta 2 km koridoru, 10 manuel ara durak sınırı. Süreye göre şarj, eş zamanlı molalar ve değişikliğe göre önbellekli hesaplama sonraki aşamalardır. Ayrıntılar: `EV_HARITA_YOLCULUK_DUZENLEYICI_KILAVUZU.md`.

## v0.24.0a — Standart yolculuk girişi ve otomatik hesaplama

- Standart / Gelişmiş mod; ortak başlangıç, ara durak, varış, hareket SOC ve sağlayıcı girdileri. Şimdi seçeneği sorgu anında zamanı sabitler.
- Tek düğmeyle rota/rakım → meteoroloji → enerji/SOC → optimizasyon. Yeterli kişisel veri varsa öneriler uygulanır. Eksik hava verisiyle otomatik geçiş yoktur.
- Hata sonrası geçerli aşamadan devam, iptal ve geç gelen rota yanıtına karşı koruma; haritadan mevcut DC seçimi ve son dinamik doğrulama. Gelişmiş ekranlar korunur.
- v0.23.1 üzerine fark paketi. [Kurulum ve kabul testi](EV_STANDART_PLANLAYICI_KILAVUZU.md).

## v0.23.1 — Harita performansı ve son aşamada DC istasyonu seçimi

- Türkiye katmanı yalnız açıkça seçilince yüklenir; harita kaynakları ayrıştırıldı, tekrar çizimler birleştirildi ve kapatma eklendi. Konumsal segment indeksi koridor hesabını hızlandırır.
- Seçili ve alternatif şarj planlarının istasyonları haritada seçilebilir; istasyon üzerinden bütün planı seçme veya zorunlu durak ekleyip yeniden hesaplama.
- v0.23.0 üzerine fark paketi. [Kurulum ve kabul testi](EV_HARITA_PERFORMANS_KILAVUZU.md).

## v0.23.0 — Bütünleşik akıllı EV seyahat asistanı

- Önceki rota sayfasında 6 adımlı çalışma alanı, seçili strateji, plan özeti, bütçe ve mevcut navigasyon bağlantısı. Modüller korunur, dış sorgular kullanıcı tarafından başlatılır.
- En çok 50 seyahat şablonu: sıralı noktalar, zorunlu EPDK kimliği ve kalıcı tercihler; eski saat, SOC, hava, fiyat ve geçici onaylar taşınmaz. Kişisel veri eşitlemesi ve yedeğine dahil.
- DC bedeli + manuel otoyol/otopark/diğer harcamalar; boş fiyat bilinmiyor. Yolculuk defterine kayıt anındaki bütçe sabitlenir. Alternatif rota sağlayıcısı beklemede.
- v0.22.6 üzerine fark paketi. [Kılavuz](EV_SEYAHAT_ASISTANI_KILAVUZU.md) · [Kabul testi](TOSUN_KABUL_TESTI_v0230.md).

## v0.22.6 — Dinamik meteoroloji hesabı

- Varsayılan şarjlı yol kontrolünde gerçek rota geometrisinden en çok 24 konumun saatlik Open-Meteo verisi alınır; ziyaret, şarj ve işlem süreleriyle enerji dilimlerinin geçiş saatleri en çok 5 turda tekrar eşleştirilir.
- Seçili istasyon sırası korunur, SOC hedefleri gerektiğinde artırılır; rezerv, üst SOC, sapma ve saatlik tahmin kararlılığı kontrol edilir. Eski hava verisine otomatik dönüş yoktur. Güncel şarj süreleri ve fiyatlar, ilk/güncel özet ve hava tablosu, kayıtlı yolculukta dinamik kontrol özeti.
- v0.22.5 üzerine fark paketi. Firebase, EPDK ve kişisel veri altyapısı korunur. [Kurulum ve kullanım kılavuzu](EV_DINAMIK_METEOROLOJI_KILAVUZU.md).

## v0.22.5 — Şarj sağlayıcısı ve maliyet optimizasyonu

- Mevcut süre ve az durak stratejileri korunarak ayrı en ekonomik ve zaman/maliyet dengeli şarj durağı + SOC araması eklendi. Kullanıcı zaman değeri (TL/saat), tümü / dahil / hariç sağlayıcı filtresi; eksik tarifeler için açık manuel yedek seçeneği. Tarife zaman bağımlılığında yaklaşık arama.
- Yol kontrolü sonrası fiyatlar yeniden hesaplanır. Yeni tarife geldiğinde yeniden optimizasyon uyarısı; önceki kayıtlı yolculuk tahminleri değişmez. Plan kaydına ekonomik ayarlar eklenir.
- v0.22.4 üzerine fark paketi. Firebase/EPDK altyapısı ve mevcut veri şeması korunur. [Kullanım kılavuzu](EV_MALIYET_OPTIMIZASYONU_KILAVUZU.md).

## v0.22.4 — Planlanan ve gerçekleşen yolculuk karşılaştırması

- Akıllı EV Rota Planlayıcı: seçilen ön plan veya başarılı yol kontrollü planı, hesap anındaki fiyat, süre, SOC, enerji, durak ve model ayarlarıyla sakla.
- Batarya & Şarj → Yolculuk Karşılaştırması: gerçekleşen ölçütleri elle gir veya uygun sürüş ve DC kayıtlarını açıkça seçerek aktar. Kaynak bağlantıları, mükerrer/çakışma denetimi, eksik veri ayrımı ve CSV. Geçmiş şarj kayıtları ve planın ilk fiyatları korunur.
- Yeni isteğe bağlı `journeys.records` alanı mevcut kişisel veri yedekleme/eşitlemesini kullanır. v0.22.3d üzerine fark paketi; EPDK, Firebase yapılandırması ve şema numarası değişmedi. En ekonomik rota algoritması henüz eklenmedi.
- [Kullanım ve kurulum kılavuzu](YOLCULUK_KARSILASTIRMA_KILAVUZU.md).

## v0.22.3d — Şarj tarifeleri yönetimi ve fiyat geçmişi

- Batarya & Şarj → Şarj Tarifeleri: EPDK marka ve kişisel sağlayıcı listesi, AC/DC birim fiyatı, tarihli yeni sürümler, güç/saat/üyelik/istasyon/soket istisnaları, kaynak ve son kontrol tarihi; gerekçeli hatalı kayıt iptali ve CSV.
- Şarj defterindeki gerçek tutar/kWh gözlemlerinden manuel onaylı öneriler; EPDK marka adıyla açık eşleştirme. Şarj kayıtları ve gerçekleşmiş sahiplik maliyetleri değişmez.
- Akıllı rota planında her şarj durağının tahmini kWh × uygun tarife, bilinmeyen tutarın ayrı gösterimi, isteğe bağlı manuel fiyat/yedek ve doğrulama sonrası yeniden fiyatlandırma. Henüz fiyat bazlı optimizasyon yok.
- v0.22.3b2 üzerine fark paketi; v0.22.3c alternatif rota sağlayıcıları beklemede. İsteğe bağlı `appData.tariffs` alanı mevcut JSON/Firebase eşitlemesini kullanır; Firebase yapılandırması, EPDK otomasyonu ve araç kayıtları korunur. [Şarj tarifeleri kullanım kılavuzu](SARJ_TARIFELERI_KILAVUZU.md).

## v0.22.3b2 — Akıllı koridor ve rota sapma yönetimi

- 100/250/500 m ve 1/2/3/5/10/20 km sabit seçenekleri, varsayılan 1 km; otomatik 500 m → 10 km ilk uygun ön plana kadar.
- Azami toplam tahmini otomatik şarj sapması (isteğe bağlı 0–50 km); bütçe durumları 100 m yukarı yuvarlamalı. Zorunlu duraklar ilk rota içinde.
- Tahmini sapma, yol servisi net mesafe/sürüş farkı ayrı; sınırı aşan yol kontrollü plan navigasyona aktarılmaz. Harita ve etap seçimi son koridorla güncellenir.
- v0.22.3b1 üzerine fark paketi. Ayrıntılar: `EV_AKILLI_KORIDOR_KILAVUZU.md`. Firebase, EPDK otomasyonu ve veri şeması değişmez.

## v0.22.3b1 — Güzergâhtan DC durağı seçme ve bütün rota aktarımı

- Hesaplanan rotada seçilen iki nokta arasındaki EPDK CCS adaylarını mevcut koridor ve asgari CCS gücü filtreleriyle listele; güzergâh sırası, yakınlık veya güç ile sırala.
- Seçilen istasyonu ilgili etaba zorunlu ara durak olarak ekle ve tek HeiGIT rota isteğiyle yeniden hesapla. Önceki meteoroloji/enerji/optimizasyon sonuçları geçersiz kılınır.
- Tek yolculuk sırası ve açılabilir etap ayrıntıları. Google Maps uygulaması/masaüstü için en çok 9 ara noktalı tam bağlantı; mobil tarayıcı için en çok 3 ara noktalı, bitiş/başlangıç ortak bölümler. Yol kontrolü şartı korunur.
- v0.22.3b üzerine fark paketi. Ayrıntılar: `EV_GUZERGAH_DC_KILAVUZU.md`. EPDK, Firebase, otomasyon ve araç kayıtları değişmez.

## v0.22.3b — Çok duraklı rota planlama

- En fazla 10 sıralanabilir manuel ara durak: geçiş, süreli ziyaret ve zorunlu EPDK CCS şarj noktası.
- HeiGIT etap mesafe/süreleri; kesintisiz SOC, ziyaret molası dahil toplam süre ve meteoroloji geçiş saatleri. Zorunlu DC ve otomatik şarjlar aynı planın içinde; doğrulamada bütün noktalar korunur.
- Rota ve şarj planı değişikliklerinde eski sonuçlar/bağlantılar temizlenir. Çok duraklı Google Maps aktarımında gerekirse etap bağlantıları. Firebase ve veri şeması değişmedi. HGM/TomTom gerekli değil.
- Kurulum ve kabul testi: `EV_COK_DURAK_KILAVUZU.md`; mevcut v0.22.3a üzerine fark paketi.

## v0.22.3a — Gelişmiş kişisel veri kalibrasyonu

- Teyitli son-şarj sayacı kayıtlarından bağımsız tüketim aralıkları; bilinen zaman/km çakışmalarını ve mükerrerleri ayırır. Aynı çevrim tek kalibrasyon örneğidir.
- Normalize / gözlenen karma / otomatik referans seçimi, kaynak denetimi, aylık ve mevsimsel eğilim; SOC/km ve sahiplik enerji dengesi ayrı karşılaştırma olarak gösterilir.
- Sıcaklığı bilinmeyen sayaç aralıkları normalize modele girmez. Yeterli veri yoksa mevcut manuel/standart tahmin korunur. Veri şeması, Firebase, EPDK otomasyonu ve DC modeli değişmedi.
- Ayrıntılar: [EV_KISISEL_KALIBRASYON_KILAVUZU.md](EV_KISISEL_KALIBRASYON_KILAVUZU.md). Fark paketi v0.22.3 üzerine yüklenir.

## v0.22.3 — Kişiselleştirilmiş enerji ve şarj modeli / EPDK tek kaynak

- Son 365 günün geçerli, bağlı/mükerrer olmayan sürüş kayıtlarından sıcaklık-normalize referans tüketim, veri kapsamı, gözlenen sıcaklık grupları ve muhafazakâr senaryo payı. Yeterli sonraki tarihli kayıt varsa hata testi.
- Kişisel DC oturumlarından SOC/enerji/süre/gözlenen tepe güç tutarlılığına dayalı güç gerçekleşme oranı önerisi. Mevcut eğri varsayımsaldır; verim veya kapasite otomatik kalibre edilmez. Kullanıcı açıkça uyguladığında mevcut rota girdileri değişir; kişisel kayıtlar değişmez.
- EPDK REST/Firebase tek aktif rota kaynağı. Eski OCM/dosya önbelleği ve anahtarı isteğe bağlı temizlenebilir; eski istasyon kayıtları korunur ve rota dışı arşivdir. Otomasyon, manuel JSON, yedek ve kalite teyidi korunur.
- Ayrıntı: [EV_KISISEL_MODEL_KILAVUZU.md](EV_KISISEL_MODEL_KILAVUZU.md).
- Güncelleme fark paketi v0.22.2a üzerine yüklenir. Firebase yapılandırması ve `.github/workflows/epdk-auto.yml` değişmedi.

## v0.22.2a — Gelişmiş optimizasyon ve alternatif planlar

- Hızlı veya tüm uygun adayları içeren derin arama; iptal edilebilir yerel Web Worker.
- Sabit durak sayısı alternatifleri (en az durak + sonraki iki sayı), karşılaştırma tablosu, aynı plan açıklaması ve plan bazlı yol doğrulama belleği.
- Yeni `ev-charge-opt-worker.js` dosyası ve güncellenmiş service worker; Firebase, araç verileri ve EPDK otomasyonu değişmedi.
- Kullanım ve sınırlamalar: [EV_SARJ_DURAGI_KILAVUZU.md](EV_SARJ_DURAGI_KILAVUZU.md).

## v0.22.2 — Akıllı Şarj Durağı Optimizasyonu

- Mevcut enerji/SOC ve EPDK verisi ile en hızlı ve en az durak planları; CCS aynı soket kontrolü, rezerv, şarj eğrisi, tahmini sapma ve süre, isteğe bağlı tek tarife maliyeti.
- İsteğe bağlı çok noktalı HeiGIT ORS yol doğrulaması, segment bazlı SOC yeniden hesabı, mavi durak işaretleri ve doğrulanmış navigasyon aktarımı.
- Araç verisi/Firebase/EPDK otomasyonunda şema veya ayar değişikliği yok. Tahminler kalibre edilmiş değildir; canlı müsaitlik ve fiyat bilinmez.
- Ayrıntılar: [EV_SARJ_DURAGI_KILAVUZU.md](EV_SARJ_DURAGI_KILAVUZU.md).

## v0.22.1i — Türkiye Şarj İstasyonları Merkezi

- Batarya & Şarj menüsünde rotadan bağımsız harita, il/marka/soket istatistikleri, kalite kontrolü, istasyon rehberi, CSV ve T10X CCS güç filtreleri.
- Mevcut EPDK ve Firebase verisini yalnızca okur; rota ve otomasyon betiği değişmez.
- GitHub Actions checkout v7.0.1 / Node.js 24, SHA ile sabitlendi. Mevcut Secrets/Variables ve Firebase kuralları korunur.
- Ayrıntılı kullanım ve kabul testi: [EPDK_ISTASYON_MERKEZI_KILAVUZU.md](EPDK_ISTASYON_MERKEZI_KILAVUZU.md).

# TOSUN v0.22.1h — Otomatik EPDK veri güncellemesi

GitHub Actions altyapısı, dar yetkili Firebase otomasyon hesabı, sürüm çakışması/kota/kalite koruması, değişiklik yoksa yazmama ve EPDK ekranındaki kalıcı manuel kullanım notu eklendi. Otomasyon ilk kurulum ve canlı test tamamlanmadan zamanlanmış sorgu yapmaz. Kurulum: [EPDK_OTOMATIK_KILAVUZU.md](EPDK_OTOMATIK_KILAVUZU.md). Önce v0.22.1g ile tarihli tam EPDK JSON + headers aktarımı ve Firebase senkronizasyonu tamamlanmış olmalıdır.

---

# TOSUN v0.22.1g — EPDK REST API ve JSON entegrasyonu

Resmî API JSON içe aktarımı, ŞRJ/SKT ile kayıt birleştirme, koordinat ve soket kalite incelemesi, mevcut Firebase sürümlü aktarımı ve halka açık istasyonların kümelenmiş haritası. REST birincil, OCM isteğe bağlı. Kullanım: `EPDK_REST_KILAVUZU.md`. v0.22.1f üzerine yama.

# TOSUN v0.22.1c — EPVYS toplu coğrafi kodlama ve koordinat kalitesi

Yeni: EPVYS adres sorgu kuyruğu, DC önceliği, yerel kota sayacı, duraklatma, sonuç inceleme ve güçlü konumların toplu onayı. Firebase EPVYS sürüm yapısı değişmedi. Ayrıntılar: `EPVYS_GEO_KILAVUZU.md`.

## v0.22.1b — EPVYS toplu kabul ve Firebase eşitleme

Mevcut IndexedDB verileri korunur; EPVYS bulut aktarımı ve toplu konum eşleştirme için `EPVYS_BULUT_KILAVUZU.md` dosyasına bakın.

# TOSUN v0.22.1a — EPDK EPVYS Excel entegrasyonu

Çoklu Excel raporu, ayrı istasyon/soket kayıtları, konum onayı, OCM adayları ve aktarım geçmişi. `EPVYS_KILAVUZU.md` dosyasına bakın.

# TOSUN v0.22.1 – Topoğrafya, Meteoroloji ve Enerji Modeli

**v0.22.1:** Rota rakımı, saatlik meteoroloji, kayıt tabanlı referans tüketim, enerji bileşenleri ve şarjsız SOC senaryoları. `EV_ENERJI_KILAVUZU.md` dosyasına bakın.

**v0.22.0c:** OCM açık lisanslı Türkiye kayıtları, cihaz önbelleği, kaynak ve güncellik bilgisi; EPDK JSON/XML aktarımı ve kota koruması. `ISTASYON_VERI_KILAVUZU.md` dosyasına bakın.

**v0.22.0b:** Ayarlar > API ve Servis Ayarları üzerinden HeiGIT anahtarını cihazda isteğe bağlı hatırlama, gösterme/silme, ayrı adres/rota/hava/EPDK testleri. Ayrıntılar: `API_SERVIS_KILAVUZU.md`.

Yeni modül: [EV rota kullanım ve doğrulama kılavuzu](EV_ROTA_KILAVUZU.md). Önceki v0.21.0 özellikleri korunmuştur.

# TOSUN v0.21.0 – Sahiplik Maliyetleri

Bu sürüm **yalnızca v0.20.1 – Aylık Enerji & Tüketim** paketini temel alır. Yeni **Genel → Sahiplik Maliyetleri** menüsünde tarihe göre filtre, aylık/yıllık gider, kategori dağılımı, mükerrerlik kontrolü, manuel gider, CSV ve sahiplik TL/km analizi bulunur. Ayrıntılar için `SAHIPLIK_MALIYETLERI_KILAVUZU.md` dosyasına bakın.

**Güvenlik:** Yeni `costs` alanı, eski şarj, bakım, servis, garanti, lastik ve belgeleri değiştirmez. Önce JSON yedeği alın. Yeni `ownership-cost-model.js` ile `ownership-cost-ui.js` dosyalarını birlikte yükleyin. Firebase tek kullanıcı kuralları değişmez.

---

# TOSUN v0.19.0 — Akıllı Görev Merkezi

> **Temel sürüm:** TOSUN v0.18.1. Mevcut lastik, servis, bakım, poliçe, garanti ve batarya işlevleri korunmuştur.

**Bu sürümde:** Genel → Akıllı Görev Merkezi menüsü eklendi. Bakım, muayene, garanti, sigorta/kasko, servis ve lastik hatırlatmaları aynı ekranda otomatik gösterilir. Kişisel görev oluşturma, kaynak kayda bağlama, erteleme, bildirimi kapatma/yeniden açma, tarih/km uyarı filtreleri ve tarihli görevleri `.ics` takvimine aktarma desteklenir.

- `task-center-model.js`: görevleri kaynak kayıtlardan oluşturur, önceliklendirir, işlemleri ve tercihleri yönetir.
- `task-center-ui.js`: mobil uyumlu görev listesi, Dashboard özeti, arama/filtreleme ve kişisel görev formları.
- Veri modeli `schemaVersion:23` ve yerel anahtar `t10xBatteryTracker_v23` oldu. `v22` ve daha eski yedekler okunur; eski kayıtlar silinmez.
- v0.18.1'in Firebase karşılaştırmalı güvenli yazma, veri kalitesi denetimi ve kurtarma mekanizmaları korunur.
- **Önemli:** Hatırlatmayı kapatmak kaynak işlemi tamamlamaz, yalnızca uyarıyı gizler. Gerçek bakım/servis/poliçe durumunu kaynak menüde güncelleyin.
- **Kurulum:** ZIP içindeki tüm dosyaları repo köküne yükleyin. Yeni iki JS dosyasını, `app.js`, `index.html`, `phase5-ui.js`, `data-safety.js`, `app.css` ve `sw.js` dosyalarını birlikte güncelleyin. Firebase kuralları değişmez.

Ayrıntılar için [GOREV_MERKEZI_KULLANIM.md](GOREV_MERKEZI_KULLANIM.md) dosyasına bakın.

---

## Önceki sürümün açıklamaları

# TOSUN v0.18.1 — Veri Güvenliği & Tutarlılık

**Kaynak:** Kullanıcının son çalışma paketi **TOSUN v0.18.0**. Eski paketlerden dosya alınmamıştır.

- Firebase Realtime Database `appData` yazmaları artık **sunucu sürümünü doğrulayan transaction** ile yapılır. Başka cihazdaki değişiklik algılanırsa otomatik üzerine yazma durur.
- Çakışma çözümü ekranı: yerel JSON indir / bulut kopyasını kullan / kullanıcı açıkça isterse yerel kopyayı buluta yaz. **Otomatik veri birleştirme yoktur.**
- Bulutta uygulama verisinden ayrı `users/{uid}/recovery` kurtarma kopyaları ve cihazda sınırlı yerel sürüm geçmişi.
- Ayarlar → **Veri Güvenliği & Tutarlılık**: salt okunur kayıt incelemesi, yerel yedekleri indirme / geri yükleme.
- **Dashboard araç fotoğrafı kaldırıldı.** Üst çubuk ve PWA araç simgeleri korunuyor.
- Veri şeması **22** ve Firebase tek kullanıcı güvenlik kuralları **değişmedi**.

**Kılavuz:** `VERI_GUVENLIGI_KULLANIM.md`. GitHub’a yüklemeden önce mutlaka JSON yedeği alın.

---

# v0.17.0 – Servis: Arıza defteri, randevular ve sonuçlar

Servis & Arızalar sayfası dört bölüme ayrıldı: **Arıza defteri · Randevular · Dosyalar & gelişmeler · Geçmiş & raporlar**.

- **Arıza defteri:** Randevu olmadan, tek formla arıza (başlık, tarih, belirti, isteğe bağlı bileşen ve HTTPS fotoğraf/video bağlantısı) eklenir. Açık arızalar listelenir; randevusuz olanlar işaretlenip bir randevuya eklenebilir.
- **Randevular:** Randevu oluşturulurken açık arızalar seçilerek eklenir. Her randevu kartı bağlı arızaları listeler; **“Arıza listesini kopyala”** servise götürülecek metni üretir.
- **Randevu sonucu (arıza başına):** Sonuç bekleniyor · Çözüldü · Devam ediyor · Parça bekleniyor · Servis tekrarlayamadı · Kapsam dışı / ücretli · Yeniden randevu gerekli. Seçilen sonuç arızanın durum ve aşamasını günceller (Çözüldü ⇔ “Çözüldü / kapatıldı” tutarlılığı korunur). Aynı arıza birden fazla randevuda yer alabilir; daha yeni bir randevunun kararı, eski randevudaki kararla ezilmez.
- Sonuçlar arızanın zaman çizelgesinde “Randevu sonucu” olarak görünür; CSV dışa aktarımına “Randevu bağlantısı” satırları eklendi.
- **Veri uyumu:** Şema 21 aynı kalır. Yalnız eklemeli `service.visitIssues` alanı ve arızalarda isteğe bağlı `evidenceUrl` vardır. Eski `firstVisitId` bağlantıları randevu kartlarında otomatik görünür, hiçbir eski kayıt değiştirilmez. Bağlı bir randevu veya arıza silinemez.
- Yeni dosya: `service-board-ui.js`. Değişenler: `service-model.js`, `service-workflow-ui.js`, `app.js`, `index.html`, `theme.css`, `sw.js`. Test: `node tests/service-board.test.js`.

**Güncelleme:** Yukarıdaki dosyaları ve `tests/` klasörünü GitHub'a birlikte yükleyin. Önce JSON yedeği alın; ilk açılışta sayfayı bir kez yenileyin.

---

# v0.16.0 – Gruplu menü ve açık/koyu tema

- 20 sekmelik düz menü **6 ana başlığa** toplandı: Genel, Batarya & Şarj, Bakım & Servis, Güvence & Belgeler, Bilgi, Ayarlar. Masaüstünde açılır menü, telefonda alt çubuk ve açılır sayfa listesi kullanılır.
- **Açık / Koyu / Sistem** tema seçeneği eklendi (üst çubuktaki tema düğmesi). Seçim yalnız bu cihazda (`t10xTheme`) saklanır, Firebase'e yazılmaz.
- Üst çubuk yenilendi: bulut durumu, tema düğmesi ve **Veri** menüsü (JSON yedekle / geri yükle).
- Sayfa mantığı, veri şeması ve Firebase kuralları **değişmedi**; şema 21 aynı kalır. Tüm sekme kimlikleri (`data-tab`) korunur.
- Yeni dosyalar: `theme.css`, `nav.js`. Değişenler: `index.html`, `app.css` (sabit renkler tema değişkenlerine bağlandı), `sw.js`.

**Güncelleme:** GitHub Pages köküne `index.html`, `app.css`, `theme.css`, `nav.js` ve `sw.js` dosyalarını birlikte yükleyin. Önce uygulamadan JSON yedeği alın. Eski önbellek nedeniyle ilk açılışta sayfayı bir kez yenilemeniz gerekebilir.

---

# v0.15.1 – Servis süreç geçmişinde kronolojik sıralama

- Servis dosyasındaki şikâyet, görüşme, randevu, parça talebi, ziyaret, müdahale ve takip olaylarına **isteğe bağlı saat (HH:mm)** eklendi.
- Sıralama: tarih artan; aynı tarihte saat belirtilen kayıtlar saat artan; saat belirtilmeyenler kendi aralarında kullanıcı sırasına göre.
- Aynı tarihli, saati bilinmeyen olayları **Yukarı / Aşağı** ile hareket ettirin. Aynı tarih dışında ve saatli olaylarda sıralamayı manuel değiştirmiyoruz.
- Manuel sıra `service.timelineOrders` içinde, servis dosyası ve gün bazında saklanır. Önceden kaydedilen ziyaret/arıza/işlem kimlikleri ve bağlantılar değişmez.
- Eski kayıtlara otomatik saat yazılmaz; geçmişte zaman bilgisi bulunmadığını dürüstçe gösterir.
- Kayda saat girince o olayın manuel sıradan çıkarak saat sırasına yerleşmesi beklenir.
- İsteğe bağlı saatler servisteki her ilgili kayıt formundan düzenlenebilir. Saat olmadan kayıt geçerlidir.

**Güncelleme:** GitHub Pages kök dizinindeki tüm dosyaları yeni pakettekilerle değiştirin; `service-model.js`, `service-workflow-ui.js`, `app.js`, `index.html`, `app.css` ve `sw.js` birlikte yüklenmelidir. Önce uygulamadan JSON yedeği alın.

---

# v0.15.0 – Servis Süreç Yönetimi

Bu sürüm, servis ziyareti gerektirmeden şikâyet dosyası açma, servis görüşmelerini, parça tedarik durumunu ve geri dönüş takiplerini aynı dosyada tutma olanağı ekler. Önceki servis ziyareti, arıza, parça değişimi ve belge referanslarının ID'leri değiştirilmez. Yeni veriler `service.interactions`, `service.partOrders`, `service.followUps` altında kaydedilir. Eski arızalardaki `firstVisitId` alanı aynen korunur. **Yeni şikâyette `firstVisitId` zorunlu değildir.**

## Kullanım

1. **Servis & Arızalar → Yeni Şikâyet / Servis Dosyası** bölümünden randevu almadan dosya açın. Durum ve süreç aşamasını ayrı seçin.
2. **Dosyayı Aç / Gelişme Ekle** ile dosyanın zaman çizelgesini görün. Telefonla görüşmeyi veya ön kontrol bilgisini aynı dosyaya ekleyin.
3. **Parça temini** bölümünde talep, sipariş, hazır ve takıldı aşamalarını kaydedin.
4. **Takip görevi** oluşturun; Hatırlatmalar menüsünde ve `.ics` takvim çıktısında görünür.
5. Gerçek ön kontrol/onarım ziyareti gerçekleştiğinde **Gelişmiş kayıtlar** bölümünden ziyaret ve müdahale ekleyin. Aynı açık sorunu yeni vaka açmadan ilgili dosyaya bağlayın.

### Eski kayıtlar / güvenlik

- `service.visits`, `service.issues`, `service.actions`, `service.components`, `phase5.documents` olduğu gibi taşınır; tüm eski alanlar korunur.
- Yeni veri şeması 21; v20 dahil eski depolama anahtarlarından geçiş vardır. Bulut senkronizasyonu mevcut `T10XApp` değişiklik olayını kullanır.
- GitHub'a yüklemeden önce **JSON yedeği alın**. Canlı Firebase ve iPhone Safari testleri kullanıcı ortamında yapılmalıdır.
- İşlem/servis ziyaretlerinin karşılanması otomatik garanti onayı değildir. Aynı açık dosyaya yapılan tekrar ziyaretler bağımsız arıza olarak sayılmaz.

## Teknik dosyalar

`service-model.js` (veri/validasyon), `service-workflow-ui.js` (yeni ekran ve işlemler), `app.js` (uyumluluk), `phase5-model.js` (hatırlatma/rapor), `index.html` ve `app.css` (arayüz).

---

## v0.14.2 – Araç Muayene Takibi (22.10.2026)

- **Araç Muayenesi** menüsü: ilk muayene son tarihi varsayılan **18.12.2026**, hem bu menüden hem **Ayarlar** üzerinden düzenlenebilir.
- Türkiye'de hususi otomobil için ilk 3 yıl ardından 2 yıllık muayene genel periyodu bilgi olarak gösterilir. Resmî muayene raporunda verilen **son geçerlilik tarihi** takipte her zaman esas alınır; başarılı muayene kaydı için zorunludur.
- Muayene sonucu, istasyon, km (isteğe bağlı), tutar, rapor Google Drive bağlantısı, kusur/not ve varsa tekrar muayene son tarihi saklanır.
- Onaylanmayan muayenede otomatik 2 yıllık yeni geçerlilik süresi **üretilmez**; tekrar muayenesi durumu ayrı gösterilir.
- Dashboard, Hatırlatmalar, ICS takvim ve Belgeler ilişkilendirme listesine muayene dahil edildi.
- v19 -> v20 yerel kayıt anahtarı yükseltildi; önceki Firebase nesnesi migration üzerinden korunur. Tek kullanıcı Firebase kuralları aynıdır.
- Devam eden veri yönetimi için önce JSON yedeği alın; pakette `inspection-model.js` ve `inspection-ui.js` dosyalarını da depoya yükleyin.
- Kaynak: Araç Muayene İstasyonlarının Açılması, İşletilmesi ve Araç Muayenesi Hakkında Yönetmelik m.14. İlk tarih kullanıcı beyanıdır; tescil/uygunluk ve geçerlilik bilgileriyle doğrulanmalıdır.

## v0.14.1 · Google Drive belge seçimi

Belgeler > Belge Ekle / Düzenle bölümündeki yeni açılır seçim menüsünde Firebase belge arşivi ve uygulamanın özel Google Drive klasöründeki dosyalar yer alır. Drive listesini almak için “Drive Belgelerini Getir / Yenile” düğmesini kullanın. Seçim dosya adını ve URL alanını doldurur; referans için ayrıca “Belge Referansını Kaydet” gereklidir. Gerekli OAuth izni yine `drive.file`.

# T10X Araç & Batarya Takip v0.14.0 — Faz 5: Belge, Rapor, Hatırlatma

**v0.14.1 sürümü, v0.14.0 Faz 5 üzerine eklenen belge seçimi güncellemesidir.** Önceki README geçmişi aşağıda korunmaktadır.

## Faz 5 yenilikleri

- **Belgeler:** Servis iş emri, fatura, poliçe, garanti, bakım ve arıza fotoğrafı için merkezi arşiv. Belgeyi ilgili `maintenance`, `visit`, `issue`, `action`, `insurance`, `extension`, `vehicle_warranty`, `battery_warranty` kayıtlarına bağlar. Bir kayda birden çok belge eklenebilir. Kaydetme, düzenleme, silme, arama ve CSV. Eski form alanlarındaki belge URL'leri isteğe bağlı **Eski belge bağlantılarını içe al** düğmesiyle indekslenebilir; orijinal kayıtlar silinmez.
- **Google Drive entegrasyonu (isteğe bağlı):** Doğrudan istemciden Google Drive'a PDF/JPG/PNG (azami 10 MB) yükleme. Yalnız `drive.file` kapsamlı kullanıcı yetkisi; Google OAuth Web Client ID ve Google Drive API kurulumu gerektirir. `GOOGLE_DRIVE_KURULUM.md` okunmalıdır. İstemci kimliği yalnız yerel cihazda saklanır, token Firebase'e yazılmaz. Gerçek Google OAuth bağlantısı geliştirme ortamında test edilmemiştir.
- **Servis Raporları:** Yıl filtresi; ziyaret, arıza, müdahale, tekrar eden parça, servis merkezleri, açık vakalar, teminat kararları. Servis ziyaretinin toplam maliyeti ile işlemlerin maliyeti **toplanmaz** (mükerrerlik riski). CSV ve tarayıcı Yazdır/PDF desteği.
- **Hatırlatmalar:** Bakım, araç/batarya garantisi, sigorta/kasko, ek teminat için tarih/km özeti ve Dashboard uyarıları. Gün ön uyarıları özelleştirilebilir. iPhone/Google/Outlook takvimine `.ics` dışa aktarımı (takvim kullanıcının içe aktarma ve bildirim iznine bağlı). Km-only uyarıları takvim alarmı değil uygulama içi kontrol olarak kalır. **Uygulama kapalıyken kendi sunucusundan e-posta/push göndermez.**
- **Şema 19, localStorage v19:** v0.13 / eski v16 local verileri ve Firebase kayıtları korunur; yeni `phase5.documents` + `phase5.preferences` eklenir. Tek kullanıcı Firebase kuralları değişmez. Önce JSON yedeği alın.
- **Yeni dosyalar:** `phase5-model.js`, `phase5-ui.js`, `GOOGLE_DRIVE_KURULUM.md`, `FAZ5_KULLANIM.md`. `index.html`, `app.js`, `app.css`, `sw.js` birlikte yenilenir.

### Kurulum

1. Mevcut v0.13.0 uygulamasında **JSON Yedekle** işlemi yapın.
2. ZIP içindeki `t10x_arac_batarya_v0.14.1` klasörünün *içindeki bütün dosyaları* GitHub Pages `main` köküne yükleyin.
3. Firebase'e normal giriş yapın; Belgeler, Servis Raporları, Hatırlatmalar menülerini kontrol edin.
4. Eski Drive belge URL'lerini kullanıyorsanız Belgeler sayfasındaki **Eski belge bağlantılarını içe al** işlemini çalıştırın. Drive'a dosya yüklemek isterseniz ayrı kurulum yönergesini izleyin.
5. Hatırlatmalar sayfasından `.ics` dosyasını indirip takvim uygulamanıza içe aktarın. Belge ve poliçe değişikliklerinde takvim dosyasını yeniden oluşturun.

### Test kapsamı

- `node tests/phase5-model.test.js` — 10 senaryo.
- `python tests/phase5-ui-browser.py` — Chromium izole dosya testi, belge ekleme/düzenleme, rapor ve ICS dışa aktarımı.
- `tests/*.test.js` — önceki model regresyonları.
- Gerçek Firebase Authentication, Google OAuth/Drive upload ve iPhone Safari canlı ortamında ayrıca kullanıcı testi gereklidir.

---

# T10X Araç & Batarya Takip v0.12.0 — Faz 2: Periyodik Bakım Yönetimi

Kişisel T10X (88,5 kWh NMC) kullanımı için local-first + Firebase senkronizasyonlu, iPhone/PWA uyumlu batarya ve şarj takip uygulaması.

## v0.12.0 · Faz 2 — Periyodik Bakım Yönetimi

**ÖNCEKİ DOSYALARIN TÜMÜ + `maintenance-model.js`** GitHub Pages köküne yüklenmelidir. Firebase tek kullanıcı UID ve Realtime Database Rules değiştirilmez. Önce JSON yedeği alın.

### İlk kurulum

1. **Periyodik Bakım** menüsünü açın.
2. İlk tescil/bakım başlangıç tarihini **aracınızın belgelediği gerçek tarihe** göre girin. Bu, ikinci el satın alma tarihiniz olmayabilir; uygulama tarih uydurmaz.
3. Başlangıç kilometresi varsayılan 0 km'dir. Belgeye göre güncellenebilir.
4. Varsayılan bakım aralığı 24 ay veya 40.000 km, hangisi önce ise. Aracınızın üretici/servis dokümanındaki gerçek koşulu doğrulayın. Uyarılar varsayılan 90 gün ve 3.000 km kala görünür.
5. Daha önce tamamlanan **periyodik bakımları** 1., 2. ... olarak geçmiş tarihler ve km ile girin. Böylece sıradaki bakım hesabına geçilir. Lastik, ara kontrol ve diğer servis işlemleri otomatik sıradaki bakıma sayılmaz.
6. Bakım sonrası servis tarafından verilen bir sonraki tarih/km bilgisi varsa ilgili kayıt altında ayrıca kaydedin. Bu veri ana takvimi otomatik uzatmaz veya kısaltmaz; karşılaştırma amaçlı gösterilir.
7. İsteğe bağlı Drive belge bağlantısını ekleyin. Belgeler GitHub reposuna yüklenmez; erişim izinlerini kendiniz kısıtlayın.

### Yeni özellikler

- Dashboard'da **bir sonraki bakım**: kilometre taşı, son tarih, km sınırı, kalan gün/km, durum.
- Yeni **Periyodik Bakım** sekmesi: başlangıç takvimi, zaman/km uyarı eşikleri, geçmiş bakım ve rutin servis işlemleri, notlar, harcama, servis, özel öneri, belge bağlantısı.
- Kayıt **ekle / düzenle / sil** ve **CSV indir**. Eski veriler korunur.
- 1. bakım erken yapılsa dahi 2. bakım üretici-referanslı sabit takvimde 48 ay / 80.000 km olarak hesaplanır. Erken servis yeni bir 'sıfır noktası' değildir.
- Bakım zamanı: tarihin dolması **veya** kilometre sınırına ulaşılması. Tarih ya da km tek başına eşik olabilir.
- Model bellekte `maintenance.config` ve `maintenance.records` altında tutulur, Firebase JSON içerisinde otomatik senkronize edilir.
- Şema v16; localStorage v15. Önceki local v14 ve eski Firebase/JSON yapıları veri kaybı olmadan okunur.

### Sınırlar

- Servis fişi ve üretici bakım planı esas alınmalıdır. Uygulama garanti uygunluğu veya servis performansını doğrulamaz.
- Uygulama kapalıyken planlı e-posta / push göndermez; uyarılar Dashboard açıldığında güncellenir.
- Fabrika garantisi, batarya garantisi, garanti uzatması, açık servis dosyası, arıza ve parça tekrar analizi **Faz 3–4** kapsamındadır, Faz 2 kapsamında değildir.
- Kayıt işlemleri lokal Chromium ve birim testlerinde doğrulandı; gerçek Firebase oturumu ve iPhone Safari canlı ortamında ayrıca doğrulanmalıdır.

### Kontrol

`node tests/maintenance-model.test.js`

Ardından var olan diğer `tests/*.test.js` dosyalarıyla hesaplama regresyon testi çalıştırılabilir.

## Önceki sürümlerin geçmişi

## v0.9.0 ana değişiklikleri

- **AC/DC artık sağlık skoru değildir.** DC/AC oranı istatistik olarak kalır; batarya stresi C-rate, SOC penceresi, şarj derinliği ve termal bağlamla değerlendirilir.
- **Düşük güçlü DC ayrı değerlendirilir.** Örn. 50 kW DC yaklaşık 0,56C, 180 kW yaklaşık 2,03C teorik paket oranıdır.
- **%20–80 koruma bandı** olarak tutulur; %20'yi bekleme veya her şarjı %80'e tamamlama zorunluluğu yoktur. Sığ şarjlar ΔSOC ile ayrı değerlendirilir.
- **SOC × zaman**: zaman damgalı şarj başlangıç/bitişleri ve manuel güncel SOC noktalarından ortalama SOC, >%80 saat ve >%90 saat proxy'si hesaplanır. 72 saatten uzun veri boşlukları integrasyona dahil edilmez.
- **CSI / CalSI / BSI**:
  - CSI: C-rate + ΔSOC + SOC pencere konumu
  - CalSI: SOC×zaman + termal bağlam
  - BSI: açıklanabilir birleşik maruziyet indeksi; SOH/RUL değildir.
- **Dinamik Şarj Planlayıcı**: mevcut SOC, planlanan mesafe, tüketim, rezerv, güvenlik payı, şarj gücü, hareket saati ve hava/park bağlamından gereken minimum hareket SOC'sini ve yaklaşık şarj zamanını hesaplar.
- **Saatlik termal zamanlama**: hava tahmini varsa, %80 altı hedeflerde termal açıdan daha uygun şarj penceresini arar; %80 üstü hedeflerde yüksek-SOC bekleme süresini azaltmak için hareket saatine yakın tamamlamayı önceler.
- **Termal proxy**: ortam sıcaklığı gerçek pack sıcaklığı olarak gösterilmez. Varsa BMS/servis batarya sıcaklığı önceliklidir; aksi halde ortam + park tipi + park süresi + şarj öncesi sürüşten nitel termal bağlam üretilir.
- **Konumdan hava**: iPhone Geolocation yalnızca sorgu anında kullanılır; enlem/boylam Firebase'e kaydedilmez. Browser-safe otomatik veri Open-Meteo'dan alınır. MGM resmi saatlik sayfasına uygulama içinden referans bağlantısı bulunur.
- **Teknik Rapor**: NMC/LFP, lithium plating, OCV-SOC, SEI/CEI, EFC, calendar/cycle aging ve uygulamanın v0.9 karar mantığı ayrı menüde açıklanır.

## Veri modeli

Firebase Realtime Database yolu:

`users/<uid>/appData`

Ana veri kümeleri:
- `settings`
- `providers`
- `charges`
- `trips`
- `consumptionSnapshots`
- `sohTests`
- `socSnapshots`
- `meta`
- `maintenance` (config + records)

Şema sürümü: **16**. Eski local veriler otomatik migrate edilir.

## Güvenlik

- Firebase Authentication: Email/Password
- Web arayüzünde üyelik oluşturma yoktur.
- `database.rules.json` tek kullanıcı UID'sine kilitlidir.
- Firebase web config istemci tarafında bulunur; veri erişimi Authentication + Realtime Database Rules ile sınırlandırılır.

## GitHub Pages

Repo köküne bu klasörün içindeki dosyaları yükleyin.

Settings > Pages > Deploy from a branch > `main` / `(root)`

Güncel service-worker cache anahtarı `t10x-battery-v0.12.0-maintenance`; önceki sürümlerin önbellekleri aktivasyon sırasında temizlenir.

## Bilimsel sınır

Uygulamadaki CSI, CalSI, BSI ve Kullanım Profili Skoru üretici BMS algoritması değildir. Bunlar literatürde tanımlanan mekanizmaları saha verisine açıklanabilir biçimde uygulayan karar-destek göstergeleridir. Gerçek hücre sıcaklığı, pack current, hücre gerilim dağılımları ve üretici SOH/DCIR verileri erişilebilir hale gelirse model geliştirilebilir.


## v0.9.1 - Terimler ve Kısaltmalar

- Ayrı **Terimler & Kısaltmalar** menüsü eklendi.
- 40+ teknik terim Türkçe karşılığı, İngilizce adı/kısaltması ve uygulamadaki pratik anlamıyla açıklanır.
- Arama kutusu ile terimler filtrelenebilir.
- Kullanıcı arayüzünde bazı İngilizce teknik ifadeler Türkçe öncelikli hale getirildi (ör. Enerji Geçişi / Throughput, Batarya Stres İndeksi / BSI).


## v0.9.2 - C-rate göstergeleri ve kayıt bağlamı

- **En Yüksek Şarj Ortalaması (C-rate):** Sahiplik dönemi oturumlarında enerji/süre ile ölçülebilen ortalama C-rate değerlerinin maksimumu. Tarih, sağlayıcı ve seans ortalama kW'si gösterilir.
- **En Yüksek Anlık Şarj Hızı (C-rate):** Girilmiş opsiyonel maksimum güçten hesaplanan tepe C-rate'lerin maksimumu. Tarih, sağlayıcı ve maksimum kW gösterilir.
- **Enerji Ağırlıklı Ortalama C-rate:** Yalnız hem istasyondan alınan kWh hem şarj süresi mevcut olan oturumlarda Σ(enerji × oturum ortalama C-rate) / Σ(enerji). Eksik kayıtlar değere sıfır olarak katılmaz; kapsanan kWh ve oturum sayısı gösterilir.
- Metrikler Gösterge Paneli, Analizler ve Stres Analizi içinde tutarlıdır. Bu gösterimler geçmiş Firebase verilerini veya batarya stres puanı formüllerini değiştirmez.
- Önceki sahip kayıtları kullanıcıya ait şarj istatistiklerinin dışında kalır.
- Service worker sürümü `t10x-battery-v0.9.2-crate-metrics` olarak güncellendi.


## v0.9.3 - sürüş / park / SOC zaman modeli

- Dashboard'da **Sürüşe Başla / Sürüşü Bitirdim / Yalnızca Durumu Güncelle**.
- İsteğe bağlı sürüş ortalaması: kWh/100 km; eşleşmiş sürüşlerde ayrıca ayrıntılı sürüş kayıtlarına eklenir. Son şarjdan beri tüketim sayaç kaydıyla karıştırılmaz.
- Başlangıç noktası olmadan sürüşü bitirme mümkün; kayıt, belirsiz sürüş dönemi olarak tutulur.
- `driveSessions` ve `activeDrive` verileri Firebase JSON içeriğine dahil edilir; şema v11, eski v10 otomatik okunur.
- SOC-zaman hesabında yalnızca gözlenen park süreleri CalSI'ye girer: **aynı km, SOC farkı en çok 3 yüzde puanı, aralık en çok 72 saat**. Giriş-çıkış zamanlarıyla bilinen sürüş ve şarj ayrılır. Uzun ve belirsiz boşluklar hesap dışında kalır.
- Doğrulanan parkın bitişi henüz gelmediyse, sürekli park varsayılıp süre ileriye doğru hesaplanmaz.
- Stres Analizi sayfasında ayrı park / sürüş / şarj / belirsiz saat ve veri güveni; son sürüşler ve CSV.
- ÖNEMLİ: Bu park ayrımı **mühendislik amaçlı konservatif zaman modeli**; doğrudan BMS telemetrisi veya doğrulanmış SOH tahmini değildir.
- Tek kullanıcı Firebase Rules ve Firebase config aynen korunur; GitHub Pages köküne yeni `soc-model.js` de yüklenmelidir.

### Test

`node tests/soc-model.test.js` (8 sentetik kontrol). Firebase Authentication / Realtime Database canlı bağlantısı ve iPhone Safari etkileşimi bu testlere dahil değildir.


## v0.9.4 - Dashboard tek ekrandan tüketim ve otomatik toplam
- Dashboard km/SOC hızlı formunda isteğe bağlı **Son şarjdan beri kWh/100 km** alanı.
- İsteğe bağlı **Bu sürüşün ortalama tüketimi** veri olarak ayrı kalır; son şarjdan beri sayacı ile karıştırılmaz.
- Toplam/sahiplik dönemi tüketimi elle girilmez. Mesafe ağırlıklı sürüş tüketimlerinden, tüketim yoksa tamamlanmış ve SOC düşüşü doğrulanmış sürüşlerden **yaklaşık** hesaplanır.
- Veri kapsamı (hesaba katılan km / sahiplik km), ölçülen ve SOC tahminli kilometreler ayrıca gösterilir. Önceki 1.181 km için eksik enerji verisi uydurulmaz.
- 100 km maliyeti, analizler ve şarj planlayıcısı aynı otomatik hesaplanan tüketim değerine dayanır.
- Eski manuel toplam tüketim değerleri JSON yedeğinde korunur ancak **artık hesaplamada kullanılmaz**.
- İkinci bir sürüş kaydı girip kilometreyi çift saymayın. Varsa mükerrer mesafe uyarısı gösterilir.
- Yeni dosya **consumption-model.js** GitHub köküne konulmalıdır.


### v0.9.4 — sahiplik dönemi enerji dengesi seçeneği

Dashboard, son şarjdan beri tüketim ve araç durumunun günlük giriş noktasıdır. Kullanıcı artık sahiplik dönemi toplam tüketimini elle giremez.

Toplam sahiplik tüketimi iki ayrı kanıt seviyesinde hesaplanır:

1. **Eksik şarj defteri veya doğrulanmamış bütünlük:** Sadece kaydedilmiş sürüş mesafelerinin mesafe-ağırlıklı ortalaması gösterilir. Bu, bütün sahiplik döneminin ölçülmüş ortalaması olarak sunulmaz. Kapsanan km payı görünür.
2. **Bütün şarjlar kayıtlı olarak açık onay verildiyse:** İstasyon kWh verisine tahmini AC/DC şarj verimi uygulanır, sahiplik başlangıç/güncel SOC farkı ile enerji dengesi kurulur, toplam sahiplik kilometresine bölünür. Sonuç kesin ölçüm değil, **yaklaşık toplam enerji tüketimi** olarak etiketlenir.

Formül: `E_tüketim ≈ Σ(E_AC × η_AC) + Σ(E_DC × η_DC) + (SOC_ilk − SOC_son) × E_kullanılabilir / 100`. Ardından `kWh/100km = E_tüketim × 100 / toplam kilometre`. Varsayılan η_AC=%90, η_DC=%96; bunlar T10X’e özel laboratuvarla doğrulanmış değerler değil, değiştirilebilir mühendislik varsayımlarıdır. 88,5 kWh nominal referanstır; gerçek kullanılabilir kapasite farklı olabilir.

Eksik kWh, tutarsız enerji dengesi veya başlangıç/güncel SOC/odometre yoksa sahte bir toplam sunulmaz. Eski manuel `total` değerleri korunur ancak hesaplamalarda kullanılmaz.


## v0.9.6 · SOH metodoloji ve gösterge denetimi

- SOH girişleri **BMS/servis beyanı**, **ölçülmüş net batarya kWh** ve **istasyon kWh (duyarlılık senaryosu)** olarak ayrıldı. Şarj kaybı artık zorunlu/değerli varsayılan alan değil; boş bırakılırsa örnek AC %5–15 ve DC %2–12 *kullanıcıyı yönlendirmeyen duyarlılık senaryoları* gösterilir. Bunlar T10X için doğrulanmış verim veya güven aralığı değildir.
- 88,5 kWh nominal paket kapasitesi otomatik yeni-batarya **kullanılabilir** SOH referansı olarak alınmaz. Referans yoksa SOH yüzdesi hesaplanmaz.
- Geçmiş SOH testleri korunur fakat eski tek-değerli varsayımlı SOH sonuçları referans/sağlık ölçümü dışında tutulur.
- BMS/servis SOH değerleri uygulama tarafından bağımsız doğrulanmaz; kullanıcı tarafından sağlanan rapor ölçümüdür.
- Kullanım Profili Skoru (heuristic) ve SOH ölçümü tamamen ayrıldı. Profil skoru kapasite kaybı veya gelecekteki ömrü ölçmez.
- Enerji toplamları, kWh eksik şarjlarda SOC farkından kWh uydurmaz. Gözlenmiş enerji kapsamı gösterilir.
- 100 km maliyet, istasyondan alınan şebeke enerjisi ile bataryanın kullandığı enerji ayrımına göre AC/DC verim varsayımı üzerinden yaklaşık hesaplanır. Bu bir fatura tahmini değil, analitik gösterge.
- Service worker yalnız aynı origin'deki başarılı statik kaynakları önbellekler; Firebase/kimlik/hava verisini önbelleklemez.
- Analizler / Stres / Planlayıcı için sıcaklık, güç, SOC, enerji varsayımları hâlâ gözlemsel göstergelerdir. Kalibre edilmiş hücre ömür modeli olmadığı için SOH veya RUL öngörmez.

**Kaynaklar:** DOI:10.1002/ese3.1581 (SOC/SOH referans test prosedürleri), DOI:10.1016/j.energy.2017.03.015 (şarj verimliliğinin ölçüme ve donanıma bağımlılığı).

**Teknik denetim:** Detay ve kısıtlar için `TEKNIK_DENETIM_NOTLARI.md` dosyasına bakınız.

## v0.9.6 — Dashboard: kişisel menzil tahmini

### Hangi veriler kullanılıyor?

1. **Tercih edilen birincil yöntem:** `driveSessions` içindeki başlangıç/bitiş kilometresi, SOC ve zaman damgası bulunan tam sürüşler. Kayıtlı şarj işlemi sürüş zaman aralığına giriyorsa veri dışlanır. SOC farkı en az 4 yüzde puanı, sürüş en az 20 km olmalı; 48 saatten uzun sürüşler ve fiziksel açıdan tutarsız km/SOC değerleri kullanılmaz.
2. Birinci kaynak yoksa, **bağımsız manuel yolculuklarda** (`trips`) mesafe + SOC başlangıç/bitiş kullanılır. Otomatik oluşturulmuş ve `linkedDriveId` içeren tekrarlar dahil edilmez. Manuel kayıtların tutarlılığı kullanıcıya bağlıdır.
3. Uygun SOC/km verisi yoksa, tüketim modeli tarafından türetilen ve kaynağı belirtilen tüketim değeri veya en son **son şarjdan beri kWh/100 km** sayacı kullanılır. Bu yedek yöntem kapasite bilgisi gerektirir.

### Hesap formülleri

- **SOC/km temelli %100 eşdeğer menzil:** `100 × toplam uygun sürüş km / toplam SOC düşüşü (yüzde puanı)`.
- **Tüketim temelli menzil:** `100 × kullanılabilir kapasite (kWh) / tüketim (kWh/100 km)`.
- Kullanılabilir kapasite girilmemişse **88,5 kWh nominal kapasite ile kaba senaryo** gösterilir; bu net kullanılabilir enerji veya üretici gerçek menzil ölçümü değildir.
- **Güncel SOC'den rezerv SOC'ye:** `%100 eşdeğer menzil × max(0, güncel SOC - rezerv SOC)/100`.
- **%20–80 aralığı:** `%100 eşdeğer menzil × 0,60`.
- **523 km WLTP karşılaştırması:** `(%100 eşdeğer menzil / 523 - 1) × 100`; WLTP ve gerçek kullanım koşulları aynı olmadığı için fark, batarya SOH kaybı anlamına gelmez.

### Güvenilirlik

Kaynak ve hesaplama varsayımları Dashboard kartında görünür. Birkaç sürüşten oluşturulan menzil tahmini sürüş hızı, klima/ısıtma, yokuş, hava ve sıcaklık değiştikçe anlamlı şekilde oynar. Bu değer BMS menzil değeri, SOH ölçümü veya garanti edilen mesafe değildir. Eksik veriler için `—` gösterilir; sahte menzil değeri üretilmez.

### Yükleme

v0.9.6 paketindeki **yeni `range-model.js`** dahil tüm dosyaları GitHub Pages deponuzun köküne koyun. Önce JSON yedeği alın. Yeni `wltpRangeKm` ayarı varsayılan 523 km olup Ayarlar'dan değiştirilebilir. Veri şeması 15'tir; önceki sürümlerin verileri korunur. Firebase kurallarının değiştirilmesi gerekmez. Service worker önbelleği `t10x-battery-v0.9.6-range` adını taşır.


## v0.9.7 — Akıllı Araç Paneli ve menzil karşılaştırması

- Dashboard üst kısmında ekran görüntüsünden esinlenilmiş, **gerçek kayıtlardan beslenen** iPhone uyumlu panel: mevcut SOC çubuğu (%20–80 işaretli), odometre, rezervli menzil, son şarjdan beri tüketim sayacı ve yalnız doğrulanmış SOH kaydı.
- **OBD/BMS canlı bağlantısı mevcut değildir**; doğrudan OBD akımı, gerçek paket sıcaklığı, SOH ya da hücre voltajı üretilmez. Örnek ekran görüntüsünün canlı OBD verileri taklit edilmez.
- Tek dokunuşla Durum/Sürüş Gir, Şarj Kaydı, Şarj Planla. Günlük hızlı veri girişi, menzil kartının hemen altında; uzun teknik gösterge listesi açılır bölümde.
- `range-model.js` artık birbirinden ayrı **km/SOC eşdeğer menzili** ve **tüketim/kapasite eşdeğer menzili** hesaplayıp yan yana gösterir. İlki, en az 30 km ve 8 SOC puanı değişen, arada kayıtlı şarj olmayan sürüşleri kullanır. Otomatik sürüş kaydı varsa ayrıca eklenen manuel sürüşler aynı havuza katılarak çift sayılmaz. Manuel kayıtlarda arada şarj olmaması kullanıcı kontrolüne bağlıdır.
- İki hesap arasındaki fark göreli %25 içinde ise SOC/km tahminine **en az %80**, nominal kapasite senaryosuna en fazla %20 ağırlık veren **yaklaşık uzlaşım** hesaplanır. Doğrulanmış kullanılabilir kapasite girdisinde SOC ağırlığı örnekleme göre %65–85 olur. Bu algoritma bilimsel olarak kalibre edilmiş kapasite kestiricisi değildir; iki tahmin aynı yolculuklardan türeyebilir, dolayısıyla bağımsız ölçüm sayılmaz.
- Uyuşmazlık >%25 olduğunda uzlaşım yapılmaz; SOC/km eşdeğer tahmini ana kartta korunur, tüketim senaryosu ayrı gösterilir ve uyuşmazlık belirtilir.
- Kullanılabilir kapasite bilinmiyorsa 88,5 kWh nominal paket enerjisi yalnızca **iyimser olabilen senaryo** olarak kullanılır. `%100 SOC eşdeğeri` %100'e gerçekten şarj edilerek test edilmiş menzil değildir.
- Rezervli menzil, %20–80 aralığı ve 523 km WLTP farkı ayrıdır; WLTP laboratuvar koşullarıyla gerçek kullanım birebir karşılaştırılmaz.
- Mevcut Firebase yapılandırması, tek kullanıcılı RTDB kuralları, JSON yedekleme, şarj geçmişi ve `schemaVersion:15` değişmedi. `sw.js` önbellek sürümü `t10x-battery-v0.9.7-cockpit` oldu.

### Kullanım

`index.html`, `app.css`, `app.js`, `range-model.js`, `sw.js` dahil **ZIP içindeki tüm dosyaları** GitHub Pages depo köküne yükleyin. Önce mevcut uygulamadan JSON yedeği alın. Daha sonra iPhone Safari'de menzil kartı ile Dashboard hızlı girişini deneyin; varsa eski service worker güncellenmesi için sayfayı yeniden açın.


## v0.9.8 — Menzil kartında bilimsel netlik ve son 90 gün

- Dashboard kartı **“Kullanımıma Göre Tahmini Menzil”** olarak adlandırıldı. %100 SOC değeri gerçek test değil, %100 eşdeğeri tahmindir.
- Sonucun SOC/km, tüketim veya ağırlıklı birleşik **senaryo** olduğu görünür biçimde açıklanır. WLTP farkının SOH olmadığı ayrıca belirtilir.
- **Tüm kayıtlar / Son 90 gün** düğmeleri eklendi. Son 90 gün görünümü sadece tarihi bilinen yakın sürüşleri ve yakın tarihte kaydedilen tüketim sayacını içerir; eski sahiplik tüketimi yakın dönem verisi gibi kullanılmaz. Yeterli kayıt yoksa tahmin boş kalır.
- Son uygun sürüşün tarihi ve kullanılan veri kapsamı gösterilir. Dönem seçimi geçicidir; Firebase'e, yerel veri dosyasına veya veri şemasına yeni alan yazılmaz.
- Yeni veri alanı yoktur; eski Firebase kayıtları ve güvenlik kuralları korunur. Service worker cache: `t10x-battery-v0.9.8-range-clarity`.

**Bilimsel not:** SOC/km menzili araç SOC göstergesine göre doğrusal %100 eşdeğeridir. Tüketim + nominal 88,5 kWh hesabı kullanılabilir kapasiteyi ölçmez. İki yöntemin ortak kaydı kullanması sebebiyle birleşik değer bağımsız doğrulama sayılmaz. Düşük sıcaklık/yüksek hız, WLTP farkı ve batarya yıpranması birbirinden ayrılmalıdır.


## v0.9.9 — Yaz / Kış Menzil Analizi (15 Ekim 2026)

- Dashboard'da yeni **Yaz / Kış Menzil Analizi** kartı: haziran–ağustos / aralık–şubat dönemlerinde kayıtlı kilometre-SOC sürüşlerinin tahmini %100 eşdeğer menzili. İlkbahar ve sonbahar ayrı dönemdir, kıyaslamaya katılmaz.
- İkinci görünüm **Sıcak / Soğuk Hava**: yalnızca sürüş sonundaki **gerçekten kaydedilmiş dış hava sıcaklığına** göre ≥25 °C ile ≤10 °C karşılaştırılır. Geçmiş sıcaklık uydurulmaz, ortam değeri BMS batarya sıcaklığı değildir.
- **Veri yeterliliği:** her grupta en az iki bağımsız sürüş ve ≥100 km; SOC/km yöntemi için ayrıca ≥20 SOC puanlık düşüş varsa aynı yöntemle mevsim farkı gösterilir. Yetersiz veri için ön gözlem olabilir; **yüzdelik kıyas üretilmez**.
- Kaynağı doğrudan sürüş olan km + SOC önceliklidir. Tarihli sürüşe özgü tüketim varsa ayrı değerlendirilir (mesafe ağırlıklı); yalnızca sahiplik ortalaması, şarj kWh toplamı ve son şarjdan beri sayaç **mevsimsel sürüş olarak sınıflandırılmaz**.
- Mevcut ve geçmiş `driveSessions`, `trips`, `charges` kayıtları korunur. Dashboard'un **Sürüşü Bitirdim** alanına opsiyonel dış hava sıcaklığı + konumdan anlık Open-Meteo sıcaklığı eklendi. Koordinat Firebase'e yazılmaz. Dış hava kaynağı ve gözlem zamanı kaydedilir.
- Sürüşün ortalama tüketimi girilmişse önceki gibi bağlantılı ayrıntılı sürüş oluşturulur; mevsimsel hesapta bu otomatik bağlantı çift sayılmaz.
- Yeni modül `seasonal-range.js`, 18 senaryo testi `tests/seasonal-range.test.js`, SW cache `t10x-battery-v0.9.9-seasonal-range`.
- Veri şeması **15** değişmedi; Firebase UID güvenliği ve mevcut JSON yedekleri korunur.

### Kullanım

1. Sürüşü Dashboard'dan başlatın; bitirirken kilometre ve SOC'yi güncelleyin.
2. İsterseniz sürüş sonundaki **dış hava sıcaklığını** elle girin ya da “Konumdan Sıcaklık Al” düğmesine dokunun.
3. **Yaz/Kış** kartı yeterli kayıt biriktikçe hesaplanır; **Sıcak/Soğuk Hava** görünümü yalnızca sıcaklık kaydı olan sürüşleri kapsar.
4. Karttaki değerler gerçek %100 menzil testi veya SOH ölçümü değildir. Rota/hız/klima/ısıtma/lastik vb. etkiler ayrıştırılmadığı için mevsimler arası fark nedensel bir batarya ölçümü sayılamaz.

**Kurulum:** v0.9.9 ZIP içindeki bütün uygulama dosyalarını (`seasonal-range.js` dahil) GitHub Pages kök dizinine yükleyin. Öncesinde JSON yedeği alın. `database.rules.json` güncellemesi gerekmez.


## v0.10.0 — Faz 1: Sürüş kaydı sadeleştirme (21 Ekim 2026)

- Günlük kullanım: Dashboard > **Araç Durumunu Güncelle** > km, SOC > **Güncel Km + SOC Kaydet**. Sürüş başlangıcı/bitişi zorunlu değil.
- Eski `Sürüşe Başla / Sürüşü Bitirdim` araçları açılır **İsteğe bağlı ayrıntılı sürüş kaydı** bölümünde kaldı; önceki `driveSessions` ve bağlı ayrıntılı `trips` korunur.
- Yeni menzil motoru `socSnapshots` içindeki normal `observation` kayıtlarını kronolojik toplar. Art arda küçük düşüşleri yeterli SOC/km elde edilene dek birleştirir; tamamlanan aralıklar çifte sayılmaz. Minimum 30 km ve 8 SOC puanı, 100–1.000 km makul menzil koşulu geçerlidir.
- İki günlük gözlem arasında **şarj oturumu kaydedilmişse** aralık dışlanır; 7 günü aşan iki ölçüm arası boşluklar da kullanılmaz. 14 günü aşan birikmiş aralık dışlanır. **Kaydedilmemiş şarjı saptayamaz**; şarjların tamamını girmek gerekir.
- Başlangıcı ve bitişi aynı mevsimde olmayan gözlem aralıkları mevsimsel karşılaştırmaya katılmaz. **Sıcak/soğuk** görünümünde gözlem aralıklarının iki ucunda da dış hava sıcaklığı bulunması, her ikisinin aynı sıcaklık sınıfında olması ve sürenin en fazla 24 saat olması gerekir.
- Günlük kayıt formunda isteğe bağlı dış hava sıcaklığı/konumdan anlık hava okuma var; yalnız sıcaklık ve veri kaynağı saklanır, koordinat saklanmaz.
- SOC×zaman hesabında günlük farklı km gözlemleri **sürüş süresi veya park süresi olarak varsayılmaz**; eski doğrulanmış sürüş/şarj ve aynı kilometrede park gözlemleri hesaplanmaya devam eder.
- Veri şeması v15 / localStorage anahtarı v14 korunur. Yeni Firebase kuralları, OAuth yapılandırması veya JSON dönüştürme işlemi gerekmez.
- İleri fazlar (bakım, garanti, servis) **henüz bu sürüme dahil değildir**.

### Kullanım notu

1. Gün sonunda km ve SOC girin. İster günlük ister 2–3 günde bir kayıt yapabilirsiniz.
2. AC/DC şarj ettiyseniz Şarj Kayıtları bölümüne mutlaka kaydedin, aksi halde gözlem aralığının şarjsız olduğu doğrulanamaz.
3. Aynı menzil hesabına bağlı tüketim sayacı girişi isteğe bağlıdır.
4. Eski sürüş geçmişi silinmemeli; yeni kayıtları zorunlu manuel sürüş gibi oluşturmanız gerekmez.

---

## v0.12.0 — Faz 3: Garanti, Sigorta ve Kasko

Mevcut araç/batarya analizleri ve Faz 2 bakım kayıtları korunmuştur. Yeni ana menüler:

1. **Garantiler & Uzatmalar**: Araç genel garantisi (varsayılan 36 ay / toplam 100.000 km), yüksek voltaj batarya garantisi (varsayılan 96 ay / toplam 160.000 km). Resmî garanti başlangıcı **otomatik uydurulmaz**, kullanıcı garanti belgesinden girmelidir. İki ayrı eşikten önce dolanı geçerlidir. Ek garanti, servis/koruma paketi, başka teminat ve kasko ek teminatları ayrı kayıtlar halinde saklanır; temel garantinin bitişini değiştirmez.
2. **Sigorta & Kasko**: Her bir yıllık poliçe bağımsız saklanır. Firma, poliçe no, acente, başlangıç/bitiş, prim, ödenen tutar, ödeme tarihi, taksit sayısı, hasarsızlık, muafiyet, teminat, ikame araç/yol yardım, belge bağlantısı ve notlar kaydedilir. Kayıtlar düzenlenebilir/silinebilir; CSV ile dışa aktarılır. Önceki poliçe geçmişi ve yenileme tutarları karşılaştırılır; yüzde farkı nominal ₺ değişimidir.
3. **Dashboard**: İki garantinin durumunu, trafik/kasko poliçelerinin mevcut durumunu, yaklaşan veya geçen tarih/km sınırlarını gösterir.
4. **Uyarı ayarları**: Garanti için varsayılan 90 gün / 5.000 km, poliçeler için 30 gün kala uygulama içi uyarı. Bu sürüm **arka planda e-posta, push veya SMS göndermez**.

İlk kullanım sırası: *Garantiler & Uzatmalar → araç başlangıç tarihi ve kaydet → batarya başlangıç tarihi ve kaydet → Sigorta & Kasko → mevcut trafik poliçesi → mevcut kasko poliçesi → geçmiş poliçeler ve satın aldığınız ek teminatlar.* Farklı firma ve başlangıç tarihleri desteklenir.

Yeni model `coverage-model.js` ve `db.coverage` nesnesidir. Veri şeması `17`, yerel kayıt anahtarı `t10xBatteryTracker_v16` olarak ilerler; eski `v15` ve daha önceki yerel kayıtları okuyarak aktarır. Firebase Realtime Database altında mevcut kullanıcı kaydının JSON nesnesine yeni `coverage` alanı eklenir. Tek kullanıcı güvenlik kuralları değiştirilmez.

**Önemli:** Üreticinin garanti koşulları, sözleşme/poliçe kapsamı ve başlangıç tarihi aracınıza ait belgeden doğrulanmalıdır. Ek sigorta, otomatik üretici garantisi değildir. Sadece HTTPS belge bağlantıları kabul edilir; dosyaları herkese açık GitHub deposuna koymayın. Bu sürüm belgeyi uygulamaya yüklemez, erişim kontrollü bağlantısını saklar. Hasar/servis/parça değişimi eşleştirmesi Faz 4'tedir.

---

## v0.13.0 — Faz 4: Yetkili Servis, Arıza ve Parça Değişimi (22 Ekim 2026)

Yeni **Servis & Arızalar** menüsü ile Dashboard'a servis özeti eklenmiştir. Önceki şarj, batarya, sürüş, bakım, garanti, trafik sigortası ve kasko kayıtları korunur.

### Veri modeli ve giriş sırası

1. **Servis ziyareti:** Servise giriş/çıkış tarihi, kilometre, servis adı, iş emri, planlandı/serviste/tamamlandı/iptal durumu, toplam bedel, kullanıcının ödediği tutar, varsa önceki bakım kaydı ve özel erişimli belge bağlantısı.
2. **Bileşen kataloğu (isteğe bağlı ama tekrar analizi için gerekli):** Tek bir standart bileşen adı, varsa parça numarası/revizyonu. Tekrarlayan sorunlarda **aynı katalog kaydı** seçilir.
3. **Arıza vakası:** İlgili ilk servis ziyareti, bildirim tarihi, belirti, bileşen, durumu (açık/incelemede/takipte/çözüldü/çözülmedi), varsa **önceki farklı arıza vakasıyla** bağlantı. İkinci servis ziyareti aynı açık sorun içinse yeni vaka açmayın; sonraki servis işleminde **önceki vakayı** kullanın.
4. **Müdahale / parça değişimi:** İlgili servis ziyareti ve isteğe bağlı arıza vakası, işlem türü, tarih, çıkarılan/takılan parça kodları, işlem bedeli/kullanıcının ödediği miktar, belge, garanti/kasko/ek teminat türü, somut poliçe veya teminat referansı ve **karşılama kararı**.

### Analiz, rapor ve korumalar

- **Tekrarlama uyarısı**, aynı katalog bileşeni için *en az iki ayrı arıza vakası* veya *en az iki parça değişimi* mevcutsa gösterilir. Aynı açık arıza için iki servis ziyareti iki vaka sayılmaz. Bu eşikler **teknik takip göstergesidir**, üretim hatası veya hukuki kusur kararı değildir.
- Dashboard servis/arıza, açık işler ve tekrar eden bileşen sayılarını gösterir; ayrıntılı listelerde düzenleme/silme ve ziyaret durumu filtresi vardır.
- **CSV dışa aktarımı** dört kayıt türünü (ziyaret, arıza, işlem, bileşen) birlikte verir. JSON yedeği ve Firebase tam kayıt senkronizasyonuna `db.service` dahildir.
- İlişkili işlemleri olan bir arıza/ziyaret/bileşen doğrudan silinemez; önce bağlantılar düzeltilmelidir. Servis ziyareti ile Faz 2 bakım kaydı birbirine bağlanır ama bakım takvimini kendiliğinden değiştirmez.
- **Garanti, kasko veya poliçe seçimi otomatik ücretsiz onarım onayı değildir.** Servisin kabul/red kararı ayrı kullanıcı girdisidir. Genel garanti başlangıcı, poliçe kapsamı ve belge koşulları kullanıcı belgeleriyle doğrulanmalıdır.
- Servis ziyareti toplam maliyeti ile tek tek işlemlerin maliyetleri, toplam harcama göstergesinde üst üste toplanmaz; mükerrer maliyet sayılmaz. Boş tutar **bilinmiyor**, sıfır **0 ₺** anlamına gelir.
- Belge yükleme bu sürümün kapsamı değildir. **Yalnızca HTTPS belge bağlantısı** saklanır; Drive dosya erişim izinleri kullanıcı tarafından yönetilir. Özel belgelerinizi herkese açık GitHub deposuna yüklemeyin.

### Teknik not

- Yeni dosya: `service-model.js` (ayrıca `tests/service-model.test.js`). Veri şeması **18**; mevcut yerel anahtar `t10xBatteryTracker_v16` korunur; mevcut Firebase UID / güvenlik kuralları değişmez. Firebase JSON nesnesinde `service` alanı açılır. Eski veriler migration sırasında yerinde korunur.
- Service worker önbelleği `t10x-battery-v0.13.0-service` olarak yenilendi. Tüm dosyaları birlikte GitHub Pages kök dizinine yükleyin.
- JS ve model testleri ile Firebase'siz mobil Chromium lokal testi yapılmıştır. Gerçek Firebase bağlantısı ve iPhone Safari testi üretim ortamında kullanıcı tarafından doğrulanmalıdır.


## v0.18.0 – Lastikler & araç fotoğrafı (29.11.2026)
- Yalnızca kullanıcının gönderdiği `tosun.zip` v0.17.0 temel alındı.
- `tire-model.js` + `tire-ui.js`: lastik seti, DOT hafta/yılı, jant, fiyat, satıcı, takma/sökme ve gerçek kilometre toplamı, otel, 4 konumda basınç/diş derinliği, rot/balans/rotasyon kayıtları, uyarılar ve CSV dışa aktarma.
- Dashboard lastik durumu kartı; Hatırlatmalar/ICS içine DOT inceleme, diş derinliği ve mevsim geçişi (kişisel tavsiye) eklendi.
- Belgeler modülü lastik seti/otel/servis işlemine bağlantı destekler.
- `assets/t10x-vehicle.jpg` kullanıcının sağladığı T10X fotoğrafıdır; Dashboard, giriş/başlık alanı, PWA ikonları güncellendi.
- Şema v22; `t10xBatteryTracker_v21` ve Firebase eski kayıtları `tires` alanı eklenerek korunur. Eski bilgileri silmeyin, yayınlamadan önce JSON yedeği alın.
- Tire age / tread thresholds kullanıcı tanımlı kontrol uyarılarıdır. Mevzuat/üretici bakım zorunluluğu değildir.


## TOSUN v0.20.0 – Gelişmiş Lastik Yönetimi

- v0.19.0 üzerine yalnızca ekleme ve korumalı veri modeli genişletmesi. Yeni `tires.units`, `tires.positions`, `tires.unitMeasurements` dizileri; şema v24.
- Ayrı fiziksel lastik kimliği ve DOT; tarihe ve kilometreye bağlı dört konum haritası; tek lastik değişiminde bağımsız km; rotasyon geçmişi; bireysel diş ve basınç ölçümleri.
- Bireysel DOT ve diş uyarıları Hatırlatmalar/Görev Merkezi ile bağlantılı. Belgeler menüsünde bireysel lastiğe bağlantı seçilebilir.
- Set bazlı geçmiş veriler yerinde kalır; tahmini bireysel geçmiş oluşturulmaz ve iki kilometre kaynağı üst üste toplanmaz.
- Ayrıntılı kullanım için `LASTIKLER_V020_KULLANIM.md`.
- Kurulum: ZIP içindeki tüm dosyaları GitHub köküne yükleyin; cihazlar arasında sürüm farkı bırakmayın. Yeni `tire-units-model.js`, `tire-units-ui.js` ve güncellenen `tire-model.js`, `tire-ui.js`, `app.js`, `index.html`, `sw.js`, `data-safety.js`, `task-center-*.js`, `phase5-model.js` birlikte kullanılmalı.

## v0.20.1 – Aylık Enerji & Tüketim Raporu

- Analizler bölümüne tarih aralığı seçilebilen aylık enerji, mesafe, kWh/100 km, şarj kWh ve şarj maliyeti raporu eklendi.
- Önceden aylık sürüş tüketimini basit aritmetik ortalamayla hesaplayan grafik **mesafe ağırlıklı** ortalama olarak düzeltildi.
- Araçta kullanıldığı hesaplanan sürüş enerjisi, SOC temelli alternatif tahmin ve istasyondan alınan enerji birbirinden ayrılıyor; mükerrer toplanmıyor.
- Eksik kWh kayıtları 0 sayılmıyor, veri olmayan aylar 0 tüketim gibi sunulmuyor; kısmi aylar işaretleniyor.
- Seçili aylık rapor CSV indirilebilir. Metodoloji: `AYLIK_ENERJI_TUKETIM_KILAVUZU.md`.
- Şema v24 ve Firebase güvenlik/senkronizasyon mantığı **değişmedi**.

## v0.22.1d — EPVYS adres eşleştirme ve teşhis

EPVYS kabul ve sorgu durumu, OCM yerel kaynak sayısı, yeni adres normalizasyonu, aday puanı/ret gerekçeleri, A/B/C/D koordinat kalitesi ve alternatif adres sorgu biçimi. Mevcut Firebase şeması korunur. Ayrıntılar: EPVYS_ESLESTIRME_KILAVUZU.md.

## v0.22.1e — Ayarlanabilir EPVYS günlük sorgu sınırı
- Toplu coğrafi kodlama ekranında TOSUN cihaz sınırı (1–5000, varsayılan 100) kaydedilebilir. Gerçek HeiGIT kotasını göstermez.
- Kullanılan/kalan istek, yerel saatle UTC sayaç yenilenmesi ve HTTP 429 beklemesi görünür. Eski günlük sayaç ve bekleme korunur.
- Parti sınırı 100 ve 3 saniye aralık değişmedi. Firebase ve IndexedDB yapısına dokunulmadı.

## v0.22.1f — Tesis bazlı OCM koordinat eşleştirmesi

A1 istasyon kimliği ile A2 tesis konumu ayrıldı. Açık adres ve tesis adı ağırlığı artırıldı; farklı markanın aynı tesisteki koordinatı A2 tahmini olarak saklanabilir. EPDK teknik bilgileri değişmez, OCM kaydı A2 ile birleştirilmez. A2 mor harita noktasıdır, otomatik durak seçimine uygun değildir (`planningEligible: false`). Mevcut OCM önbelleği tekrar değerlendirilir; HeiGIT kotası kullanılmaz. B/C/D sonuçları, Firebase ve kota yönetimi korunur. Bkz. EPVYS_TESIS_KILAVUZU.md.
