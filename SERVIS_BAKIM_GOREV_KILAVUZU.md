# TOSUN v0.26.4 — Servis ve bakım görev eşitlemesi

## Sorun ve çözüm
- Eski `service.interactions[].appointmentDate` kayıtları önceki sürümde arıza/randevu durumundan bağımsız olarak tarihli görev üretiyordu. Kritik görev teyit edilse bile kaynak kritik sayıldığından dashboard'da kalıyordu.
- `service-model.js` içindeki `reminderSources()` ortak salt okunur kaynak oluşturur. `phase5-model.js`, Görev Merkezi ve dashboard bunu kullanır. Geçmiş kayıtlar, tarih ve notlar silinmez; veri göçü yoktur.
- Planlı/serviste ziyaretler, ilgili arıza sayısından bağımsız olarak tek ziyaret görevi oluşturur. Tamamlanan/iptal edilen ziyaretler görev üretmez. Aynı arızaya bağlı aynı tarihli ziyaret varsa eski görüşme randevusu ayrıca görev oluşturmaz. Çözülmüş dosyanın eski görüşme randevuları görev üretmez. Bağlantısı olmayan açık dosyanın eski tarihli randevusu, durumu kesinleşmediği için görünür kalır.
- Açık parça siparişi veya takip kaydı kendi durumuna bağlıdır; arızayı çözülmüş işaretlemek bağımsız kaydı otomatik kapatmaz. Tarihsiz işler Görev Merkezi'nde kalır. Tamamlanan/iptal edilen takip veya temin edilmiş/takılmış/iptal edilmiş parça uyarısı kalkar.
- Periyodik bakım ayrı kaynaktır: servis ziyaretinin kapatılması bakım kilometre/tarih sınırını kapatmaz; ilgili periyodik bakım kaydının tamamlanması sonraki kilometre/tarih sınırını oluşturur. Muayene ve diğer kritik uyarılar korunur.
- Dashboard'daki servis görevleri ilgili randevu kartına veya dosya ayrıntısına yönlenir.

## Kabul testi
1. Yedek alıp v0.26.4 kaynak paketini yükleyin; mevcut Firebase yapılandırmasını koruyun, tarayıcı verisini silmeyin.
2. Yeni sürüm etiketi ve PWA statik önbellek sürümünü kontrol edin; gerekiyorsa sayfayı yenileyin.
3. 13.11.2026 tarihinde tamamlanan arıza/randevu örneğinde dashboard ve Görev Merkezi'nde eski uyarının kalktığını; 18.12.2026 muayene hatırlatmasının kaldığını kontrol edin.
4. Geçmiş randevu ve arıza kayıtlarının sayılarının değişmediğini kontrol edin.
5. Planlı yeni ziyaret kaydedin; dashboard/görev merkezinde göründüğünü ve ilgili kartı açtığını kontrol edin. Tamamlandı/iptal yapınca uyarı kalkmalı. Açık arıza ise açık dosya görevi kalmalı.
6. Açık parça/takip kayıtlarını ayrı ayrı tamamlayın; ilgili görevlerin kalktığını kontrol edin. Gerçek bakım kaydını yalnızca işlem yapıldıysa işleyin.

Testler: `node --test --test-concurrency=4 tests/*.test.js` (88 test, 88 başarılı); `tests/service-reminder-sync.test.js` sentetik kullanıcı senaryosunu kapsar. Canlı Firebase verisi kullanılmadı. Önceden dışa aktarılan takvim dosyalarındaki etkinlikler otomatik silinmez. Geçmiş zaman çizelgesi kayıtları saklanır.

Tarayıcı uçtan uca testi, ortamın yerel HTTP erişimini engellemesi nedeniyle yürütülemedi. Ekran yönlendirmeleri canlı kullanıcı kabulünde doğrulanmalıdır.
