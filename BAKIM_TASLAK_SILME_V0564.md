# TOSUN v0.56.4 — Bakım ve Sistem Yönetimi taslak silme
29.12.2026

- İşlem geçmişindeki DTC, ECU ve yazılım güncelleme taslaklarının yanında **Sil** düğmesi vardır.
- Açık işlem formunda **Taslağı sil** seçeneği vardır.
- Silme öncesinde tür ve tarih içeren onay penceresi açılır; iptal edilirse kayıt silinmez.
- Yalnız seçilen taslak kaldırılır; tamamlanmış/durdurulmuş kayıtlar ve diğer veri alanları korunur. Son taslak silinirse açık form kapanır; başka taslak varsa seçilebilir.
- Taslakların otomatik kaydedilmesi devam eder. Silme mevcut T10XApp güvenli kayıt/yedekleme ve Firebase eşitleme mekanizmasını kullanır. Bulut durumunu üst çubuktan izleyin.
- DTC rehberi v1.2, ECU rehberi ve önceki işlem kayıtları değişmez. Firebase kuralları değiştirilmez.

Kurulum: GitHub main 4e5621aedbfd2e7ee5576b7d55242fca87f1cd8e (v0.56.3) üzerine ZIP içeriğini klasör yapısıyla yükleyin; diğer dosyaları silmeyin. Önce JSON yedeği alın. Sayfayı internet bağlantısıyla yeniden açıp v0.56.4 altbilgisini kontrol edin.

Test: 260/260 Node regresyon; seçili taslak, iptal/onay, geçmiş ve açık form güncellemesi, tamamlanmış ve durdurulmuş kayıt koruması, kayıt/eşitleme aday verisi, son taslak silme ve değişmeyen diğer alanlar test edildi. Arayüz denetleyicisi sahte DOM ile doğrulandı. Gerçek tarayıcı ve canlı Firebase testi bu ortamda tamamlanmadı.
