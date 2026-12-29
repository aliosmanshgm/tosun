# TOSUN v0.56.2 — Bakım ve Sistem Yönetimi v1.1
29.12.2026

## Değişiklik
DTC rehberi 7 genel adımdan 17 ayrıntılı adıma genişletildi. Ana Sayfa, Menü, Araç/Genel, Sistem Bilgileri, Daha Fazla/Yazılım Sürümleri, DTC Sıfırla, onay ekranı ve tamamlanma kontrolü ayrı kutulardır. İsteğe bağlı ECU yeniden başlatma ve uyandırma yalnız servis yönlendirmesi varsa uygulanır; aksi durumda ilgili adımlar atlandığı belirtilerek işaretlenir. Son kontrol dâhildir.

Kaynaklar üretici talimatı değildir. Belirli bir 2.2.0 T10X aracında menü ve düğme adları/işlevi birebir doğrulanmamıştır. Uygulanmadan önce yetkili servis teyidi şartı, kritik uyarı engeli ve önceden arıza kodlarını kaydetme kontrolü korunmuştur. Menü/düğme farklıysa veya yoksa işlemi durdurun; arıza onarımı değildir. Tekrarlı DTC silme, belirli bekleme süresi, gizli teşhis menüsü, OBD veya fabrika ayarı uygulaması önerilmez.

## Kaynaklar (29.12.2026)
- Togg Rehber, DTC sıfırlama: https://toggrehber.com/rehber/dtc-sifirlama-ariza-kodu-temizleme
- Şarj Hattı, T10X yeniden başlatma: https://www.sarjhatti.com/konular/togg-resetleme-t10x-yeniden-baslatma-nasil-yapilir.261/
- Araç Trafik, T10X DTC sıfırlama: https://www.aractrafik.com.tr/togg-t10x-dtc-sifirlama/
- Resmî Togg T10X el kitabı §6.9.5, s.127 (ECU yazılım sıfırlama): https://trumore-cdn.togg.cloud/T10X_Kullanici_El_Kitabi_TR_TR.pdf#page=127

İlk üç kaynakta arama indeksinde yayımlanan açıklamalar karşılaştırılmıştır; sayfaların tam metnine doğrudan erişim mümkün olmamıştır. Bunlar bağımsız üretici doğrulaması değildir. ECU için resmî metin ayrıca kontrol edilmiştir.

## Kullanım ve uyumluluk
- Aracım → Bakım ve Servis → Periyodik Bakım → Bakım ve Sistem Yönetimi → DTC sıfırlama – adım adım.
- Yalnız okumak için DTC adımlarını görüntüle bağlantısına dokunun. Giriş ekranından açılan çevrimdışı rehber de yeni adımları içerir. İnternetle ilk başarılı PWA kurulumu gerekir; kaynak bağlantılarına erişim için internet gerekir.
- DTC adımları sırasıyla etkinleşir; daha önceki bir zorunlu kutuyu kaldırırsanız sonraki işaretler kaldırılır. Tüm adımlar görünürdür; servis teyidi ve güvenlik kontrolleri işlem işaretlemeyi sınırlar.
- Mevcut v1.0 tamamlanmış, durdurulmuş veya taslak kayıtların eski yedi adımı aynen korunur. Ayrıntılı rehber için yeni taslak oluşturun; geçmiş kayıtlar yeniden yorumlanmaz.
- Mevcut Firebase veri yapısı, senkronizasyon ve uygulamanın diğer işlevleri değişmedi. Araçla iletişim veya komut yok.

## Dağıtım
Başlangıç GitHub main commit: 912f174e0ffa91117c49dbcc174b6621895133d7 (29.12.2026, 10:35 TSİ). Önceki v0.56.1 tam paketin tüm 502 dosyası GitHub ağacıyla SHA-1 eşleşmiştir.
JSON yedeği alın. Güncelleme ZIP dosyasındaki dosyaları mevcut depo köküne klasör yapısını koruyarak yükleyin. Önbellek v0.56.2 olarak yükseltilmiştir. Güncelleme sonrası çevrimiçi yeniden açılışta altbilgi sürümünü ve modül v1.1 etiketini kontrol edin. Doğrudan GitHub yüklemesi yapılmamıştır.

## Test
- Model testi: 17 adım, eksik ön koşul, kritik uyarı, servis teyidi, eski v1.0 kayıtları, saklama/JSON/Firebase işlem mantığı başarılı.
- Node regresyon: 260/260 başarılı.
- Gerçek mobil tarayıcı testi hazır, ancak Chromium yürütülebilir dosyası eksik olduğundan bu ortamda çalıştırılamadı. Canlı Firebase/araç testi yapılmadı.
