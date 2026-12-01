# TOSUN v0.22.1e — Ayarlanabilir günlük sorgu sınırı

v0.22.1d üzerine bu paketteki dosyaları aynı yollarla yükleyin. Önce araç ve EPVYS JSON yedeği alın; tarayıcı site verilerini silmeyin. Ctrl+F5 ile yenileyip alt bilgide v0.22.1e sürümünü doğrulayın.

Akıllı EV Rota Planlayıcı > EPDK EPVYS > Toplu coğrafi kodlama ve koordinat kalitesi:

1. HeiGIT hesap kotasını ve kullanım/saklama koşullarını kontrol edin. Onay kutusunu işaretleyin.
2. TOSUN günlük sorgu sınırı alanını, sağlayıcının izin verdiği kota yeterliyse, örneğin 200 yapın; Günlük sınırı kaydet düğmesine basıp onaylayın.
3. Önceki sayaç 100 ise yeni sınır 200 için 100 kalan görürsünüz (aktif 429 beklemesi yoksa). Sayaç UTC 00:00'da, Türkiye saatiyle 03:00'da yenilenir. Ayar cihaz ve Firebase kullanıcı hesabı bazında yerel saklanır; sağlayıcıya ait hesap kotası bilinmiyor.
4. Ankara / DC / minimum 120 kW filtrelerini seçin. Sorgu biçimi: Yalnızca temiz adres. Bu oturumda sorgu sayısı: 5. Seçili kapsamı sorgula.
5. A/B/C/D sayaçlarını ve durum mesajını kontrol edin; sonuçlar mevcut EPVYS kayıtlarına yazılır.

Varsayılan yerel sınır 100, ayarlanabilir aralık 1–5000 (sağlayıcının gerçek kotası değildir). Oturum başına 100 sınırı ve en az 3 saniye aralık korunmuştur. HTTP 429 durumunda Retry-After veya en az bir saatlik bekleme korunur; limit ayarı bu beklemeyi kaldırmaz. Sayaçlar gerçek sağlayıcı hesap kullanımını veya başka cihazların kullanımını temsil etmez. Başarısız istek denemeleri de yerel sayaçta sayılır. Firebase ve IndexedDB veri yapısı değişmemiştir. Bu paket sadece kota düzeltmesidir; yeni eşleştirme motoru veya canlı sağlayıcı kota sorgusu içermez.
