# TOSUN v0.56.1 | Bakım ve Sistem Yönetimi v1.0
28.12.2026

## Kaynak ve kurulum
- Depo: https://github.com/aliosmanshgm/tosun
- Başlangıç: main, commit `09124dc6ea7dffda3c5661a741b00e7abde88070` (28.12.2026 20:00 TSİ), v0.56.0.
- Kütüphanedeki v0.55.3 tam paket ve v0.55.4–v0.55.7 güncellemeleri ile GitHub'dan alınan farklar birleştirilerek 495 başlangıç dosyasının tümü Git blob SHA-1 ile doğrulanmıştır.
- **Güncelleme ZIP'i** önerilir: GitHub main köküne dosyaları aynı dizin yapısıyla yükleyin; mevcut diğer dosyaları silmeyin. GitHub'da daha yeni değişiklik varsa önce farkı kontrol edin.
- **Tam ZIP**, doğrulanmış başlangıç kopyasının üzerine modül işlenmiş kaynak ağacıdır; yeni bir kurulum veya yedek olarak kullanılır. Otomatik oluşturulan kampanya raporunu daha yeni raporun üzerine yazmayın.
- Güncellemeyi yüklemeden önce TOSUN → Veri → JSON Yedekle. GitHub Pages dağıtımından sonra tekrar açın, alt bilgi v0.56.1'i doğrulayın. Service Worker yeni statik önbelleği kurar. Uygulama eski görünüyorsa internet açıkken sayfayı kapatıp yeniden açın.
- Firebase bağlantı bilgisi, kural, şarj/rota/paket/campaign iş mantığı değiştirilmedi. GitHub'da doğrudan değişiklik yapılmadı.

## Kullanım
1. Aracım / Bakım ve servis → Periyodik Bakım → **DTC / ECU ve yazılım** kısayolu. Hızlı erişimden DTC veya ECU da aranabilir.
2. DTC, ECU veya yazılım güncelleme kaydı açın. Sürüm, km, işlem nedeni, ön uyarılar ve kodları yazın.
3. İşaretler ve alanlardaki tamamlanan değişiklikler (odaktan çıkınca) otomatik taslak olarak saklanır; Taslağı kaydet de kullanılabilir. Birden fazla yarım işlem geçmişten devam ettirilebilir.
4. Kritik güvenlik koşulu varsa sıfırlama adımları kilitlenir. DTC'de yetkili servis teyidi olmadan uygulama adımları açılmaz. Uygun değilse “İşlem yapılmadı / durduruldu” sonucunu seçip kaydı sonlandırın.
5. İşlem sonucunu kaydedin. Tamamlanan ve durdurulan kayıtlar salt okunur olarak gösterilir. “Uyarı gözlenmedi” onarım anlamına gelmez.
6. Son kayıtlı sürüm, son tamamlanmış DTC/ECU işlemi ve taslak sayısı görüntülenir. Geçmiş ayrıca JSON indirilebilir.
7. Uygulama araca bağlanmaz. Tanı ve onarım işlemleri servise aittir.

## Kaynak ayrımı
- Resmî: Togg T10X Kullanıcı El Kitabı §6.9.5, s.127, https://trumore-cdn.togg.cloud/T10X_Kullanici_El_Kitabi_TR_TR.pdf#page=127 — bekleme veya aksesuar modu, sistem bilgileri, yazılım sıfırlama ve yeniden uyandırma. Güncel dijital el kitapları: https://www.togg.com.tr/digital-user-manual.
- Kullanıcı deneyimi: ayrı DTC işlevinin bulunduğu iddiası 2.2.0 sürümünün resmî belgesinden doğrulanamadı. Ayrı menüye ilişkin önceki sohbet bilgisi kesin talimat değildir; doğrulanmamış bekleme süresi, gizli menü/OBD komutu veya fabrika ayarına dönme önerisi uygulanmamıştır.
- DTC kod silme ve ECU yeniden başlatma farklıdır. Her güncellemenin ardından sıfırlama zorunlu değildir.

## Veri ve çevrimdışı
- Opsiyonel `systemCare.records` alanı mevcut kullanıcıya özel `users/{uid}/appData` yapısındadır; şema 25 korunmuştur. Eski kayıtlar dönüştürülmeden korunur. Taslak ve sonlandırılmış kayıtlar cihazda ve mevcut Firebase güvenli işlem akışında aynı kimlikle tutulur. Veri çakışmaları mevcut mekanizmayla çözülür, üzerine sessizce yazılmaz.
- Canlı Firebase yetki kuralları ve sunucudaki gerçek veriler üzerinde test/yazma yapılmamıştır. Üst çubuktaki bulut durumunu izleyin. Aktif oturumda internet kesilirse kayıtlar mevcut yerel kayıt mekanizmasıyla kalır; yeni cihazda oturum açmak için internet gerekir.
- Çevrimdışı rehber, herhangi bir kişisel veri göstermeyen ayrı statik sayfadır ve PWA'nın ilk başarılı çevrimiçi kurulumundan sonra erişilebilir. Giriş kilidi atlanmaz; bu sayfadaki kontrol işaretleri geçicidir. Firebase olmadan kişisel işlem geçmişi açılmaz.
- Yedek geri yüklemede kayıt sayısı/değişimi veri güvenliği ön izlemesinde gösterilir. Tam yedekten geri yükleme normal güvenli akışa bağlıdır.

## Kabul ve regresyon
| Kontrol | Sonuç |
|---|---|
| GitHub başlangıç ağacı blob doğrulaması | 495/495 |
| Node testleri (model, veri güvenliği, mevcut işlevler, SW dahil) | 260/260 başarılı |
| Enerji paketi/rota test betiği | Başarılı |
| Kampanya/Instagram tarama Python testleri | 15/15 başarılı |
| Yeni JS dosyaları ve değişen JS sözdizimi | Başarılı |
| Statik kaynak, modül yükleme sırası, çevrimdışı önbellek kaydı | Başarılı |
| Mobil gerçek tarayıcı testi | Hazır; çalışma ortamında Chromium yürütülebilir dosyası eksik olduğundan çalıştırılamadı |
| Canlı Firebase testi | Yapılmadı; izole model/işlem ve mevcut senkronizasyon olay bağlantısı kontrol edildi |

Yeni testler: `node tests/system-care.test.js`, `python tools/test-system-care-browser.py` (Playwright ve çalışan Chromium gerekir). Çevrimiçi gerçek cihaz testi: taslak oluştur → adımları işaretle → yenile → aynı kontrolü bul → ikinci cihazda senkron durumunu doğrula. Önceden kurulmuş PWA'da uçak modunda giriş ekranı rehberini aç. Canlı araç üzerinde yalnız rehberi kontrol edin; test amacıyla araç sıfırlaması yapmayın.
