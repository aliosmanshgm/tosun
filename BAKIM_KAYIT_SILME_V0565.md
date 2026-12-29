# TOSUN v0.56.5 — Tüm bakım ve sistem yönetimi kayıtlarını silme
29.12.2026

- DTC, ECU ve yazılım güncelleme kayıtlarının tamamında (taslak, tamamlanmış, durdurulmuş) **Sil** düğmesi bulunur.
- Açık kaydın detayında **Taslağı sil** veya **Kaydı sil** düğmesi yer alır.
- Onay penceresi kaydın türünü, tarihini, durumunu ve yazılım sürümünü gösterir. İptal edilirse veri değişmez.
- Sadece seçilen benzersiz kayıt silinir. Diğer işlemler, araç verileri ve mevcut Firebase güvenli kayıt/senkronizasyon akışı değişmez. Tarihçe, taslak sayısı, son kayıtlı yazılım sürümü ve son DTC/ECU bilgileri kalan kayıtlara göre yeniden hesaplanır.
- Son kayıt silindiğinde boş geçmiş gösterilir. Otomatik kayıt ve JSON yedekleme devam eder. Eski yedeklerde silinmiş kayıt bulunabilir.
- DTC rehberi v1.2, ECU rehberi ve güvenlik uyarıları değişmemiştir.

Kurulum: GitHub main 4e5621aedbfd2e7ee5576b7d55242fca87f1cd8e (v0.56.3) esas alınmıştır. Paket v0.56.3 veya v0.56.4 üzerine kümülatif olarak uygulanabilir. Önce JSON yedeği alıp ZIP içindeki dosyaları klasör yapısını koruyarak depo köküne yükleyin. Diğer dosyaları silmeyin. Sayfayı internet bağlantısıyla yeniden açıp v0.56.5 altbilgisini kontrol edin.

Test: Üç durumun ayrı ayrı silinmesi, onay/iptal, eski kayıtların korunması, son kaydın silinmesi, özet bilgileri ve kayıt formunun güncellenmesi model ve sahte DOM üzerinden kontrol edilmiştir. Gerçek mobil tarayıcı ve canlı Firebase testi mümkün olmamıştır.
