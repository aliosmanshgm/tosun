# TOSUN v0.18.1 — Veri Güvenliği & Tutarlılık

Bu sürüm **TOSUN v0.18.0** üzerinden geliştirilmiştir. Önceki modüllerin ve Firebase `users/{uid}/appData` şemasının yapısı korunur; `schemaVersion:22` ve yerel depolama anahtarı `t10xBatteryTracker_v22` değişmez.

## 1. İlk güncellemede

1. v0.18.0 uygulamasında **Veri → JSON Yedekle** ile bir dosya kaydedin.
2. GitHub deponuzun köküne ZIP içeriğini topluca koyun. Yeni `data-safety.js` ve güncel `firebase-sync.js` dosyaları şarttır.
3. Uygulamayı açın. Aynı bulut ve yerel kayıtlar varsa normal çalışır.
4. **Veri çakışması** görülürse bu bir hata olmak zorunda değildir: iki kopya farklıdır. Uygulama otomatik karar vermez. Önce **Yerel JSON yedeğini indir** düğmesini kullanın. Gerekirse Firebase kurtarma yedeğini de indirin, sonra hangi kopyayla devam edeceğinizi seçin.

## 2. Firebase güvenli eşitleme

- Önceki sürüm: her değişiklikte `set(appData, ...)` ile bütün veri koşulsuz yazılıyordu.
- Yeni sürüm: `runTransaction` ile sunucudaki veri, bu cihazın son kabul ettiği veriyle karşılaştırılır. Sunucu değişmişse **işlem iptal edilir**, cihazdaki değişiklikler korunur.
- İki cihaz farklı kayıtlar oluşturmuşsa **otomatik birleştirme yapılmaz**. Çakışma çözümü kullanıcı kararı gerektirir.
- Sürüm işaretleri `meta.syncRevision` ve `meta.syncedAt` altında tutulabilir. İşleme ait diğer tüm veriler korunur.
- Firebase UID kuralı aynı kalır. Yeni güvenlik kopyaları `users/{uid}/recovery/...` altında saklanır; `appData` üzerine yazılması bu kopyaları silmez.

### Çakışma çözümleri

1. **Yerel JSON yedeğini indir:** Cihazdaki veriyi dosyaya kaydetmeye çalışır. İndirme tamamlandığını tarayıcıdaki dosyadan kontrol edin.
2. **Bulut sürümünü kullan:** Önce mevcut yerel veri için kurtarma kopyası oluşturulur ve JSON indirmesi başlatılır. Onaydan sonra bulut verisi görüntülenir.
3. **Bu cihazın verisini buluta yaz:** `YEREL` ifadesiyle açık onay gerekir. Öncelikle mevcut bulut verisi `recovery` altında saklanır. Sunucu bu sırada değişirse işlem yine iptal edilir.

### Kurtarma yedekleri

- **Bulut:** Her gün ilk yazma öncesinde önceki bulut kopyası saklanmaya çalışılır. Manuel üzerine yazma ve kurtarma öncesinde ayrıca yedek alınır.
- **Yerel:** Kullanıcının önceki birkaç veri sürümü tarayıcıda döngüsel biçimde saklanır. Alan yetersizliğinde eski kurtarma kopyaları silinebilir, ana uygulama verisine öncelik verilir.
- Tarayıcı verileri temizlenirse yerel yedekler kaybolabilir. Bulut yedekleri de Firebase kotasına tabidir. **İndirilen JSON dosyasını ayrıca saklamak** hâlâ gereklidir.
- Kurtarma yedekleri Firebase konsolunda Realtime Database altında `users/{uid}/recovery` yolunda görüntülenebilir.

## 3. Veri Kalitesi ekranı

**Ayarlar → Veri Güvenliği & Tutarlılık → Kayıtları Kontrol Et**.

- Mükerrer kayıt kimliği
- Eksik/ters çevrilmiş SOC ve şarj enerji bilgisi
- Güncel kilometrenin sahiplik başlangıcından küçük olması
- Aynı an için çelişkili SOC gözlemleri
- Servis ziyareti, arıza, bileşen veya işlem ilişkisinin kopması
- Tarih sırası ters çevrilmiş servis/poliçe ve olumsuz bazı kilometreler

Kontroller hiçbir veriyi düzeltmez veya silmez. Bulgu bulunmaması eksiksiz veri doğruluğu garantisi değildir. Tarihi eksik şarj kayıtları geçmişten gelebilir ve yalnızca inceleme notu olarak değerlendirilmelidir.

## 4. Dashboard araç görseli

Üst Dashboard panelindeki gri T10X fotoğrafı kaldırıldı. Uygulama üst çubuk simgesi, iPhone/PWA simgeleri **korundu**.

## 5. Testler / sınırlar

Yerel testler: `node tests/data-safety.test.js`, `node tests/firebase-sync.test.js`, `node tests/service-board.test.js`, `node tests/tire-model.test.js`.

Firebase senkron testinde **iki sahte cihaz ve bellek içi veritabanı** kullanıldı; gerçek Firebase hesabına bağlanılmadı. Önceki verilerinizle canlı Firebase, Safari ve Drive üzerinde uçtan uca test **henüz yapılmadı**. Canlı kullanımda ilk değişiklikten önce JSON yedeğinizi indirin.
