# TOSUN v0.25.0c4-r1 — OSRM etap sınırı düzeltmesi

## Sorun ve kapsam

Gerçek kullanım bildirimi: Ankara–Aydın, manuel keşif koordinatı (enlem, boylam) 38.463005, 30.259748; ikinci yol seçildikten sonra “OSRM etap sınırı durakla uyuşmuyor.” Bu eski hata mesajı hem tek noktalı/boş etapları hem de yol eşlemesi–etap koordinatı farklarını kapsıyordu. Kullanıcının ham OSRM cevabı ve tam istek koordinat dizisi mevcut olmadığı için gerçek fark veya etkilenen etap belirlenememiştir. Bu yama, olası sayısal hassasiyet ve gerçekten çakışmış otomatik teknik nokta durumlarını ayrı ele alır; gerçek hizmet yanıtında başarı garanti edilmez.

## Düzeltme

- OSRM `overview=full`, `steps=true`, `geometries=geojson` sözleşmesi korunur. Yolun tam geometrisi ve servis mesafe/süreleri değiştirilmez. Etap sınırları sıralı adım geometrilerinden çıkarılır; tüm rota üzerinde en yakın nokta araması kullanılmaz.
- Adım/etap birleşim ve bildirilen yol eşleme koordinatları metre cinsinden en fazla 2 m farkla uzlaştırılır. Etap içindeki diğer geometri noktalarının önceki sıkı eşleşmesi, toplam geometri noktası sayısı ve sıralaması denetlenir. Tam geometri durakları da ayrıca 2 m sınırında kontrol edilir.
- Bu 2 m sayısal tolerans, c4’ün gerçek durak (300 m), teknik nokta (180 m), %97 geometrik benzerlik veya SOC şartlarını değiştirmez. Eski veriyle otomatik doğrulama yapılmaz.
- Bir etabın sıfıra yakın mesafe/süresi ve eşlenmiş iki noktanın 2 m içinde olması ile boş/çökmüş etap doğrulanırsa, yalnız bu etaptaki isteğe bağlı otomatik sabitleme noktasından biri çıkarılarak en fazla bir ek yol isteği yapılır. Gerçek durak ve manuel keşif noktası kaldırılmaz. İkinci cevap bütün sabitleme, enerji, SOC ve hava kontrollerinden geçmelidir. Eğer isteğe bağlı nokta yoksa hata açıkça gösterilir.
- Boş geometriyle çelişen pozitif etap, 2 m üzerindeki sınır farkı, kopuk adım veya farklı tam geometri reddedilir. Etap numarası, metre farkı ve varsa ilgili nokta türleri teknik ayrıntıda ve harita özetinde görünür. Geçerli yol geometrisi yoksa kırmızı yol çizilmez; teknik noktalar gösterilir. Navigasyon kapalı kalır.
- HTTP 429 ve diğer ağ hatalarına otomatik ek deneme yapılmaz. C4’teki toplam iki sabitleme denemesi sınırı korunur. Kalıcı veriler, Firebase, kota ve rakım önbelleği değişmez.

## Kabul testi

1. c4 üzerine fark paketini yükleyin; alt bilgide v0.25.0c4-r1 sürümünü doğrulayın. Site verilerini silmeyin.
2. Aynı başlangıç, varış ve manuel keşif noktasını (38.463005, 30.259748) kullanın. Seçenekleri yeniden sorgulayın; sıra numarasına değil aynı gerçek koridor ve sağlayıcıya bakın.
3. Normal EV planlamasını tamamlayıp “Son planı doğrula” düğmesine basın. Başarı halinde enerji/SOC ve navigasyon aktarımını kontrol edin.
4. Hata sürerse “Yol ve hava kontrolünün teknik ayrıntıları” alanının tamamını kaydedin. Yeni OSRM mesajı etap numarasını, farkı (m), nokta türünü veya boş etap gerekçesini gösterir. Rota sağlayıcısı, durak sayısı ve sabitleme denemesi bilgisi de yararlıdır. API anahtarını, kişisel adresleri veya tüm tarayıcı depolamasını paylaşmak gerekmez.

## Otomatik testler

55 JavaScript test dosyası geçti. Chromium’da `test-road-alternatives-browser.py`, `test-osrm-browser.py`, `test-smart-discovery-browser.py` geçti. Yeni sentetik testler: küçük sınır farkı (0,78 m), büyük fark (11,12 m), çökmüş otomatik nokta nedeniyle tek kontrollü tekrar; manuel ve gerçek durakların korunması, tekrar edilen koordinatın doğru etapta kalması, farklı yolun reddi, HTTP 429 ve harita hata gösterimi. Diğer sekiz Chromium paketi bu yamada yeniden çalıştırılmadı. Canlı Ankara–Aydın isteği, gerçek cihaz ve iPhone/PWA kabulü yapılmadı.
