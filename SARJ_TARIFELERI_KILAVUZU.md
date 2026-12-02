> **v0.22.5 güncellemesi:** Tarifeler artık ekonomik ve dengeli plan aramasında kullanılır. [Maliyet optimizasyonu kılavuzu](EV_MALIYET_OPTIMIZASYONU_KILAVUZU.md). Aşağıdaki v0.22.3d açıklamaları tarihsel olarak korunmuştur.

# TOSUN v0.22.3d — Şarj Tarifeleri Yönetimi ve Fiyat Geçmişi

## Kurulum

Bu bir **v0.22.3b2 üzerine fark paketi**. HGM/TomTom aşaması (v0.22.3c) beklemede. Mevcut araç JSON yedeğini alın, arşivi açıp içindeki dosyaları aynı dizin yapısıyla GitHub deponuza yükleyin. Özellikle yeni `charge-tariff-model.js` ve `charge-tariff-ui.js` dosyalarını unutmayın. GitHub Pages dağıtımı bitince sayfayı Ctrl+F5 ile yenileyin; alt bilgide v0.22.3d görünmeli. iPhone'da eski PWA önbelleği varsa kapatıp yeniden açın/yenileyin; veri silme işlemi yapmayın. Firebase config, kurallar, EPDK veritabanı, günlük otomasyon, API anahtarları ve rota motoru değişmez.

## 1. Şarj tarifelerini girme

**Batarya & Şarj → Şarj Tarifeleri** menüsünde yerel sağlayıcı listesi, kişisel şarj defterindeki adlar ve mevcut EPDK REST kayıtlarının marka adları gösterilir. EPDK yüklenmediyse yerel liste kullanılabilir. Hiçbir fiyat hazır/güncel piyasa fiyatı olarak yüklenmez. Boş = bilinmiyor, 0 = açıkça ücretsiz olduğu teyit edilmiş tarife.

1. İlgili sağlayıcıyı arayın; **+ AC** veya **+ DC** düğmesine basın. Rota ile eşleşmesi için EPDK marka adını seçmeniz önerilir.
2. KDV dahil TL/kWh fiyatını, yürürlük başlangıcını, son kontrol tarihini ve kaynağını girin. İsterseniz kaynak HTTPS bağlantısını ve notu ekleyin.
3. Gerekliyse güç aralığı, istasyon, soket, üyelik ve saat istisnaları bölümünü açın. Güç nominal soket gücüdür; üst sınır hariç. Örneğin 120–180 kW: 120 dahil, 180 hariç. 180 ve üzeri ayrı kayıtla tanımlanabilir.
4. Kaynağı ve koşulları teyit kutusunu işaretleyerek yeni tarife kaydedin. Ücretsiz fiyat için ayrıca 0 TL/kWh teyidi gerekir. Bir tarife yalnızca doğrulanmış olduğunu sizin belirttiğiniz anlamına gelir; TOSUN sağlayıcının servisinden fiyat doğrulamaz.

İstasyon (ŞRJ) ve soket (SKT) numaraları EPDK istasyon detayındaki tam kimliklerdir. Soket için istasyon no zorunludur. İsteğe bağlı saat aralıkları Türkiye yerel saati (Europe/Istanbul), başlangıç dahil ve bitiş hariçtir; örneğin 22:00–06:00 geceyi aşabilir. Yürürlük tarihi de Türkiye tarihine göre uygulanır.

## 2. Fiyat geçmişi

Yürürlük başlangıcı dahil, bitiş tarihi hariçtir. Bitiş boşsa aynı koşuldaki daha yeni sürümün başlangıcına kadar yürürlük varsayılır. Aynı sağlayıcı/tür/konum/güç/üyelik/saat koşullarının aynı başlangıç gününde ikinci kayıt oluşturulamaz. Değişiklik için **Yeni sürüm** düğmesi önceki koşulları forma alır, yeni tarih ve kaynak teyidi ister. Eski fiyat silinmez. Yeni kayıt gelecekte yürürlüğe girebilir. Son kontrolün 30 günü aşması yalnızca uyarıdır; kayıt otomatik silinmez ya da geçersiz sayılmaz.

Örnek (tamamen temsili): A markası DC 12,00 TL/kWh 1 Kasım'dan, 14,00 TL/kWh 1 Aralık'tan itibaren. 30 Kasım sorgusunda 12, 1 Aralık sorgusunda 14 görülür. Daha yeni bir sürüm sona erdiğinde eski sürüm kendiliğinden yeniden başlamaz. Aynı koşullara geçici zam/indirim eklediyseniz bitiş sonrası fiyat için ayrı sürüm girin. Farklı üyelik veya saat koşulu sona ererse uygun genel kayıt yeniden kullanılabilir. Hatalı fiyatı **Hatalı kaydı iptal et** ile gerekçeli olarak iptal edebilirsiniz; audit geçmişi korunur, iptal edilen hatalı sürüm hesaplara girmez. Uygun eski sürüm bu düzeltmeden sonra tekrar seçilebilir. Yeni geçerli fiyatı iptal işlemiyle değil yeni sürümle tanımlayın.

Sağlayıcı özetinde seçilen tarih itibarıyla marka genelindeki üyelik dışı AC/DC fiyat aralığı gösterilir; koşullu fiyatlar ayrıca belirtilir. Bu aralık bütün istasyonlar veya saatler için fiyat garantisi değildir. Tarih/tür/durum ve metin filtreli geçmiş tablosu, tüm kayıtları (iptal dahil) saklar. **Tarife CSV indir** tüm fiyat geçmişini dışa aktarır; ana JSON yedeği ayrıca fiyat kitabını ve ad eşleştirmelerini içerir.

## 3. Şarj defterinden fiyat önerileri

Önceki sahibin kayıtları hariç olmak üzere, enerji ve tutarı bilinen kendi şarj işlemlerinden gözlenen birim bedel = ödenen TL / alınan kWh hesaplanır. Örneğin 595 TL / 42,5 kWh = 14,00 TL/kWh (temsili). Geçmiş işlemler, kampanya/üyelik/otopark/işgaliye nedeniyle genel fiyat olmayabilir. Tutarı eksik kayıt ücretsiz kabul edilmez; açıkça sıfır girilmiş tutar ücretsiz işlem gözlemi olarak işaretlenir. Gözlenen tepe kW nominal soket gücü yerine kullanılmaz.

Şarj defterindeki sağlayıcı adı ile EPDK marka adı farklıysa **Şarj kaydı adını EPDK markasıyla eşleştir** formunu kullanın. Bu eşleştirme sadece gözlem/öneri ekranını etkiler; eski şarj kayıtları ve EPDK verisi değişmez. Rota hesabı EPDK marka adını (marka yoksa işletmeci adını) kullanır. Eşleştirme benzerlik/fuzzy aramayla otomatik yapılmaz.

**Öneriyi forma al** gözlenen fiyatı 4 ondalık basamağa yuvarlar ve kaynak açıklamasıyla forma getirir; yürürlük başlangıcı ile kontrol tarihi boş bırakılır. Gerçek yürürlük, fiyat koşulları ve güncel kaynak teyidini sizin girmeniz gerekir. Aynı marka için mevcut genel kayıtla fark gösteriliyorsa bu sadece gözlenen bedel karşılaştırmasıdır; istasyon, nominal güç ve üyelik koşulları bilinmiyor olabilir. Hiçbir öneri otomatik fiyat değişikliği yapmaz.

## 4. Akıllı EV Rota Planlayıcı

Mevcut algoritma en hızlı, en az durak ve sabit durak sayılı seçenekleri eskisi gibi hesaplar. **Şarj eğrisi, sapma ve fiyat varsayımları** altında fiyat kaynağı:

- **Kayıtlı sağlayıcı tarifeleri (varsayılan):** uygun DC fiyatları şarj başlangıç tarih/saatinde, nominal CCS gücü ve istasyon/soket kimliği ile eşleştirir. Üyelik etiketi boşsa yalnızca genel fiyat kullanılır. Etiket girilirse tam eşleşen üyelik fiyatı dikkate alınır; ilgili etiket için tarife yoksa uygun genel fiyat aranır.
- **Kayıtlı tarifeler + açık manuel yedek:** eşleşmeyen veya belirsiz fiyatlar için sizin belirlediğiniz tek TL/kWh değeri tahmin olarak kullanılır. Yedek kullanılan durak işaretlenir.
- **Yalnız manuel tek fiyat:** bütün duraklar için sizin girdiğiniz fiyat; önceki sürümün yaklaşımı. Manuel veya yedek değeri boş bırakılırsa hesap başlatılmaz.

Tarife seçimi: soket istisnası istasyondan, istasyon istisnası marka genelinden önceliklidir. Aynı konum kapsamındaki koşul daha belirleyiciyse (güç/saat/üyelik) genel kaydı geçebilir. Birbiriyle çakışan, aynı öncelikte veya birbirine göre üstün olmayan farklı fiyatlar belirsiz sayılır; otomatik olarak en düşük fiyatı seçmeyiz. Aynı en yüksek nominal güce sahip birden fazla uygun CCS soketinin fiyatı farklı ya da eksikse soket seçimi belirsiz olduğundan kesin bir fiyat tahmini yapılmaz. Başlangıç zamanında eşleşen fiyat tüm tahmini oturum enerjisine uygulanır; başlangıç ve bitiş eşleşmesi farklıysa uyarı verilir. Saat içinde ayrıntılı kWh dağılımı, otopark, işgaliye, sabit ücret ve canlı fiyat dahil değildir.

Her durakta tahmini alınacak kWh × TL/kWh ve kaynağı; alternatif planlar tablosunda maliyet gösterilir. Fiyatı bilinmeyen durak varsa toplam bilinmiyor; hesaplanan kısmi maliyet ve eksik kWh ayrı gösterilir. Şarj gerekmiyorsa planlanan DC maliyeti 0 TL (evdeki/başlangıçtaki enerjinin maliyeti değil). Eksik fiyatı durak kartından veya tarife menüsünden girebilirsiniz. Yeni tarifeler mevcut planın maliyetine yeniden yansıtılır; geometri, hedef SOC ve başarılı yol kontrolü fiyat değişti diye silinmez. Yol doğrulamasından sonra güncel tahmini şarj zamanı ve enerjisiyle fiyat tekrar hesaplanır.

**Bu sürüm maliyet optimizasyonu yapmaz.** Bilinen tarifeler, aday seçimini veya hesaplanmış rotayı değiştirmez; fiyat bazlı aday tercihi ve en ucuz plan v0.22.5'e bırakılmıştır. Rota zamanları/sapmaları ve maliyetler hâlâ model tahminidir, yola çıkmadan operatör uygulamasında teyit edilmelidir. Maliyet yalnız planlanan DC alımını kapsar; başlangıçta bataryadaki enerji ve otoyol/feribot/otopark bedeli dahil değildir.

## 5. Veri güvenliği ve kabul testi

- Fiyat defteri, kişisel araç `appData` içinde isteğe bağlı `tariffs.records` ve `tariffs.aliases` alanlarında saklanır. Eski yedekler boş fiyat defteriyle açılır; ilk tarife veya ad eşleştirmesi kaydedilene kadar yeni alan eklenmesi gerekmez. Şema etiketi 25 ve depolama anahtarı korunmuştur. Mevcut Firebase işlemsel eşitleme, çakışma koruması, yerel/bulut yedekleri ve JSON yedeği kullanılır. Firebase veya EPDK ayarı değişmez. CSV, JSON yedeğinin yerine geçmez.
- Bütün cihazları güncelleyin. Önceki fiyat defteri, sahiplik maliyetleri veya şarj kayıtları değiştirilmez; maliyet raporları gerçek kaydedilmiş harcamalara dayanır. Kaydedilen tarifeleri cihazlar arasında ancak Firebase eşitlemesi başarılıysa ortak görebilirsiniz.
- Fark paketinin 30 JavaScript test dosyası normal çıkış verdi; gerçek EPDK ham dosyası ve eski EPVYS verisiyle regresyon yapıldı. 175 EPDK marka adı çıkarıldı; gerçek 100 CCS istasyon kimliğiyle sentetik fiyat eşleştirmesi geçti. Masaüstü/390px Chromium testlerinde gerçek uygulama kodu ve Web Worker, sentetik şarj verileri, bellek içi depolama ve taklit EPDK/ORS kullanıldı. Canlı Firebase, HeiGIT, operatör fiyat servisi ve gerçek iPhone kabul testi yapılmadı.
- Kurulum sonrası en çok kullandığınız bir markada kaynak teyitli DC/AC fiyatını kaydedin. Farklı bir yürürlük günüyle ikinci fiyat girip tarih filtresini kontrol edin. Bir şarj planı hesaplayın; bilinmeyen fiyatların 0 sayılmadığını, yol doğrulamasından sonra maliyetin güncellendiğini ve iki cihazda eşitleme durumunu inceleyin. Deneme fiyatlarını gerçek tarife gibi bırakmayın.
