# TOSUN v0.22.1b — EPVYS toplu kabul ve Firebase

## İlk geçiş (mevcut 16.800 istasyonlu cihaz)
1. v0.22.1a uygulamasında EPVYS JSON dışa aktar ve araç JSON yedeği al. Tarayıcı site verilerini temizleme; aynı GitHub Pages adresinde güncelle.
2. Güncelleme ZIP dosyalarını mevcut depoya aktar. Firebase yapılandırmasını veya kurallarını değiştirme. Ctrl+F5 ile v0.22.1b sürümüne geç.
3. Aynı Firebase hesabıyla giriş yap. EPVYS ekranında mevcut kayıt/soket sayılarını kontrol et. Eski IndexedDB adı ve `main` anahtarı korunmuştur.
4. OCM verisi varsa **Mevcut kayıtları topluca kabul et / konum eşleştir** düğmesine bas ve özeti onayla. Yoksa önce OCM verisini yenileyebilirsin; OCM yokken de kayıt kabulü yapılır.
5. Firebase eşitleme otomatik başlar. “Buluta kaydedildi” ve beklenen istasyon sayısını gör. Eğer yalnızca eski kayıtları taşımak istiyorsan veya otomatik aktarım başarısızsa “Bu cihazdaki EPVYS verisini buluta gönder” düğmesini kullan.
6. İkinci cihazda aynı güncel uygulamayı ve Firebase hesabını aç. EPVYS bulut sürümü otomatik kontrol edilir; yerel kayıt yoksa alınır. Çakışma varsa bilinçli seçim yap, önce JSON yedekle.

## Kabul ve koordinat ayrımı
- Varsayılan olarak Excel aktarımında toplu kabul kutusu işaretlidir. Kayıt kabulü koordinat doğruluğu anlamına gelmez.
- Toplu eşleşme: normalize edilmiş istasyon adı, tam adres ve marka veya işletmeci adı tam eşleşmeli; birden çok aday, başka kayıt tarafından kullanılan OCM kimliği veya iki EPVYS kaydına denk gelen OCM kimliği atlanır. Bu eşleşmeler fiziksel konumu kesin ispatlamaz; kaynak etiketi gösterilir. Yalnızca geçerli koordinatlı, halka açık, son tam raporda kayıp olarak işaretlenmemiş kayıtlar EPVYS rota adayına girer. OCM'nin 5000 sonuç sınırı ve adres farklılıkları nedeniyle eşleşmeyen çok sayıda kayıt olabilir. Koordinat olmayan kayıtlar uydurma konumla işaretlenmez. OCM koordinatları ve atıfları bulutla taşınır; bağımsız OCM önbelleği ve API anahtarları eskisi gibi cihaz bazlıdır.
- Tam kapsam seçeneğini yalnızca aynı sorgunun tüm sayfaları ve EPDK'daki gerçek toplam sayı doğrulandığında kullan. Daha önceki 13.323 sayısı ile yeni 16.800 sayısının kapsamı aynı olmayabilir.

## Firebase mimarisi
Mevcut tek kullanıcı Realtime Database yetkilendirmesi kullanılır: `users/$uid/epvysRegistry/active` ve `users/$uid/epvysRegistry/versions/$revision`. Her sürüm JSON dizisi parçaları ve geçmiş metni içerir. Araç `appData` ve `recovery` yolları değişmez. Yeni sürümün tüm parçaları başarıyla yazılmadan aktif sürüm işaretçisi değişmez. İşaretçi Firebase transaction ile karşılaştırılır. Önceki aktif sürüm de tutulur, bir sonraki başarılı aktarımda daha eski sürüm silinmeye çalışılır; ağ hatasıyla yarım kalan, yayımlanmamış sürümler kalabilir. Tekrar yükleme, onay ve silme buluta ayrı bir sürüm olarak aktarılır. Bulut ve yerel sürüm farklıysa yerel değişiklik otomatik ezilmez; açıkça gönder/al seçimi gerekir. Bulut sürümü yerelde değiştirilirken önceki yerel kopya IndexedDB'de yedeklenir ve dışa aktarılabilir. JSON yedeği bu sürümde doğrudan içe aktarılamaz.

SDK yazma boyutu sınırı 16 MB, tek metin 10 MB: https://firebase.google.com/docs/database/usage/limits . Parçalar yaklaşık 350 KB ham JSON boyutuyla sınırlıdır. Gerçek veri boyutu farklı olabilir; Firebase kullanım ve trafik kotasını kontrol et. İlk aktarım internet bağlantısı gerektirir. Ağ hatası olursa yerel kopya korunur, manuel tekrar dene. Uzun süren aktarım sırasında sayfayı kapatma.

## Test sınırları
14 Node test dosyası geçti. Gönderilen eski 500 istasyonlu XLS, 1.024 soket ile yeniden doğrulandı. 16.800 istasyon/49.676 soket ölçeği sentetik veri ile test edildi; gerçek 35 dosya bu ortamda yok. İki cihazlı Firebase kontrolü taklit veri tabanında başarılı. Gerçek Firebase bağlantısı ve uçtan uca tarayıcı denemesi doğrulanmadı (yerel tarayıcı erişimi engellendi). Önce mevcut cihazdaki kayıt sayısını ve buluta yazmayı, ardından ikinci cihazda alınan kayıtları doğrula. Mevcut kurallar kullanıcı düğümünün tamamına yetki veriyorsa ek kural gerekmez; izin hatasında kuralları herkese açma.
