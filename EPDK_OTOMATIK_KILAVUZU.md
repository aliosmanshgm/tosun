# TOSUN v0.22.1h — EPDK otomatik ve manuel veri güncellemesi

## 1. Güncelleme ve ilk koşul

- Araç kayıtlarının ve EPVYS veritabanının JSON yedeğini alın. v0.22.1g'nin dosyalarının tamamı yüklü olmalı. Bu paket yalnızca değişen/yeni dosyalardır.
- ZIP içindeki dosyaları, alt klasörleri koruyarak mevcut GitHub deponuzun varsayılan dalına ekleyin. `.github/workflows/epdk-auto.yml` gizli klasör yolunu unutmayın. GitHub web üzerinden gerekirse Add file → Create new file ile tam yolu yazın ve dosya içeriğini yapıştırın. Dosyayı kök dizine `epdk-auto.yml` olarak koymayın.
- Ctrl+F5 ile v0.22.1h sürümünü doğrulayın. Akıllı EV Rota Planlayıcı → EPDK resmî istasyon veritabanında otomatik durum alanı ve açılır manuel güncelleme notu var.
- İlk olarak v0.22.1g/h üzerinden filtrelenmemiş `{}` EPDK JSON yanıtını **aynı yanıta ait headers.txt ile birlikte**, tam kapsam seçili olarak aktarın. Firebase eşitlemesini doğrulayın. Önceden bunu yaptıysanız yeniden aktarım gerekmiyor. Otomasyon tarihli ve tam kapsamlı başlangıç verisi olmadan çalışmaz; boş/kısmi bulutu kendiliğinden doldurmaz.
- Gerçek EPDK JSON dosyasını, kişisel yedeklerinizi ve Firebase giriş bilgilerinizi GitHub'a yüklemeyin. Özel istasyonlar ve gerçek kişi verisi bulunabilir. Otomasyon veriyi geçici dosyada işler, Firebase'e yazar; GitHub'a veri dosyası, log içeriği veya artifact yayımlamaz.

## 2. Firebase: ayrı, dar yetkili otomasyon hesabı (bir defa)

Mevcut araç hesabınızı kullanmayın. Servis hesabı yönetici anahtarı veya Database Secret oluşturmanız gerekmiyor.

1. Firebase Console → Authentication → Users → Add user. Email/Password sağlayıcısının etkin olduğunu kontrol edin (mevcut TOSUN zaten bu yöntemle giriş yapar). Yalnız otomasyona ayrılmış bir e-posta ve güçlü, benzersiz bir parola ile bir hesap ekleyin. Hesabın UID'sini kopyalayın (`AUTO_UID`). Mevcut TOSUN kullanıcı UID'sini ayrıca kopyalayın (`OWNER_UID`). İki UID farklı olmalı.
2. Realtime Database → Rules: mevcut kuralları önce yerel olarak yedekleyin. `tools/epdk_auto_rules_example.json` dosyası mevcut tek kullanıcı şemasına göre hazırlanmış ÖRNEKTİR. `OWNER_UID` ve `AUTO_UID` yer tutucularını gerçek UID'lerle değiştirin. Mevcut `users/$uid` sahibine ait .read ve .write kurallarını koruyun. Yalnız bu düğümün altına `epvysRegistry` için dar yetki ekleyin:

```json
"epvysRegistry": {
  ".read": "auth != null && auth.uid === 'AUTO_UID' && $uid === 'OWNER_UID'",
  ".write": "auth != null && auth.uid === 'AUTO_UID' && $uid === 'OWNER_UID'"
}
```

Bu parça tek başına tam kurallar dosyası değildir. Üst düğümler otomasyon hesabına daha geniş erişim veriyorsa düzeltmeden devam etmeyin; alt kural üstte verilmiş izni geri alamaz. Mevcut diğer kuralları silmeyin. Kurallar yalnız Firebase Console'da Publish ile yürürlüğe girer; GitHub'a örnek dosya koymak yeterli değildir. Rules Playground üzerinden sahibin kendi kayıtlarına eriştiğini, otomasyon UID'sinin yalnız sahibin `epvysRegistry` yoluna eriştiğini ve `appData` ile diğer kullanıcıların kayıtlarına okuma/yazma erişiminin reddedildiğini kontrol edin. `verify` modu ayrıca sahibin üst düğümüne ve appData'ya okuma izni olmadığını kontrol eder; yazma izni için Playground testi gereklidir. Başka bir UID ile uygulamaya giriş kapısını açmayın.

## 3. GitHub: ayarlar (bir defa)

GitHub deposu → Settings → Secrets and variables → Actions. Repository **secrets** ve **variables** ayrı sekmelerdir. İsimler birebir aynı olmalıdır.

| Tür | Ad | Değer |
|---|---|---|
| Variable | FIREBASE_DATABASE_URL | Realtime Database kök HTTPS URL'si; Firebase web config içindeki databaseURL |
| Variable | FIREBASE_OWNER_UID | Mevcut araç sahibi UID |
| Variable | FIREBASE_AUTO_UID | Yeni otomasyon hesabının UID'si |
| Secret | FIREBASE_API_KEY | Firebase web config apiKey |
| Secret | FIREBASE_AUTO_EMAIL | Yeni otomasyon hesabının e-postası |
| Secret | FIREBASE_AUTO_PASSWORD | Yeni otomasyon hesabının parolası |
| Variable | EPDK_AUTO_ENABLED | İlk testte oluşturmayın veya false bırakın; başarıdan sonra true |

Parolayı kaynak koduna, YAML dosyasına, ChatGPT'ye veya issue'lara yazmayın. Workflow yalnız varsayılan dalda çalışır; deponun yazma yetkisi olan kişiler workflow'u değiştirebileceğinden yalnız güvenilen kişilere yazma yetkisi verin. Public repo ise istasyon yedeklerini ve sırları kesinlikle commit etmeyin. Secrets erişimini gerektiğinde iptal etmek için otomasyon hesabını devre dışı bırakın, parolayı değiştirin ve ilgili özel kuralı kaldırın.

## 4. İlk canlı test

GitHub → Actions → TOSUN EPDK otomatik guncelleme → Run workflow (varsayılan dal).

- `verify`: ilk tercih. Firebase kimlik doğrulamasını, dar okuma yetkisini ve tarihli tam kapsamlı bulut başlangıç verisinin okunmasını sınar. **EPDK sorgusu ve Firebase yazması yapmaz.** Başarı mesajından sonra Firebase Rules Playground yazma kontrolünü de yapın.
- `update`: EPDK'ya tek GET isteği ile `{}` JSON Body gönderir. Son EPDK sorgunuzdan en az bir saat geçtiyse ve hizmetin koşulları otomatik kullanıma uygunsa çalıştırın. İş akışı logunda HTTP hatası veya başarıyı kontrol edin. Başarılıysa TOSUN ekranındaki otomasyon durumunu ve bulut eşitlemesini kontrol edin. Veri değişmemişse aktif bulut sürümü aynı kalır; bu başarılı sonuçtur.
- İki test başarılıysa repository variable `EPDK_AUTO_ENABLED` değerini `true` yapın. Zamanlama her gün 03:17 UTC (Türkiye 06:17), kesin çalışma dakikası garantisi yoktur. Bilgisayar açık olmak zorunda değildir. Herhangi bir ücretli servis açılmadı; GitHub Actions ve Firebase kullanım sınırlarını kendi planınızdan takip edin. GitHub zamanlanmış görevler gecikebilir ve bazı durumlarda devre dışı kalabilir. Actions sekmesini zaman zaman kontrol edin.
- `false` yaparak zamanlamayı durdurabilirsiniz; elle `update` yine çalıştırılabilir. Çalışmakta olan iş gerekiyorsa Actions ekranından Cancel ile durdurulur. İstek gönderildiyse kota süresini bekleyin.

## 5. Nasıl çalışır, hangi korumalar var?

- Otomasyon yalnız `users/OWNER_UID/epvysRegistry` altına Firebase Auth ID token ile erişir; yönetici SDK/servis hesabı yoktur. Araç ve bakım verileri başka düğümlerde kalır.
- Önce aktif sürüm okunur; her çalıştırma için Firebase'de 65 dakikalık ortak sorgu kilidi ETag ile alınır. GitHub concurrency aynı anda iki iş çalıştırmaz. EPDK HTTP 429 verirse Retry-After (varsa) dikkate alınır ve otomatik tekrar yapılmaz. Kilit yalnız bu otomasyonun isteklerini bilir, manuel ve başka kaynaklardaki sorguları bilemez.
- HTTP 200, JSON türü ve boyutu, tarih, numRows, benzersiz ŞRJ/SKT kimlikleri, tam liste ve temel koordinat/soket kalite kontrolleri geçmelidir. Otomatik tam liste için en az 1000 kayıt ve önceki aktif istasyon/soket/halka açık kayıt sayısının en az %90'ı, kayıp kimlik oranı en fazla %10. Olağandışı koordinat düşüşleri/inceleme artışları da durdurulur. Bu eşikler ihtiyatlı başlangıç ayarlarıdır; resmî EPDK sınırı değildir. Gerçek büyük kapsam değişiminde önce manuel inceleme/aktarım yapın.
- Değişiklik varsa önce tüm JSON parçaları (yaklaşık 350 KB) yeni bir sürüme yazılır; ETag/If-Match ile aktif işaretçi atomik değiştirilir. Arada başka cihaz bulut sürümünü değiştirmişse HTTP 412 ile durulur. Önceki sürüm korunur. Başarısız veya sonucu belirsiz ağ yazmasında olası aktif veriyi silmemek için bazı yayımlanmamış parçalar kalabilir; gereksiz birikimi canlı veritabanında inceleyin, aktif/önceki sürümü silmeyin.
- Değişmeyen veri için yalnız durum kaydı güncellenir; istasyonların tamamı tekrar yüklenmez. "Son başarılı EPDK yanıtı" ile "Son aktarım" farklı kavramlardır. Uygulamanın mevcut bulut sürümü izleyicisi yeni aktif sürümü alır. Cihazda henüz eşitlenmemiş düzenleme varsa mevcut çakışma koruması devreye girer; hiçbir kopyayı bilinçsizce seçmeyin.
- Yeni istasyon eklenir; mevcut kayıtlar ŞRJ/SKT kimlikleriyle güncellenir; tam listede olmayanlar silinmeden pasife alınır. Önceki kullanıcı düzeltmelerinin saklanma mantığı v0.22.1g'dekiyle aynıdır. Resmî koordinat gerçek şarj cihazı, erişim veya anlık müsaitlik garantisi değildir.
- Günlük okuma yaklaşık 21 MB olabilir; değişiklik halinde yeni sürüm yazılır ve cihazların her biri yeni parçaları okur. Firebase kullanımını/bütçesini kontrol edin; ücretsiz kota garantisi yoktur. Otomasyon başlamadan EPDK kullanım ve saklama şartlarını kontrol edin; kılavuz saatte 1 filtresiz sorgu belirtir. GitHub barındırılan IP'lerinden erişim henüz doğrulanmadı.

## 6. Manuel güncelleme kullanım notu (uygulama sayfasında da var)

Otomasyon kurulmamışsa, durdurulmuşsa ya da başarısızsa Windows'ta ZIP'i açtığınız klasöre gidin. Adres çubuğuna `powershell` yazın, Enter'a basın:

```powershell
powershell.exe -NoProfile -File .\tools\epdk_indir.ps1
```

`EVET` yazarak bir sorguyu onaylayın. HTTP 200 alınırsa Belgeler → TOSUN-EPDK → yeni tarihli klasörde `epdk-istasyonlar.json` ve `epdk-headers.txt` dosyalarını bulun. Önceki indirmeler korunur. TOSUN → Akıllı EV Rota Planlayıcı → EPDK REST API · JSON aktarımı: bu iki dosyayı seçin, yalnız filtrelenmemiş tam Türkiye listesiyse tam kapsam kutusunu işaretleyin, aktarımı onaylayın ve Firebase eşitlemesini bekleyin. Diğer cihazlarda yeniden yükleme gerekmez. Eski/kısmi dosyanın üzerine yazmamak için dosya tarihini kontrol edin.

PowerShell script çalıştırma ilkesi izin vermezse güvenlik ilkesini gevşetmeden aynı PowerShell penceresinde, yeni bir klasörde aşağıdaki iki komutu sırayla çalıştırabilirsiniz:

```powershell
Set-Content -Path "epdk-istek.json" -Value '{}' -Encoding ASCII -NoNewline
curl.exe -sS --max-time 180 -X GET "https://apigateway.epdk.gov.tr/sarjIstasyonlari" -H "Content-Type: application/json" -H "Accept: application/json" --data-binary "@epdk-istek.json" -D epdk-headers.txt -o epdk-istasyonlar.json -w "HTTP %{http_code}\n"
```

Son manuel/otomatik EPDK isteğinin üzerinden en az bir saat geçmiş olmalıdır. HTTP 429 alırsanız tekrarlamayın. Otomasyon kapalıyken haftada bir veya uzun yol öncesi güncelleme önerilir. Otomasyon sağlıklı çalışıyorsa ayrıca manuel güncelleme gerekmez.

## 7. Test ve kaynaklar

- Node.js 20+ ve curl kullanır; npm bağımlılığı yoktur. Otomasyon testleri gerçek EPDK JSON ve önceki EPVYS yedeğiyle çevrimdışı çalıştırılmıştır. Canlı GitHub Actions, Firebase Rules ve gerçek Firebase aktarımı kullanıcı hesabında henüz test edilmemiştir.
- Firebase REST koşullu istekler: https://firebase.google.com/docs/database/rest/save-data
- Firebase REST kimlik doğrulama: https://firebase.google.com/docs/database/rest/auth
- Firebase Auth REST API: https://firebase.google.com/docs/reference/rest/auth/
- Firebase Security Rules: https://firebase.google.com/docs/database/security/core-syntax
- GitHub workflow zamanlaması: https://docs.github.com/actions/using-workflows/events-that-trigger-workflows#schedule
- EPDK: https://apigateway.epdk.gov.tr/sarjIstasyonlari?swagger
