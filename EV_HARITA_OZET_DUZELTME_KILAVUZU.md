# TOSUN v0.25.0c3-r2 — Harita özeti düzeltmesi

## Sorun

Önceki harita üstü yolculuk özeti yalnız aktif EV planı/ana rota bağlamını izliyordu. Manuel keşif seçimi, alternatif çizgi vurgusu ve EV aday karşılaştırması bu özeti değiştirmiyordu. Önizleme ile hesaplanmış plan birbirinden ayrıldı.

## Beklenen davranış

| İşlem | Harita özeti |
|---|---|
| Haritadan manuel nokta seç | Keşif taslağı, koordinat ve turuncu teknik nokta; mesafe, süre, enerji ve SOC boş. Önceki çizgi referans olabilir. |
| Rota seçeneklerini getir | Uygun manuel aday varsa vurgulanır. Yol adayı, trafiksiz sürüş süresi ve yol mesafesi; henüz EV sonucu yok. |
| Diğer kart/çizgiye dokun | Vurgulanan adayın özeti değişir. Aktif plan değiştirilmez. |
| EV rotalarını karşılaştır | Başarılı ve güncel adayın tahmini toplam mesafesi/süresi, batarya kullanımı ve varış SOC. Doğrulanmış plan değildir. |
| Bu yolu seç | Onaydan sonra eski plan geçersizleşir. Seçilen yol çizgisi ve yol özeti hemen görünür. Normal planlama beklenir. |
| Normal planlama | Mevcut hesaplama zinciri ile yolculuk özeti gösterilir. Nihai kontrol ve aktarım kuralları aynen geçerli. |

Önizleme sırasında harita üstü eski plan doğrulama/aktarım kısayolları pasiftir. Mevcut planı görmek için harita görünümünü normal rota veya uygun plan moduna değiştirin. Teknik keşif noktası mola/şarj durağına dönüşmez. Keşif, aday eleme, kota ve hesaplama algoritmaları değişmedi. Nokta seçimi/vurgulama/özet güncellemesi rota, rakım veya meteoroloji API isteği oluşturmaz. Harita karoları ağ kullanabilir.

## Kurulum ve kabul testi

1. Mevcut c3-r1 üzerine ZIP dosyalarını klasör yapısıyla aktarın, commit/push ve normal yenileme yapın. Alt bilgi c3-r2 olmalı. Tarayıcı site verisini silmeyin; Firebase, kota ve rakım kayıt anahtarları değiştirilmedi.
2. Başlangıç-varış ve isteğe bağlı durak belirleyin; manuel keşif modunda bir etap seçip haritada noktaya dokunun. İşaret ve hesaplanmamış keşif özeti görünmeli; eski SOC görünmemeli.
3. Rota seçeneklerini getirin. Geçerli manuel aday varsa otomatik vurgulanmalı. Adayın mesafe/süre değerlerini kartıyla karşılaştırın. Yoksa servis/kalite nedenini okuyun; bir alternatif garanti değildir.
4. Diğer adayın kartına veya harita çizgisine dokunun. Özet değişmeli. EV karşılaştırmasını çalıştırın; enerji/SOC yalnız geçerli ön tahmin için görünmeli.
5. Bu yolu seç düğmesini onaylayın. Henüz normal hesaplamayı başlatmadan seçilen yol çizgisi ve önizleme özeti görünmeli. Normal hesaplama ile yeni EV özeti gelmeli.
6. Yeni manuel keşif noktasına dokunun; aktif planın değişmediğini ve eski değerlerin yeni taslakta görünmediğini kontrol edin. Normal harita görünümüne dönünce eski plan özeti geri gelmeli.

## Test kapsamı ve sınırlamalar

`node --test tests/*.test.js` ve `python tools/test-map-summary-browser.py`. Chromium testinde gerçek uygulama kodu/Worker, taklit MapLibre olayları ve servis yanıtları kullanılır. Gerçek harita karoları, canlı sağlayıcılar ve cihaz üzerindeki kabul ayrıca gerekir. c4 güzergâh sabitleme bu düzeltmenin kapsamında değildir.
