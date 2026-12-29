# TOSUN v0.56.6 — Bakım ve Sistem Yönetimi kayıt düzenleme
29.12.2026

## Kullanım
- İşlem geçmişinde tamamlanmış ve durdurulmuş DTC, ECU ve yazılım güncelleme kayıtlarının yanında **Düzenle** düğmesi bulunur. Detay ekranında da aynı seçenek vardır.
- Yazılım sürümü, kilometre, işlem sebebi, ilk uyarılar/kodlar, kontrol kutuları, kritik uyarı alanı, sonuç ve notlar düzenlenebilir.
- **Değişiklikleri kaydet** seçilmeden hiçbir tarihçe değişikliği yazılmaz; **İptal** mevcut kaydı korur. Başka bir işleme geçerken kaydedilmemiş düzenlemeden vazgeçmek için onay istenir.
- Kimlik, ilk oluşturulma ve sonlandırılma tarihleri ile özgün rehber sürümü korunur. Son değiştirilme zamanı güncellenir. Sonuç durduruldu olarak değiştirilirse durum da durduruldu olur; tamamlandı sonucu için tüm adımlar ve güvenlik kontrolleri geçerli olmalıdır. Bu yalnız tarihçe düzeltmesidir, araca komut göndermez.
- Aynı kayıt düzenlenirken başka kaynaktan değiştirilir/silinirse eski kopyanın üzerine yazılmaz; yeniden açıp düzenleyin. Özet göstergeleri güncellenir.
- Taslakların otomatik kaydı, tüm durumlarda onaylı silme, mevcut Firebase güvenli kayıt/eşitleme ve JSON yedekleme mekanizmaları devam eder. Firebase kuralları değişmedi.

## Kurulum
GitHub main 4e5621aedbfd2e7ee5576b7d55242fca87f1cd8e (v0.56.3) üzerinde hazırlanmıştır. Kümülatif güncelleme ZIP'i v0.56.3, v0.56.4 ve v0.56.5 üzerine yüklenebilir. JSON yedeği alıp dosyaları klasör yapısını koruyarak depo köküne yükleyin. Diğer dosyaları silmeyin. Çevrimiçi yeniden açılışta v0.56.6'yı kontrol edin.

## Kontroller
Model ve sahte DOM testleri: tamamlanmış/durdurulmuş düzenleme, sonuç/durum doğrulama, tarih/kimlik/rehber korunması, iptal, manuel kayıt, bulut eşitleme aday verisi, eşzamanlı değişiklik engeli. Gerçek tarayıcı ve canlı Firebase testi bu ortamda tamamlanmadı.
