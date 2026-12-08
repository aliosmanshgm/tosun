# TOSUN v0.26.7 — Navigasyon aktarım merkezi

## Kullanım
1. Başlangıç, varış, ara duraklar ve SOC tercihlerini girin. Tam aktarım için HeiGIT / ORS veya OSRM (rakımlı) ile planlayın. TomTom Orbis veya bağımsız TomTom EV pilotu dışa aktarım için yetkilendirilmiş kabul edilmez.
2. Hareket SOC değerini teyit edin; şarj duraklı veya hassas doğrulama gerektiren rotada son yol ve hava kontrolünü tamamlayın. Eksik meteoroloji ve bayat tarifeler kabul edilmez.
3. Ortak merkez, harita veya yolculuk sonucu üzerinden aktarım panelini açın. Düğme kapalıysa gösterilen gerekçeye göre işlem yapın. Başarısız planı aktarılabilir gibi göstermeyin.
4. Google Maps, Apple Haritalar, Yandex Maps veya Trumore GEZ seçin. Tek bağlantı sınırı aşılırsa sıralı etapları kullanın; hiçbir gerçek durağı kesmeyin. Google mobil web en fazla üç ara nokta, diğer destekli yüzeylerde en fazla dokuz; Apple çok duraklı birleşik URL için iOS 18.4 ve sonrası destekli cihaz kullanın. Yandex çok duraklı birleşik web bağlantısı deneysel; ikili etaplar mevcut. GEZ için tekil koordinatı kopyalayın ve araçta görüldüğünü manuel teyit edin. Yandex Navigator imzalı bağlantı ve GEZ doğrudan araç aktarımı yetkilendirmesi doğrulanmış değildir.
5. Hedef uygulamada tüm noktaları, sıralarını ve izlenecek yolu kontrol edin. Navigasyon kendi trafik ve güzergâh hesabını yapar; seçilen yol geometrisi, şarj enerjisi ve SOC otomatik olarak harici uygulamaya dayatılamaz. Fark varsa TOSUN'daki enerji tahmini aynı kabul edilmemelidir.

## Dosyalar
GPX ve GeoJSON doğrulanmış rota çizgisini taşır; TOSUN JSON şeması 1 geriye uyumlu ilave alanlarla bütün noktaları, teknik geçişleri, çizgiyi, SOC ve süre özetini ve şarj bilgilerini taşır. Koordinatlar altı ondalık basamağa yuvarlanır. Bu dosyalar harici uygulamanın yerel rota içe aktarım desteğini garanti etmez. API anahtarı içermez.

## Güvenlik ve test
TomTom lisans koşulları teyit edilmeden pilot kısıtı kaldırılmamıştır. Mevcut Firebase veri şeması değişmez; kullanıcı kayıtlarını silmeyin. Yeni PWA önbellek sürümü v0.26.7. Tam regresyon: `node --test tests/*.test.js`. Doğrulanmış sentetik optimizasyon sonucu ile gerçek aktarım penceresinin açılması, sıralı Google URL noktaları, GEZ hedefleri, ortak açılış, hesap sürerken kapanma ve TomTom engelini sınamak için `python tools/test-navigation-export-dialog-browser.py`. Canlı navigasyon cihazları ve kullanıcıya ait plan test edilmemiştir.
