# TOSUN v0.27.4 – Merkezi sağlayıcı logo kütüphanesi

## 1. Güncelleme ve ilk geçiş

v0.27.3 tam kaynak paketine dayanmaktadır. Firebase Realtime Database kullanılır (Firestore veya Firebase Storage kurulması gerekmez). Mevcut Firebase yapılandırmasını ve UID erişim kurallarınızı koruyun. GitHub Pages köküne yeni paketin **tüm** dosyalarını birlikte yükleyin. İlk açılışta v0.27.4 sürümünü kontrol edin. Tarayıcı verilerini silmeyin ve eski logoların bulunduğu cihazı kullanın. Araç JSON yedeğinizi ayrıca indirin. Logo kütüphanesi araç JSON yedeğinden bağımsızdır.

1. Şarj Tarifeleri → Sağlayıcı logoları ve harita simgeleri → Merkezi logo kütüphanesi bölümünü açın.
2. İlk açılışta Firebase senkronizasyon durumunun hazır olmasını ve EPDK marka listesinin yüklenmesini bekleyin. Eski logoların sayısı, aktarılabilir ve atlanacak kayıt sayıları gösterilir.
3. Önce **Logo JSON yedeği indir** ile eski yerel kopyaları da içeren bağımsız yedek alın.
4. **Bu cihazdaki eski logoları aktar** düğmesine basın ve onaylayın. Sadece bulutta hiçbir kaydı olmayan ve EPDK markasıyla tam normalleştirilmiş eşleşmesi bulunan geçerli 96×96 PNG'ler aktarılır. Bulutta bulunan ve geçmişte silinen markalar üzerine yazılmaz. Eşleşemeyenler ve tüm eski kopyalar cihazda korunur. Eski yerel kaynak yeniden yüklenmedikçe logo 96×96 boyutundadır; v0.27.3 orijinal dosyayı saklamadığı için orijinalini bu kayıttan geri üretmek mümkün değildir.
5. Diğer cihazda da v0.27.4'e güncelleyin ve aynı Firebase hesabıyla giriş yapın. Logoları yeniden yüklemek veya Google Drive'a giriş yapmak gerekmez. Logo seçili markanın önizlemesinde, istasyon listelerinde ve iki haritada kullanılır. Başka cihazlarda eski yerel logolar varsa, bu adımı o cihazda da uygulayın; mevcut bulut kayıtları korunacaktır.

## 2. Hibrit mimari

| Katman | İçerik | Erişim |
|---|---|---|
| Firebase Realtime Database `users/<uid>/brandLogos` | EPDK marka adı, normalize edilmiş anahtar, 96×96 PNG, kaynak, sürüm, silme bilgisi, Drive arşiv kimliği | Mevcut UID kuralları; otomatik değişiklik dinleyicisi |
| Google Drive `TOSUN/Sağlayıcı Logoları` | Orijinal PNG/JPG/WebP dosyaları; eski veya bulunamayan orijinal için isteğe bağlı 96×96 PNG | `drive.file` kapsamı, kullanıcı onayıyla |
| Google Drive `TOSUN/Veri Yedekleri` | Ayrı taşınabilir logo JSON yedekleri | Özel Drive dosyası |
| Cihaz | Firebase UID'ye özgü küçük görsel önbelleği, henüz arşivlenmemiş yeni orijinaller için IndexedDB; eski v0.27.3 kopyası | Harita çiziminde yerel kullanım; önceki Firebase oturum koruması aynen geçerli |

- Firebase logo kütüphanesinin şeması 1, araç veri şeması 25 olarak kalır. Mevcut `appData` ve araç kurtarma verileri değişmez. Firebase kütüphanesinde en çok 300 marka (silinmiş kayıtlar dahil), toplam 750.000 karakter PNG verisi ve 1,2 MB JSON sınırı vardır. Yeni dosya başına 2 MB giriş ve 200 dosya toplu seçim sınırları korunur. Küçük PNG'ler 96×96 boyutuna uyarlanır. Her istasyon için yeni ağ isteği yapılmaz; aynı markanın logosu tüm istasyonlarında kullanılır. Canlı dinleyici değişiklikleri alır; yeni oturumda veya yeniden bağlantıda sunucunun tamamını yeniden iletme ihtimali vardır.
- Firebase işlemleri marka bazında sürüm karşılaştıran tek atomik transaction kullanır. Farklı markaların eşzamanlı değişikliği birleşebilir; aynı markanın eski sürümle üzerine yazılması veya toplu kısmi kayıt engellenir. Silme kaydı saklanarak eski yerel kopyanın otomatik geri gelmesi önlenir. Oturum kapandığında görüntü belleği temizlenir. Çevrimdışı önbellek salt okunur; bağlantı yoksa yeni yazma yapılmaz. Mevcut uygulamanın Firebase oturum kapısı çevrimdışı erişimi kısıtlayabilir; bu sürüm çevrimdışı kimlik doğrulama eklemez.
- Bulut yazma onayından önce kaydedildi mesajı verilmez. Bağlantı koparsa Firebase işlemi sonuç bekleyebilir. Tarayıcı verilerini silmeden önce işlemin sonucunu kontrol edin. Yerel önbellek dolarsa Firebase kaydı korunur ve uyarı gösterilir.

## 3. Google Drive arşivi

1. Mevcut Belgeler sayfasındaki Google Web OAuth Client ID kullanılacaktır. Daha önce Drive yükleme işlevi çalışıyorsa yeni Cloud projesi veya API kapsamı gerekmez. Aksi halde `GOOGLE_DRIVE_KURULUM.md` adımlarını izleyin. Client ID bu cihazda kalır. Şifre, client secret, erişim tokenı veya servis hesabı anahtarını pakete/GitHub'a yazmayın.
2. İlk aktarımda eski logo kopyalarını arşivlemek için **Orijinal bulunamazsa 96×96 PNG kopyasını arşivle** seçeneğini işaretleyin. **Eksik logoları Drive'a arşivle** düğmesine basın; doğru kişisel Google hesabını seçip izin verin. Google SDK ilk açılışta hazır değilse tarayıcıda düğmeye bir kez daha dokunmanız istenir. Uygulamanın kendisinin oluşturduğu işaretli TOSUN klasörleri kullanılır; aynı adlı önceden elle oluşturulan klasörlerle karışması önlenir.
3. Yeni tekli/toplu yükleme veya kaynak üzerinden indirmede, orijinal görsel geçici olarak yükleyen cihazın IndexedDB alanına yazılır. 96×96 kopya Firebase'e kaydedilir. Ardından aynı cihazda arşiv düğmesini kullanın. Orijinallerin Drive'a aktarımı otomatik değildir; kullanıcı izni gerektirir. IndexedDB kotası/erişim hatasında orijinal yerel kuyruğa yazılamayabilir ve uyarı gösterilir; kaynak dosyaları elinizde tutun. Cihaz verilerini silmeyin. Aktif olmayan eski sürümlerin henüz arşivlenmemiş orijinalleri otomatik arşivlenmez; değiştirmeden/silmeden önce arşivleyin.
4. Orijinal başarıyla Drive'a kaydedilip Firebase'e aynı sürümün arşiv kimliği yazıldıktan sonra o orijinalin bekleyen yerel kopyası kaldırılır. Yalnız optimize edilmiş kopyası arşivlenen bir logo daha sonra yükleyen cihazda orijinali bulunursa orijinale yükseltilebilir. Drive hatası Firebase logo gösterimini engellemez. Tekrar denemede aynı sürüm ve kopya türü için bulunan arşiv dosyası kullanılır; eşzamanlı Drive arşiv işlemlerinde veya ağ sonucu belirsiz olduğunda mükerrer dosya ihtimali tamamen ortadan kaldırılamaz.
5. Marka bazında senkronizasyon ve arşiv durumu listesinden `Drive orijinal`, `Drive 96×96 kopya` veya `Drive arşivi bekliyor` durumunu görebilirsiniz. Drive bağlantısı dosyanın halen mevcut olduğunu garantilemez; kullanıcı dosyayı Drive'dan manuel silerse referans eski kalabilir. Logo silme yalnız aktif Firebase kaydını kaldırır; Drive geçmişi otomatik silinmez. Eski sürümleri Drive hesabınızdan kendiniz yönetirsiniz.

Drive'a otomatik herkese açık paylaşım izni verilmez. Uygulama herhangi bir `permissions` değişikliği yapmaz. Google hesabı ve arşiv klasörünüzün mevcut paylaşım ayarlarını kontrol edin. Orijinal dosyalar sadece sizin açık onayınızla Drive'a gider; görsellerde olabilecek kişisel metaverilere dikkat edin. Harita çizilirken Google Drive, üçüncü taraf logo sunucusu veya Google OAuth çağrısı yapılmaz. Kullanım izni olan marka görsellerini kullanın.

## 4. Yedekleme ve geri yükleme

- **Logo JSON yedeği indir**: aktif logo kütüphanesi, silme kayıtları, arşiv referansları ve mevcut cihazın eski logo kopyasını içerir. Orijinal dosya baytları ve erişim tokenları içermez. Araç JSON yedeğinden ayrıdır.
- **Logo JSON yedeğini Drive'a kaydet**: aynı içeriği özel Drive TOSUN/Veri Yedekleri klasörüne yazar. Otomatik zamanlanmış yedekleme yoktur.
- **Logo yedeğini geri yükle**: daha önce indirilen veya Drive'dan indirilen JSON dosyasını seçin. Mevcut aktif logolar korunur; sadece eksik, geçerli ve EPDK'da eşleşen markalar eklenir. Geçmişte silinmiş markaların geri gelmesi için ayrı kutuyu işaretleyin. Önce kaç kaydın ekleneceği/atlanacağı açıklanır ve açık onay istenir. Yeni sürüm oluşturulduğundan eski arşiv referansı yeniden bağlanmaz; istenirse yeniden arşivleyin. Bozuk/geçersiz yedek, aşırı boyut veya işlem çakışmasında toplu aktarım reddedilir.

## 5. Kullanıcı kabul testi

- Güncelleme öncesi eski logoların bulunduğu cihazda tarayıcı verisini koruyun. Ayrı logo JSON yedeği alın. Eski logoları Firebase'e aktarın; başka cihazda v0.27.4 ve aynı Firebase hesabıyla görünmelerini kontrol edin.
- Bir test logosu yükleyin. Marka durum listesini, Drive arşiv düğmesini ve Drive klasöründe orijinal dosyayı doğrulayın. Eski bir logo için 96×96 seçeneğini kullanın. Aynı logo arşivini tekrar deneyin; yeni dosya oluşmaması beklenir.
- İki cihazda fiyat ve logo listelerini/haritaları açın. Bir test logosunu değiştirin ve kaldırın; diğer cihazda güncellendiğini, Drive dosyalarının korunmuş olduğunu görün. Bir logo JSON yedeği alın, test logosunu silin, açık geri yükleme onayıyla eksik kaydı geri getirin.
- 114 otomatik test (önceki 108 + 6 yeni), Chromium tarayıcı kabul testi: iki cihaz model simülasyonu, UID ayrımı, eski logo aktarımı, kayıpsız eski cihaz kopyası, atomik çakışma kontrolü, tombstone, yedek doğrulaması, orijinal/96×96 Drive multipart arşiv işlemi, tekrar kullanma, JSON Drive yedeği ve geri yükleme, toplu logo ve önceki iki harita/fiyat akışı. Firebase ve Google Drive API, OAuth, IndexedDB ve MapLibre kontrollü test taklitleriyle sınanmıştır. Gerçek Firebase/Drive hesabı, Google OAuth izinleri, gerçek IndexedDB kota davranışı ve WebGL harita saha testi yapılmadı. Hesabınızda kullanıcı kabulü gereklidir. Firebase Realtime Database mevcut UID kuralları logo alt yolunu kapsar; özel daha dar kurallarınız varsa erişimi kontrol edin, güvenlik kurallarını herkese açmayın.
