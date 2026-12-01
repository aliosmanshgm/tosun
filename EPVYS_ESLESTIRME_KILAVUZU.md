# TOSUN v0.22.1d — Adres eşleştirme ve teşhis

## Gerekçe
1 Aralık 2026 tarihli kullanıcı EPVYS JSON dosyasında 16.800 benzersiz istasyon ve 49.676 benzersiz soket, 16.780 dolu adres bulunuyor; kabul zamanı, konum ve geoReview kaydı yok. Dosya dışa aktarım zamanını içermediği için önceki işlemlerin hiç çalışmadığı veya sonradan kaybolduğu kesinleştirilemedi. Mevcut bulut aktarımında meşgulken sessizce dönen düğmeler açık hata mesajı verir.

## Kurulum
1. Araç ve EPVYS JSON yedeklerini alın. Tarayıcı site verilerini temizlemeyin.
2. v0.22.1c üzerine ZIP'teki değişen dosyaları yükleyin. Ctrl+F5 yapın ve alt bilgide v0.22.1d doğrulayın.
3. Bulut işlemi tamamlandıktan sonra EPVYS kayıt sayısını kontrol edin. Rota ekranında **Open Charge Map verisini al / yenile** düğmesini kullanın. Bu cihazdaki OCM kayıt sayısı EPVYS ekranında ayrıca gösterilir. Bağlantı testi liste yüklemez.
4. **Mevcut kayıtları topluca kabul et / konum eşleştir** düğmesini kullanın; onay penceresindeki kayıt sayılarını kontrol edin. Yerel kabul ve bulut aktarımının tamamlanmasını bekleyin. Kayıt kabulü ile konum onayı farklı işlemlerdir.
5. Ankara, DC, 120 kW seçin; ilk 5 kayıt için sorgu yapın. Yeni **Sorgu biçimi** seçeneğinde istasyon adı + temiz adres veya yalnızca temiz adres kullanılabilir. İkinci biçim daha önce isimle aranan istasyonları da değerlendirebilir; önceki adaylar birleştirilir. Her istek mevcut günlük 100 ve 3 saniye sınırına tabidir. Otomatik çoklu istek yoktur.
6. A/B/C/D sayaçlarını ve ayrıntıdaki ret gerekçelerini inceleyin. A yalnızca güçlü ve benzersiz adaydır; B bina/adres, C yaklaşık, D sonuç yok. B/C otomatik rota adayı yapılmaz. Eski adayların eksik alanları yeniden oluşturulamaz; eski sonuçlar olarak gösterilir. Manuel doğrulama yapılabilir.
7. İşlem ve bulut eşitlemesi bittikten sonra EPVYS JSON dışa aktarın. Yeni dosya tarih, sürüm, kabul, sorgu, konum ve OCM sayıları ile bulut durumunu içerir; API anahtarı içermez. Bu sürümde Firebase veri şeması değişmez; eski yerel/yüklü kayıtlar korunur. OCM önbelleği halen cihaz bazlıdır.

## Eşleşme
Adres normalizasyonu tekrar eden Mah/Mh, Cad/Cd, Sk/Sok ifadelerini temizler, il/ilçe ayırıcısını düzenler. OCM puanı: ad 35, adres kelime örtüşmesi 25, işletmeci 20, il 10, ilçe 5, bina 5. Puan olasılık değildir. Güçlü aday için tam normalize eşleşme veya sıkı benzerlik ve adres kanıtı gerekir. Bina çelişkisi, yön uyuşmazlığı, belirsiz alternatif ve yinelenen koordinatlar engellenir. OCM kayıt sayısı, eşleşme sayısından ayrıdır. İstasyon konumu yine operatörden teyit edilmelidir.

## Testler ve sınırlar
16 Node test dosyası; gerçek XLS 500/1024; gerçek JSON 16800/49676 kabul ve JSON bulut paketleme geri okuma; sentetik API/OCM adayları. 5000 sentetik OCM adaylı ölçek testi ile ön indeksleme kontrol edildi. Gerçek OCM ve Pelias yanıtları kullanıcı dosyasında bulunmadığı için gerçek eşleşme oranı veya canlı Firebase ve tarayıcı davranışı doğrulanmadı. Adres temelli B seviyesini otomatik rota seçimine açmadık. Canlı müsaitlik bilinmiyor.
