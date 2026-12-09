# TOSUN v0.27.1 — EPDK sağlayıcı/istasyon eşleştirme ve Excel tarife yönetimi

## Geçiş

- v0.27.0 tam kaynak paketi temel alınmıştır. Mevcut GitHub kişisel yapılandırma dosyalarını koruyarak paketi yükleyin; tarayıcı verilerini veya Firebase kayıtlarını silmeyin. İlk toplu işlemden önce JSON yedeği alın.
- PWA statik önbelleği v0.27.1 olarak sürümlendi. Ekranın altındaki sürüm numarasını kontrol edin.
- Firebase şema sürümü ve güvenlik kuralları değiştirilmedi. Şarj kayıtlarına yalnız ek, isteğe bağlı kimlik alanları eklenir: `providerSource`, `providerOriginal`, `providerMappedAt`, `stationId`, `stationName`, `stationAddress`, `stationProvince`.
- EPDK listesi, cihazda/bulutta mevcut resmi REST istasyon kayıtlarının eksik/kaldırılmış olmayan satırlarından marka bazında türetilir. Marka yoksa mevcut rota motorundaki gibi işletmeci adı kullanılır. Eski kişisel liste arşiv olarak saklanır, yeni şarj/tarife listesine karıştırılmaz. EPDK listesi yüklenmezse eski kişisel liste otomatik olarak yerine geçmez.

## 1. Şarj tarifeleri ekranı

Şarj Tarifeleri Yönetimi > Sağlayıcıların kayıtlı tarifeleri yalnızca güncel EPDK markalarını gösterir. Trugo ve Trugo Şarj gibi kişisel/EPDK mükerrer isimler artık aynı tabloda ayrı sağlayıcılar olarak görünmez. Geçmişte girilmiş tarifeler geçmiş defterinde ve CSV yedeğinde korunur. Eski markaya bağlı tarifeler kendiliğinden yeni markaya dönüştürülmez; varsa gerçek EPDK markası için yeni, teyitli bir fiyat sürümü girin. EPDK servisinden fiyat alınmaz. Boş fiyat ücretsiz anlamına gelmez.

## 2. Mevcut şarj kayıtlarını eşleştirme

1. Şarj Tarifeleri Yönetimi > Geçmiş şarj kayıtlarını EPDK ile eşleştir bölümünü açın.
2. Eski sağlayıcı adını seçin (örn. Trugo Şarj). Kayıt listesinde tarih, konum, enerji ve tutarı kontrol edin. Sayfalama ile tüm kayıtlar incelenebilir.
3. Hedef EPDK markasını (örn. Trugo) seçin. Tüm kayıtlar gerçekten bu markaya aitse “Bu adı kullanan kayıtları güncelle” düğmesine basıp onaylayın. Farklı markalara ait kayıt varsa tek tek düzenleyin. Ev/iş/şebeke dışı kayıtları resmi marka gibi eşleştirmeyin.
4. Sistem eski adı `providerOriginal` alanında ve eşleştirme tarihini `providerMappedAt` alanında korur. Gerçekleşen tutar, enerji, tarih, kilometre, SOC, not, serbest konum ve diğer ölçümler değişmez. Mevcut istasyon kimliği seçilen marka ile uyuşmazsa toplu işlem durdurulur.
5. Aynı bölümde “EPDK markalı – istasyon seçilmemiş” seçeneği ile marka eşleşmiş fakat istasyonu eksik kayıtları bulabilirsiniz.

## 3. Tam istasyon seçimi

Şarj Kayıtları > Düzenle veya yukarıdaki kayıt listesinden “Kaydı düzenle” düğmesini kullanın. EPDK markasını seçtikten sonra istasyon arama alanında il, istasyon adı, adres veya ŞRJ numarası ile daraltın. İlk 80 eşleşme gösterilir; daha fazla sonuç varsa aramayı daraltın. İstasyonun adı, ili, adresi ve EPDK numarası birlikte görünür. Gerçek şarj istasyonunu doğrulamadan seçmeyin; bilinmiyorsa boş bırakın. EPDK'da artık görünmeyen önceden eşleştirilmiş bir istasyonun kimliği aynı kayıt ve marka korunuyorsa silinmez.

Eski şarj kaydında yalnız bu bilgileri değiştirmek için **Yalnız sağlayıcı / istasyonu güncelle** düğmesini kullanın. Bu düğme diğer form alanlarındaki düzenlemeleri uygulamaz ve güncel araç SOC/km durumuna dokunmaz. Diğer şarj bilgilerini de değiştirmek isterseniz normal Kaydet düğmesini kullanın.

Yeni kayıtlar için EPDK listesi ve isteğe bağlı istasyon seçimi kullanılır. Şebeke dışı gerçek şarjlar için ayrı “Özel / ev / iş / şebeke dışı” seçeneği vardır; bunlar EPDK tarifeleri tablosuna eklenmez. Sağlayıcı bilinmiyorsa boş bırakılabilir. Serbest konum/açıklama alanı aynen durur. Şarj CSV'sinde EPDK kimliği ve eski sağlayıcı adı ilave sütunlardır.

## 4. Excel ile toplu fiyat düzenleme (.xlsx)

1. Tarife tarihini seçin. **Excel şablonu / güncel tarifeler** düğmesi seçilen tarihte yürürlükteki EPDK tarifelerini (koşullu tarifeler dahil) ve eksik genel AC/DC fiyatları için boş satırları tek bir `Tarifeler` çalışma sayfasında dışa aktarır. İndirilen dosya gerçek XLSX biçimindedir; harici CDN veya Excel makrosu gerekmez. Tüm geçmiş fiyatlar için mevcut CSV/JSON yedeğini kullanın.
2. Excel'de fiyat (KDV dahil TL/kWh), yürürlük başlangıcı, gerekiyorsa bitiş, nominal güç alt/üst sınırı, istasyon/soket numarası, üyelik, saat aralığı, kontrol tarihi ve kaynak bilgilerini girin. Kaynak zorunlu; HTTPS bağlantısı ve not isteğe bağlıdır. Başlangıç dahil, bitiş hariçtir. Tarihler `YYYY-AA-GG`, `GG.AA.YYYY` veya Excel'in 1900 tarih sistemiyle geçerli tarih hücresi olabilir. Türkçe ondalık virgül (ör. `12,50`) veya nokta desteklenir.
3. Mevcut fiyatı değiştirmek için ilgili satırın ID'sini ve koşullarını değiştirmeyin. Yeni fiyat ve önceki başlangıçtan ileri yeni yürürlük başlangıcı girin; kontrol tarihi ve kaynak/teyit bilgisini güncelleyin. Yeni koşul (ör. istasyon özel fiyatı) için ID'si boş yeni satır ekleyin. Boş fiyatlı şablon satırlarını boş bırakın. Geçmiş fiyatı yanlışlıkla silmek/üzerine yazmak mümkün değildir; aynı başlangıç tarihindeki hatalı fiyatı düzeltmek için önce uygulamadan gerekçeli iptal yapın. Excel içe aktarma satır silerek iptal yapmaz.
4. Excel ile toplu tarife yönetimi panelinde .xlsx dosyasını seçin, kaynak/fiyat teyidini işaretleyin; yeni 0 TL fiyatlar için ayrıca gerçekten ücretsiz tarife onayı verin.
5. **İçe aktarma önizlemesi** ile yeni sürüm, değişmemiş satır, boş satır ve hata sayısını görün. Yeni fiyatların ve koşulların ilk 100 satırı, hataların ilk 100 satırı gösterilir. Önizleme hiçbir veriyi kaydetmez. Hatalı satır varsa dosyanın hiçbir yeni fiyatı kaydedilmez. Hataları düzeltip tekrar önizleyin. Formül, makro, dış bağlantı ve 1904 tarih sistemi kabul edilmez; formülleri değer olarak yapıştırın. En fazla 12 MB ve 12.000 veri satırı kabul edilir.
6. **Onayla ve yeni sürümleri kaydet** ile geçerli toplu işlemi uygulayın. Aynı içeriği yeniden içe aktarmak mükerrer fiyat oluşturmaz. Veri veya EPDK listesi değişirse yeniden önizleme gereklidir. Önceki fiyat sürümleri korunur; eski şarj oturumlarının gerçek maliyetleri değişmez. Yeni fiyatlar mevcut rota maliyet modeline yürürlük tarihi ve koşullarıyla bağlanır. Aktif planlar için maliyeti yeniden hesaplayın.

### Örnek (temsili, piyasa fiyatı değildir)

- Trugo DC 12,50 TL/kWh, 01.11.2026 başlangıç; sonraki sürüm 13,75 TL/kWh, 09.12.2026 başlangıç.
- 8 Aralık tarihinde eski fiyat, 9 Aralık itibarıyla yeni fiyat kullanılır. Önceki fatura tutarı değişmez.
- 0 TL yalnız özel ücretsiz tarife teyidiyle geçerlidir. Belirsiz veya boş fiyat tahminlerde bilinmiyor olarak kalır.

## 5. Test sonuçları ve sınırlar

- 101/101 otomatik test geçti (önceki 98 + 3 yeni model testi). EPDK marka/istasyon kimliği, toplu eşleştirme, eski değerlerin korunması, Excel sürüm geçmişi, hatalı satırda atomik ret, 0 TL teyidi ve istasyon/soket uyumu kontrol edildi.
- Yeni tarayıcı kabul testi: sentetik EPDK ve eski şarj kayıtlarıyla Trugo Şarj → Trugo, istasyon seçimi, yalnız kimlik kaydı, özel sağlayıcı ayrımı, gerçek XLSX indirme, açık kaynak Excel uyumlu kütüphaneyle düzenleme, yeniden yükleme, mükerrer engeli, formül reddi, 390/768/1440 px taşma kontrolü başarılı.
- Önceki genel sürüm tarayıcı testi de başarılı: eski veri koruma, ayarlar, araç dosyası ve altı ekran genişliği.
- Gerçek kişisel Firebase verileri, gerçek EPDK listesi ve Microsoft Excel/telefon üzerindeki canlı kabul testi bu çalışma sırasında yapılmadı. Fiyat verileri temsili test verileridir; kullanıcının fiyatı kaynaktan teyit etmesi gerekir. Otomatik marka/istasyon tahmini veya veri toplama yapılmadı.
- Navigasyon sağlayıcıları, TomTom lisans kısıtları, rota optimizasyonu ve mevcut konum işlevleri değişmedi.
