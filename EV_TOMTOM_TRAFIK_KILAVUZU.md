# TOSUN v0.26.3b — Akıllı Trafik Entegrasyonu

## Kurulum

Mevcut v0.26.3a üzerine fark ZIP'ini uygulayın; JSON yedeği alın. GitHub Pages dosyalarını güncelleyip açık PWA/sekme kapatıldıktan sonra sürümün v0.26.3b olduğunu doğrulayın. Site depolarını, IndexedDB ve DEM verilerini silmeyin. Firebase şeması, güvenlik kuralları ve araç kayıtları değişmez. TomTom anahtarı yalnız oturumda tutulur; yeniden açılışta yeniden girilir. Pilot onayı, ürün erişimi ve lisans yükümlülükleri önceki sürümdeki gibidir; önceki [Orbis kurulum kılavuzu](EV_TOMTOM_ORBIS_KILAVUZU.md) geçerlidir, trafik davranışı aşağıdakiyle güncellenmiştir.

## Kullanım

1. Ayarlar → API ve Servis Ayarları → TomTom pilotunu etkinleştirin. Mevcut kota koruması ve bağlantı testi korunur (bağlantı testi tarihsel modla yapılır).
2. Yolculuk → rota sağlayıcı ayarlarından TomTom Orbis v3 seçin. **TomTom trafik modu**: tarihsel veya canlı + tarihsel. Varsayılan tarihsel; seçim yerel hesap/cihaz tercihidir.
3. Yolculuk tercihlerinde hareket zamanı **Şimdi** ya da planlanan tarih/saat. Tarihler Türkiye saati (+03:00) olarak okunur; API'ye ISO zaman iletilir. Planlanan hareket şimdi ile 15 gün sonrasını kapsayabilir; bu TOSUN'un yerel sınırıdır, servis erişim garantisi değildir. Gelişmiş modda hareket zamanı alanı kullanılır.
4. Rota seçeneklerini getirin veya normal rota planlayın. Trafik özeti; sürüş süreleri, sorgu saati, servis hareket/varış saatleri, bildirilen gecikme, etkilenen mesafe ve olay kesiti türlerini gösterir. Veri yoksa bilinmiyor; tarihsel modda anlık gecikme değerlendirilmez. Olay kesitleri benzersiz olay sayısı değildir, canlı trafik haritası değildir. Yol kapanması bildirilen aday seçilemez veya son kontrol tamamlanmaz. Yol açıklığı/müsaitlik garantisi değildir.
5. Son planı doğrula. Kullanıcı ziyaretleri ve optimizasyonun hesapladığı şarj, ek bekleme ve durak işlem süreleri sıralı gerçek yol noktalarına bağlanır. Teknik geçiş noktalarına mola eklenmez. İlk istek gerçek duraklar + varsa zorunlu keşif; yalnız geometrik uyuşmazlıkta mevcut koridor sabitleme. Yol kapanması, kota veya servis hatası durumunda başka yola sessiz geçiş yapılmaz.
6. Hesaplanan nihai mola programı ile gönderilen programın azami birikimli farkı 5 dk veya altında ve servis etap saatleri uyumlu ise zamanlama uyumlu gösterilir. Değilse zamanlama yaklaşık; kullanıcı yeni son doğrulama başlatabilir, otomatik döngü yoktur. Dinamik hava ve SOC tahmini yine TOSUN'da yapılır.

## Hesaplama ve kaynaklar

Resmi kaynak: [Orbis v3 Calculate Route](https://docs.tomtom.com/routing-api/documentation/tomtom-orbis-maps/v3/calculate-route). `traffic=historical` tipik saat/gün süreleri ve uzun süreli kapanmaları; `traffic=live` ayrıca güncel yoğunluk ve kısa süreli kapanmaları dikkate alır. Gelecekteki canlı trafik, servis tahminidir. `departureDateTime`, `legs[].routeStop.pauseDurationInSeconds` ve `routes.sections.traffic` sözleşmesi kullanılır. Her etapta gerçek sürüş süresi toplanır. Servisin gecikme değeri sürüş süresine tekrar eklenmez, TOSUN mola/şarj sürelerini bir kez ekler. Servis toplamı ve etap saatleri kontrol edilir. Örnek: 90 dk trafik dahil sürüş (12 dk bildirilen gecikme), 20 dk şarj ve 10 dk ziyaret → 120 dk (diğer işlem süreleri hariç), 132 dk değil. Servisin rota saatleri, kendisine iletilen program içindir; nihai TOSUN tahmini yeniden hesaplanan programa dayanır. Trafikte hareketsiz kalmanın yardımcı enerji etkisi ayrı fiziksel model değildir; modelin süre/hız girdileri değişir. Karışık sağlayıcı süreleri ortak hızlı rota lideri olarak değerlendirilmez.

## Güncellik, kota ve veri güvenliği

- Oturum içi rota yeniden kullanım sınırları: canlı 5 dk, tarihsel/şimdi 15 dk, tarihsel/planlanan hareket 60 dk. Bunlar servis lisansı veya trafik tazeliği garantisi değil, yerel üst sınırdır. Eski tahmin etiketlenir. Mod/hareket zamanı/ara durak programı değişirse eski yol yeniden kullanılmaz. Otomatik ağ sorgusu/polling yoktur; kullanıcı planı veya son kontrolü yeniler.
- Varsayılan kota son 24 saatte 100, son 30 UTC gününde 2.000 istek. Bu cihazdaki koruma, gerçek hesap kotası/ücret garantisi değildir. Anahtar varsayılan olarak açık oturumda; v0.26.5 ile isteğe bağlı tarayıcıda saklanabilir. Firebase/JSON/rota arşivine yazılmaz. Pilot lisans sınırları aynen korunur: TomTom geometrisi, kalıcı rota arşivi, GEZ, GPX/GeoJSON ve harici navigasyon aktarımı kapalı. OSRM/HeiGIT davranışı korunur. Canlı trafik katmanı ve TomTom arama v0.26.3c konusu.

## Kabul

- Ankara–Sivrihisar: aynı başlangıç/varış/SOC girdileriyle tarihsel ve canlı modu ayrı çalıştırın. Sorgu zamanını, süreye dahil gecikmeyi ve servis saatini inceleyin; aynı yol sonucu da geçerlidir.
- Aynı güzergâhı farklı planlanan hareket saatiyle hesaplayın. Eski planın temizlendiğini, değiştirme anında otomatik istek gönderilmediğini kontrol edin.
- %65 hareket, %50 hedef varış; bir DC durağı gerektiğinde son doğrulama. Gönderilen mola süresi, etap saatleri, tahmini varış ve SOC kontrolü. Zamanlama yaklaşık ise yeniden son kontrol seçeneğini deneyin.
- Ankara–Aydın çoklu durak: ziyaret molası ve şarj süresini kontrol edin. Üç sağlayıcı karşılaştırmasındaki farklı süre temellerine dikkat edin. Gerçek trafik olayları her zaman bulunmayabilir.
- OSRM/HeiGIT'e geçin, normal doğrulama ve GEZ aktarımı; DEM kayıtları ve tüketim analizlerini kontrol edin.
- Otomatik test: `node --test tests/*.test.js`, `python tools/test-tomtom-traffic-browser.py`. Sentetik servis yanıtları, gerçek uygulama kodu ve Worker; canlı TomTom trafiği/hesabı, Safari ve gerçek trafik kapanmaları bu ortamda doğrulanmadı.
