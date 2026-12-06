# TOSUN v0.26.0c — Bütünleşik araç dosyası ve belge merkezi

## Kurulum

Bu paket v0.26.0b üzerine fark güncellemesidir. Önce mevcut araç verilerinizin JSON yedeğini alın. ZIP'i açın, dosyaları mevcut GitHub deponuzun aynı yollarına kopyalayın ve commit/push yapın. Alt menüde v0.26.0c sürümünü kontrol edin. Firebase yapılandırması, erişim kuralları, API anahtarları, depolama anahtarları ve DEM verileri değişmez; tarayıcı verilerini silmeyin.

## Bütünleşik araç dosyası

Dashboard'daki araç dosyası kartları, mevcut kayıtların belge referansı sayısını ve kayıtlı tarih/km bilgilerini gösterir. Kart ayrıntısındaki **İlgili belgeleri aç** düğmesi belge merkezine kategori filtresiyle geçer. **Aracım → Dijital araç dosyam** altında kaynak kayıtları kategorilere göre listeleyin; kaynak modül/kayıt, belge açma, kayıtla filtrelenen belge yönetimi ve yeni belge ilişkilendirme işlemlerine ulaşın. Ruhsat ve ekspertiz kayıtlarının mevcut yönetim ekranları korunur. Diğer kayıtların düzenlenmesi kaynak modüllerde yapılır; kimi kayıt türlerinde doğrudan düzenleme yerine ilgili kaynak ekranı açılır.

## Belge merkezi

- Kategori, ilişki/durum, belge yılı ve metin araması birlikte uygulanır. Belge tarihi ile kaynak kayıt tarihi ayrı alanlardır; kaynak kaydın kilometresi varsa gösterilir. Belge tarihi bilinmiyorsa boş kalır.
- Önceki modüllerde bulunan belge URL'leri (bakım, muayene, sigorta/kasko, garanti, ek teminat, servis ziyareti ve işlem) salt okunur kaynak bağlantıları olarak gösterilir. Mevcut arşiv referansı aynı kayıt ve aynı URL'ye aitse ayrıca listelenmez. Eski arşiv kayıtları kendiliğinden silinmez veya dönüştürülmez. Arşive alma isteğe bağlıdır; arşivdeki referansı silmek kaynak modülündeki bağlantıyı veya Drive dosyasını silmez.
- **Kopuk ilişki**: kaynak kayıt silinmiş veya bulunamamıştır; belge referansı korunur, uygun kayıt seçilerek düzenlenebilir. **Geçersiz URL**: HTTPS olmayan, biçimi veya kimlik bilgisi içeriği uygunsuz bağlantı açılmaz. HTTPS doğrulaması, dosyanın gerçekten erişilebilir olduğunu garanti etmez.
- Yeni bir kayda bağlamak için kaynak kaydın **Belge ilişkilendir** düğmesini kullanın; mevcut arşivden dosyayı seçin veya yeni bağlantı girin. Aynı kayıt ve URL için yeni mükerrer referans engellenir. Aynı dosya farklı kayıtlara ayrı referanslarla bağlanabilir. Fiziksel dosya tekrar yüklenmez.
- CSV dışa aktarımı tüm belge dizinini, ilişki ve kaynak bilgilerini ve özel URL'leri içerir. Dosyayı yalnızca güvenilir yerde saklayın. Arşivdeki dosyalar Firebase'e kopyalanmaz; mevcut Drive izinleri geçerlidir. Otomatik OCR, belge okuma veya dosya erişim testi yapılmaz.

## MTV ve yol yardım

MTV kaydına yıl, taksit/dönem, resmi belgenizden öğrendiğiniz son ödeme tarihi, varsa teyitli ödeme tarihi ve km, not ve mevcut vergi gideri bağlantısı girilir. Tarihleri uygulama mevzuattan üretmez. Gider bağlantısı ödeme teyidi değildir; ödeme tarihi ayrıca girilir. Yeni gider veya tutar üretilmez, böylece çift sayım olmaz. Ödenmeyen kayıtların bilinen son ödeme tarihleri görev merkezine yansır. Kayıtla ilişkili dekontlar belge merkezinden açılır.

Yol yardım kaydında sağlayıcı, telefon, başlangıç/bitiş tarihi, varsa başlangıç km ve mutlak azami araç km, hizmet kapsamı, not ve yenileme takibi bulunur. Tarih veya km sınırına yaklaşılması mevcut görev merkezi mantığıyla değerlendirilir. Tarih/km bilgileri eksikse durum kesin geçerli olarak sunulmaz. Eski sözleşmelerin takibini kapatarak geçmişi saklayabilirsiniz. Belgesi bağlı olan yeni kayıt silinmeden önce belge ilişkisi değiştirilmelidir. Sigorta veya kasko içeriğinden otomatik yol yardım sözleşmesi türetilmez.

## Veri koruması

Ek kayıtlar isteğe bağlı `vehicleFileExtras` alanında, belge ilişkileri mevcut `phase5.documents` dizisinde saklanır. Kayıtlar mevcut JSON ve Firebase eşitleme düzenine dahildir. Eski veriler yeniden girilmez, rota/enerji/EPDK/DEM hesaplama modülleri değiştirilmemiştir. Özel belge URL ve adları Dashboard'un genel özetinde gösterilmez. Belge araması için yeni bir harici sorgu yoktur. Drive'a erişim yalnız mevcut kullanıcı işlemiyle gerçekleşir. Gerçek Firebase hesabı ve Drive erişim izinlerinin kabul testi kullanıcıya aittir.

## Kabul kontrol listesi

1. v0.26.0c sürümünü, eski araç kimliği ve ekspertiz kayıtlarının korunduğunu doğrulayın.
2. Araç dosyasından bir bakım veya muayene kaydına gidin; tarih/km ve eski belge bağlantısını kontrol edin.
3. Belge merkezinde kategori, yıl ve durum filtrelerini deneyin. Bir mevcut dosyayı farklı kayda bağlayın; aynı kaynak+URL tekrarını deneyin. Kaynak kaydın değiştirilmediğini kontrol edin.
4. MTV'ye kendi belgelerinizden bir dönem ve ödeme tarihi girin, varsa vergi giderini bağlayın. Toplam maliyetin ikinci kez artmadığını kontrol edin. Ödenmeyen tarihli bir kayıt görev merkezinde görünmelidir.
5. Yol yardım kaydı oluşturup bilinen tarih/km sınırlarını girin; yenileme takibi, belge bağlantısı ve Dashboard özetini kontrol edin.
6. iPhone'da belge erişimi, menü, yakın istasyon, navigasyon ve mevcut veri senkronizasyonunu doğrulayın.

## Otomatik testler

- 63/63 JavaScript test dosyası başarılı.
- Bu güncellemenin ardından ilgili üç Chromium test paketi başarılı: `test-vehicle-file-browser.py`, `test-vehicle-identity-nearby-browser.py`, `test-dashboard-v26-browser.py`.
- Yeni kabul testi: kayıt ve belge ilişkilendirme, kaynak bağlantıları, mükerrer önleme, filtreler, kopuk/geçersiz bağlantılar, MTV ve yol yardım görevleri, gider çift sayımı olmaması, JSON gidiş-dönüşü, yetki kapısı, mobil yerleşim, ağ isteği oluşturmadan işlem. Sentetik veriler ve simüle kimlik/depolama ile çalıştırıldı. Diğer tarayıcı test paketleri bu sürümde yeniden çalıştırılmadı; canlı Firebase/Drive, gerçek iPhone/Safari kabulü henüz yapılmadı.
