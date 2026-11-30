# TOSUN v0.22.0c – Çok Kaynaklı Şarj İstasyonu Yönetimi

## Kurulum
1. Araç JSON yedeğini alın. v0.22.0b üzerine ZIP içindeki dosyaları aynı yollarla GitHub deponuza aktarın. Firebase yapılandırmasını değiştirmeyin.
2. GitHub Pages yayını sonrası Ctrl+F5 yapın, alt bilgide v0.22.0c kontrol edin.
3. https://openchargemap.org/profile adresinde hesabınıza giriş yapıp My Profile > My Apps > Register An Application üzerinden anahtar alın.
4. Ayarlar > Open Charge Map bölümünde anahtarı kaydedin. İsterseniz cihazda hatırlama kutusunu işaretleyin. Bağlantı testi bir kayıt sorgular; en az 15 saniye sonra rota ekranına geçin.
5. Batarya & Şarj > Akıllı EV Rota Planlayıcı ekranında Open Charge Map verisini al / yenile düğmesini kullanın. Başlangıç ve varış seçip rotayı hesaplayın, haritayı açın. İstasyonlar rota çevresinde kuş uçuşu koridor filtresiyle gösterilir.

## Veri kapsamı ve lisans
- OCM API: https://api.openchargemap.io/v3/poi/; `countrycode=TR`, `opendata=true`, `maxresults=5000`, `compact=false`, `verbose=false`. Anahtar yalnızca X-API-Key başlığı ile gönderilir. İlk bağlantı testi 1 kayıt ister. Türkiye'nin tamamının kapsandığı veya istasyonların aktif olduğu garanti edilmez. Kayıt sınırına ulaşıldığında uyarı gösterilir. Açık lisans filtresi nedeniyle bazı istasyonlar dışarıda kalabilir.
- OCM kayıtlarında sağlayıcı ve lisans metni (sağlanmışsa), kaynak kayıt bağlantısı ve kayıt doğrulama tarihi gösterilir. Koşullar: https://openchargemap.org/about/terms; API dokümanı: https://www.openchargemap.org/develop/api. Güç, mevcut soketlerin azami nominal gücüdür; aracın alabileceği güç değildir. Müsaitlik her zaman bilinmiyor olarak gösterilir.
- EPDK: Kullanıcının 30 Kasım 2026 testinde JSON gövdeli GET isteği HTTP 200 fakat 0 kayıt döndürdü; sonraki üç istek HTTP 429/ERR-227. Kota süresi ve gerçek dolu yanıt şeması doğrulanmadı. Bu nedenle EPDK canlı tarayıcı testi ve otomatik sorgulama devre dışı. İçe aktarma, `columnNames` + `result` içeren nesne veya satır dizisi biçimleri ve eski JSON/XML biçimleri için çalışır; gerçek dolu EPDK örneğiyle doğrulanması gerekir. Sıfır kayıt veya hata yanıtı mevcut veriyi silmez. EPDK soket alt şeması doğrulanmadığından bilinmeyen alanlar doldurulmaz.

## Önbellek ve güvenlik
- EPDK biçimli dosya, OCM ve diğer dosyalar ayrı cihaz yerel depolarında tutulur. 24 saatten yeni OCM verisi yeniden sorgulanmaz. Daha eski veri yenileme başarısızsa korunur ve eski uyarısı gösterilir. 24 saat alınma zamanıdır, kaynağın kayıt güncelliğini garanti etmez. Yerel depo dolarsa yeni veri oturumda tutulur; kalıcı yazılamadığı açıkça bildirilir.
- Mükerrer adaylar farklı kaynaklarda eşleşen normalleştirilmiş ad ve işletmeci ile 75 m mesafe kuralına göre gruplanır; bu kesin eşleştirme değildir. Öncelik EPDK biçimli dosya, OCM, diğer dosya şeklindedir. Eşleşen kayıtların güç değerleri birleştirilmez. Kaynak etiketleri korunur. Diğer olası mükerrerler kalabilir.
- 429 durumunda OCM aynı açık sayfada en az 1 saat (varsa daha uzun Retry-After) bekler. 15 saniye asgari çağrı aralığı ve 24 saatlik önbellek, tekrarları sınırlar. EPDK 429 sonrasında otomatik yeniden sorgu yoktur. GitHub Actions yayınlama ve zamanlanmış güncelleme henüz yoktur; EPDK kota ve yeniden yayımlama koşulları açıklığa kavuşunca ele alınacaktır.
- ORS ve OCM anahtarları ayrı, isteğe bağlı, şifrelenmemiş LocalStorage alanları kullanır. GitHub kodu, Firebase ve araç JSON yedeğine girmez. Önbellek yalnızca genel istasyon verisini saklar; araç kayıtları, kişisel rota ve konum kaydedilmez. Ortak cihazda anahtar hatırlama kullanmayın. İstasyon önbelleğini sil düğmesi yalnızca bu istasyon kayıtlarını temizler.

## Test
`node tests/station-data.test.js` ve mevcut `tests/*.test.js` dosyaları. OCM yanıtları örnek verilerle test edilmiştir; gerçek anahtarla canlı CORS ve kapsam testi kullanıcı tarafından yapılmalıdır.
