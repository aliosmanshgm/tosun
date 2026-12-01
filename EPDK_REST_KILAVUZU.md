# TOSUN v0.22.1g — EPDK REST API ve JSON aktarımı

## Güncelleme

Paket v0.22.1f üzerine uygulanır. Değişen dosyaları aynı dizin yapısıyla GitHub deponuza yükleyin. Firebase yapılandırması, kurallar, araç kayıtları, API anahtarları ve IndexedDB adı değiştirilmedi. Araç ve EPVYS JSON yedeğini alın; tarayıcı verilerini temizlemeyin. Tüm cihazları v0.22.1g sürümüne yükseltin (önceki istemciyle istasyon kaydı düzenlemeyin). Ctrl+F5 sonrası alt bilgiyi kontrol edin.

## İlk aktarım — mevcut dosyalar

1. Aynı Firebase hesabıyla giriş yapıp EPVYS bulut durumunun hazır olmasını kontrol edin.
2. Akıllı EV Rota Planlayıcı > EPDK · Resmî istasyon veritabanı > EPDK REST API · JSON aktarımı bölümüne gidin.
3. `epdk-istasyonlar.json` dosyasını seçin. Varsa aynı isteğe ait `epdk-headers.txt` dosyasını da seçin; sunucunun Date başlığı ve Content-Length denetlenir. Başlık yoksa servis tarihi bilinmiyor olarak gösterilir.
4. Dosya filtrelenmemiş `{}` sorgusundan alınmış tüm listeyse tam kapsam kutusunu işaretleyin. Filtreli sorgular için işaretlemeyin.
5. **EPDK JSON dosyasını aktar** düğmesine basın; özetin doğru olduğunu kontrol edip tek seferde onaylayın. Yeni veri önceki yerel kopya yedeklendikten sonra kaydedilir.
6. Firebase aktarımı parçalar halinde gerçekleşir. Bulut eşitlendi / Buluta kaydedildi durumunu kontrol edin. Çakışma veya izin hatasında veriler yerelde korunur; mevcut gönder/al düğmelerini bilinçli kullanın. Birinci cihaz eşitlenmeden diğer cihazda düzenleme yapmayın.
7. Aynı hesabı kullanan diğer cihaz güncel bulut sürümünü alır. Yeniden Excel/JSON yüklemek gerekmez.

## Gerçek 1 Aralık 2026 dosyasıyla test

- HTTP 200, 17.295 benzersiz istasyon, 50.709 benzersiz soket; 17.295 koordinat mevcut.
- 13.312 halka açık; 3.983 özel. 133 koordinat kaydı yaklaşık kalite taramasında incelemeye ayrıldı; 1 istasyonda soket tipi çelişkisi var. 13.196 halka açık istasyon temel kontrolü geçerek rota adayı oldu.
- Önceki 16.800 istasyonla ŞRJ numarası üzerinden 16.778 eşleşme, 517 yeni kayıt, tam kapsam seçilirse 22 eski kayıt pasif; toplam fiziksel olarak saklanan 17.317 kayıt, aktif 17.295. API'de görünmemesi kapanış kanıtı değildir.
- Önceki konum delili `previousLocation` ve `geoReview` alanlarında saklanır; resmi konum önceliklidir. Bağımsız teyit edilen manuel düzeltmeler, aynı istasyon kimliği/konumu/adresi/lisansı/hizmet şekli değişmedikçe sonraki API aktarımında korunur. Orijinal API koordinatı ayrı saklanır.
- Uyumsuz soketin güç/bağlantı bilgisi rota adayının uygun soket listesine eklenmez. Özel istasyonlar ve şüpheli koordinatlar rota dışında tutulur. Resmi koordinat saha doğrulaması veya müsaitlik garantisi değildir.
- İl kontrolü, aynı veri setindeki il başına medyan konum ile 95. yüzdelik uzaklığa ek 35 km (asgari 60 km) toleransa dayanan yaklaşık aykırılık taramasıdır; bağımsız il sınırı poligonu değildir. İl adı eksik kayıtlar da işaretlenir. Hatalı işaretleme veya gözden kaçan yanlış konum olabilir. Kalite incelemesi filtresiyle kontrol edin; bağımsız doğruladığınız koordinatı manuel kaydedebilirsiniz.

## Harita

Haritayı açın. Rota yoksa Türkiye genelindeki halka açık, konumu kabul edilebilir EPDK kayıtları kümeler halinde görüntülenir. Rota varken **Türkiye halka açık istasyonları (EPDK filtreleri)** seçeneğiyle ulusal harita/rota görünümünü seçin. İl, marka, soket, bağlantı, güç ve konum filtreleri ulusal haritaya yansır; rota koridoru bağımsızdır. Harita karoları ve MapLibre internet bağlantısı gerektirir. İncelemeye ayrılmış koordinatlar haritaya/rotaya eklenmez; listeden incelenebilir.

EPDK REST kayıtları mevcutken yardımcı kaynaklar varsayılan olarak rota dışında kalır. OCM ve eski dosyalar isteğe bağlıdır; açılırsa mükerrer veya eski kayıtlar bulunabilir. REST kaydını eski Excel ile yanlışlıkla ezmemek için aktif REST verisi varken Excel aktarımı engellenir. Eski Excel yöntemi REST öncesi kullanım için korunmuştur. API yanıtlarını genel JSON/XML girişine değil merkezi EPDK JSON bölümüne yükleyin.

## Yeni rapor indirme (Windows)

EPDK kamuya açık servis: https://apigateway.epdk.gov.tr/sarjIstasyonlari
Kılavuz: https://epdk.gov.tr/Detay/Icerik/3-34680/enerji-donusum-piyasasi-web-servisleri

GET istek gövdesi boş JSON nesnesidir; normal tarayıcı fetch() bu yöntemi desteklemez. Kılavuzda filtrelenmemiş sorguya saatte bir izin veriliyor. Gereksiz sorgu göndermeyin; günlük/haftalık güncelleme yeterli olabilir.

İsteğe bağlı yardımcı araç: `tools/epdk_indir.ps1`. Windows PowerShell'de paket dizininden:

```powershell
powershell.exe -NoProfile -File .\tools\epdk_indir.ps1
```

Araç EVET onayı alır, tek istek gönderir ve yerel son-deneme saatini saklar. Her indirmeyi Belgeler/TOSUN-EPDK altında ayrı klasöre yazar; mevcut başarılı dosyaların üzerine yazmaz. Diğer cihaz veya elle yapılan sorgular bu yerel sayaçta bilinmez. 429 alırsanız yeniden denemeyin. PowerShell yürütme ilkesi engelliyorsa bunu değiştirmeden önceki etkileşimli curl komutlarını kullanın:

```powershell
Set-Content -Path "epdk-istek.json" -Value '{}' -Encoding ASCII -NoNewline
curl.exe -sS --max-time 180 -X GET "https://apigateway.epdk.gov.tr/sarjIstasyonlari" -H "Content-Type: application/json" -H "Accept: application/json" --data-binary "@epdk-istek.json" -D epdk-headers.txt -o epdk-istasyonlar.json -w "HTTP %{http_code}\n"
```

Bu sürüm otomatik indirme zamanlaması içermez. Doğrudan EPDK çağrısı yapılmadı; kullanıcının gerçek dosyasıyla test edildi. GitHub Actions otomasyonu sonraki sürümde ele alınacaktır. API sonucu anlık fiyat, doluluk ve gerçek şarj hızı sağlamaz. Veri setini genel erişimli GitHub deposuna koymayın; özel Firebase hesabına yükleyin.

## Test sınırları

19 otomatik test dosyası başarılı (gerçek REST ve eski Excel/JSON verileri dahil). 61 parça, 21.308.175 bayt; paketlemeden sonra tüm kayıtlar ve geçmiş birebir geri okunmuştur. Chromium yerel sayfa erişimi `ERR_BLOCKED_BY_ADMINISTRATOR` nedeniyle tarayıcı kabul testi tamamlanamadı. Canlı Firebase, harita karoları/MapLibre gösterimi ve Windows yardımcı betiği gerçek cihazda doğrulanmalıdır. Yeni indirme yapılmadı.
