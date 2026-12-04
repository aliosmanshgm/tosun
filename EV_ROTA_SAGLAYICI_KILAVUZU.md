> **v0.25.0b güncellemesi:** Sağlayıcı tercihi hesap bazında cihazda hatırlanır. Kontrollü alternatif önerisi ve iki sağlayıcının ayrı karşılaştırması eklenmiştir; otomatik geçiş yoktur. Aşağıdaki tarihsel aşamalardaki oturumluk tercih açıklamaları için yeni [Çoklu Rota Sağlayıcı Kılavuzu](EV_COKLU_ROTA_SAGLAYICI_KILAVUZU.md) geçerlidir.

> **v0.25.0b3 güncellemesi:** OSRM ile bağımsız Open-Meteo rakımı ve EV planlama artık kullanılabilir. Bu dokümanın eski sürüm açıklamaları tarihsel kapsamı yansıtır. Güncel kurulum, kısıtlar ve kabul testi için [Bağımsız rakım kılavuzu](EV_BAGIMSIZ_RAKIM_KILAVUZU.md).

> **v0.25.0b2 güncellemesi:** Bu kılavuz b1 ortak mimarisinin tarihsel açıklamasıdır. OSRM artık deneysel, anahtarsız ikinci rota sağlayıcısıdır. Güncel seçim, sınırlamalar ve kabul testi için [EV_OSRM_KILAVUZU.md](EV_OSRM_KILAVUZU.md) belgesine bakın.

# TOSUN v0.25.0b1 — Ortak Rota Sağlayıcı Mimarisi

## Amaç ve kapsam

Bu paket v0.25.0a1 veya mevcut v0.25.0b1 üzerine uygulanabilen fark güncellemesidir. r1, v0.25.0b1 kapsamındaki rakım doğrulama düzeltmesidir; uygulama sürümü v0.25.0b1 olarak kalır. Mevcut HeiGIT / OpenRouteService yol sorguları tek bir sağlayıcı katmanına taşınmıştır. Yeni OSRM, rakım hizmeti, otomatik geçiş veya alternatif güzergâh seçimi henüz etkin değildir. Kullanıcı arayüzü, harita, şarj optimizasyonu, meteoroloji ve navigasyon aktarımı mevcut haliyle korunur. Adres arama (HeiGIT Pelias) ve hava sorgusu (Open-Meteo) ayrı hizmetlerdir; bu sürüm onları değiştirmez.

## Kurulum

1. Önce TOSUN araç verilerinizin mevcut JSON yedeğini alın.
2. ZIP içeriğini v0.25.0a1 GitHub deposunun köküne, alt klasör yolları korunarak aktarın. Aynı isimli dosyaları değiştirin. `tests/` ve `tools/` altındaki yeni/güncel dosyalar test amaçlıdır.
3. GitHub Pages dağıtımı tamamlanınca uygulamayı yeniden açın. Service Worker önbelleği `tosun-v0.25.0b1-routing-provider-r1` sürümüne yükselir; başlık ve alt bilgide v0.25.0b1 görülmelidir. Eski sekme veya PWA açıksa kapatıp yeniden açın. Kişisel verileri silerek önbelleği temizlemeyin.
4. Ayarlar → API ve Servis Ayarları → HeiGIT rota bağlantı testini çalıştırın. Mevcut anahtarı kullanmaya devam edin. Başarılı yanıt ortak rota modelinin kontrol edildiğini ve rakımın mevcut olup olmadığını bildirir.

## Teknik mimari

```
İlk rota / taze duraklı doğrulama / API bağlantı testi
    -> TOSUNRoutingProvider.defaultRouter (veya test için createRouter)
    -> kayıtlı sağlayıcı adaptörü (heigit)
    -> HTTP isteği + doğrulama + ortak sözleşme
    -> TOSUNEVRoute.routeParts / routeWithWaypoints
    -> meteoroloji / rakım profili / enerji / optimizasyon / harita / aktarım
```

`ev-routing-provider-model.js` UMD/CommonJS ve tarayıcı globali `TOSUNRoutingProvider` olarak çalışır. Web Worker yükleme zincirine de dahil edilir. Aktif sağlayıcı kimliği `heigit`, profil `driving-car`, rakım kaynağı `HeiGIT` olarak tanımlanır. Gerçek rota POST isteğinin adresi, Authorization başlığı, koordinat sırası ve `instructions:true, elevation:true` seçenekleri korunur. API bağlantı testi de aynı sözleşmeye göre yapılır; bu test daha önce yalnızca temel geometri ve mesafeyi kontrol ediyordu.

Ortak sözleşme (`tosun-road-v1`):

| Alan | Anlamı |
|---|---|
| `schema` | `tosun-road-v1` |
| `routing.providerId` | Sağlayıcı kimliği, örn. `heigit` |
| `routing.endpoint` | Kayıtlı sabit servis adresi; anahtar içermez |
| `routing.profile` | Rota profili |
| `routing.source` | İnsan tarafından okunabilir servis adı |
| `routing.elevationSource` | Rakım sağlayıcısı; bilinmiyorsa null |
| `coordinates` | Yol çizgisi `[boylam,enlem,rakım?]`; eksik rakım uydurulmaz |
| `distanceMeters` | Rota mesafesi (metre) |
| `durationSeconds` | Sürüş süresi (saniye), mola hariç |
| `waypointIndices` | Başlangıç, ara durak ve varışın geometrideki sıralı indeksleri |
| `segments` | Etap sırasıyla `{distance,duration}` (metre ve saniye) |

Her etap pozitif mesafe ve süreye sahip olmalıdır. İndeksler artan sırada, ilk ve son geometri noktasıyla uyumlu olmalıdır. Etap ve rota toplamlarının mevcut toleranslarla (mesafe en az 100 m veya %0,5; süre en az 30 s veya %0,5) uyumu kontrol edilir. Kullanıcı noktalarının yola en fazla 300 m eşlenmesi kontrolü mevcut rota modelinde korunur. Geçersiz/eksik rakım enerji hesabını kapatır; rakım eksikliği sıfır olarak yorumlanmaz. r1 düzeltmesinde yalnızca sonlu sayısal metre değerleri (mutlak değeri 10.000 m altında) kabul edilir. Boşluk, metin, mantıksal değer ve dizi rakım sayılmaz; gerçek 0 m ve negatif rakım geçerlidir. Bu kontrol API testi, ilk enerji profili ve nihai yol/dinamik SOC hesabında ortaktır.

`routeParts()` hem ortak sözleşmeyi hem geçmiş ORS biçimini kabul eder (eski test ve iç kullanım uyumluluğu). Canlı rota istekleri yeni sözleşmeden geçer. TOSUN'un mevcut `distanceKm`, `durationMin`, `waypoints`, `legs`, ziyaret ve şarj politikaları aynen üretilir. Dinamik hava ve yalnız yol doğrulamasında ilk planın sağlayıcı kimliği, servis adresi ve profili eşleşmelidir; farklı bir sağlayıcı sonucu sessizce kabul edilmez. Bir sağlayıcının kendi içindeki yeniden hesaplama yolu değiştirebilir; birebir geometri garantisi bu sürümün kapsamı değildir.

## Önbellek ve hata yönetimi

- Aynı oturumdaki 60 dakikalık rota önbelleği korunur. Anahtar artık sağlayıcı kimliği + servis adresi + rota profili + tam sıralı koordinatlar içerir. API anahtarı eşitliği yalnız RAM içinde ayrıca kontrol edilir. Durak süresi/etiketi gibi geometriyi değiştirmeyen veriler güncel formdan yeniden oluşturulur.
- İlk rota ve nihai doğrulama farklı işlemlerdir. Nihai doğrulama önbellekten değil taze sağlayıcı isteğinden beslenir.
- 25 saniye zaman aşımı, iptal ve HTTP hata davranışları korunur. HTTP 429 dahil hatalarda başka sağlayıcıya otomatik geçiş veya tekrar yoktur.
- API anahtarı değiştirilince/silinince eski rota, rota önbelleği ve devam eden yol doğrulaması geçersiz kılınır. Oturum kapatıldığında anahtar ve rota belleği temizlenir.
- API anahtarı URL, ortak rota verisi veya yolculuk kaydına eklenmez. Cihazda hatırlama tercihi eskisi gibidir.
- Yeni yolculuk anlık kayıtları sürüm `0.25.0b1` ve varsa `routing` kaynak bilgisi içerir. Eski kayıtlar ve Firebase kuralları değiştirilmez; rota geometrisi veya sağlayıcının ham yanıtı yeni kayıt alanı olarak saklanmaz.

## Yeni sağlayıcı nasıl eklenecek?

`createRouter({adapters, fetcher, timeoutMs})` kayıtlı adaptörleri kullanır. Her adaptör `descriptor`, `needsKey`, `buildRequest(coordinates, apiKey)` ve `normalize(response, pointCount)` sağlar. `normalize` ortak sözleşmeyi üretir ve sağlayıcı kimliği router tarafından karşılaştırılır. Bilinmeyen sağlayıcı etkin değildir. İkinci bir sentetik adaptörle bu arayüz test edilmiştir; bu, gerçek OSRM entegrasyonu anlamına gelmez.

Sonraki aşamalar:

- **v0.25.0b2:** OSRM adaptörü; gerçek tek/çok noktalı yanıtlar, etap indeksleri, snap mesafeleri ve tarayıcı CORS testi. 2D geometri görüntülenebilir; rakım tamamlanmadan EV planı onaylanmaz.
- **v0.25.0b3:** Bağımsız rakım sağlayıcısı ve mesafeye göre adaptif örnekleme. Köprü/tünel, gürültü, tırmanış ve enerji farkları ölçülür.
- **v0.25.0b4:** Sorgu hız sınırı, kota ve rakım önbelleği. Open-Meteo testinde koordinat başına kota maliyeti gözlenmiştir; güncel kullanım koşulları ve tarayıcı erişimi ayrıca doğrulanır.
- **v0.25.0b:** Sağlayıcı seçimi ve kontrollü geçiş. İlk rota sağlayıcı değişirse ilgili planlar yeniden hesaplanır.

## Gerçek kullanıcı kabul testi

1. Uygulama sürümü ve mevcut araç kayıtları, EPDK ve tarifeleri kontrol edin.
2. API merkezinde mevcut anahtar ile rota testini çalıştırın. Başarılı ortak model ve rakım mesajını kontrol edin.
3. Aynı başlangıç, varış ve ara duraklarla önceden bildiğiniz rotayı hesaplayın; mesafe, süre ve rakım/enerji değerlerini karşılaştırın. Canlı servis yol verisi/tahmini güncellenebileceğinden eski tarihli değerlerin birebir eşitliği garanti edilmez.
4. Yalnız ziyaret süresini değiştirip planı yenileyin; rota önbelleğinin kullanıldığını kontrol edin.
5. Zorunlu veya otomatik DC durağı ekleyip dinamik yol/hava kontrolünü yapın. Nihai plan ve navigasyon aktarımının açıldığını kontrol edin.
6. API ayarındaki anahtarın değişmesi veya silinmesi eski planı geçersiz kılmalıdır. Geçerli anahtarınızı kaybedebileceğinizden test için değiştirmeden önce güvenli şekilde elinizde olduğundan emin olun.
7. Oturumu kapatıp açın; araç verileri korunmalı, önceki canlı plan otomatik doğrulanmış görünmemelidir.

## Testler ve sınırlar

- 42 JavaScript test dosyası çalıştırılmıştır; EPDK REST/önceki EPDK JSON girdileri dahil. `tests/ev-routing-provider.test.js` aynı sentetik ORS yanıtında eski/yeni rota, rakım profili, SOC ve süre sonuçlarının eşitliğini; sağlayıcı ayrımını; hata/iptal davranışını sınar.
- Chromium'da gerçek HTML ve rota/API/enerji UI modülleri kullanılarak ağ ve cihaz deposu taklit edildi. İlk rota, mola değişikliği, önbellek, taze doğrulama, API merkezi, 429, anahtar değişimi ve oturum kapatma test edildi. Harita çizim performansı, tam optimizasyon kullanıcı akışı ve canlı harici servisler bu tarayıcı testinde sınanmadı; optimizasyon ve dinamik kontrol otomatik model testlerinde sınandı.
- Gerçek HeiGIT API anahtarı kullanılmamıştır. GitHub Pages, gerçek cihaz, OSRM ve Open-Meteo rakım tarayıcı erişimi henüz kabul testinden geçmemiştir.
- Geliştirici testi: `node tests/ev-routing-provider.test.js`. İsteğe bağlı tarayıcı testi Python Playwright ve Chromium kurulu ortamda `python tools/test-routing-provider-browser.py` (gerekirse `CHROMIUM_PATH` ortam değişkeni).
