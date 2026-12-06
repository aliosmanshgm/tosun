# TOSUN v0.26.0 — Bütünleşik Akıllı Araç Yönetim Merkezi

## Kapsam
Bu sürüm v0.26.0a–e geliştirmelerinin nihai konsolidasyonudur. Yeni veri tabanı veya ücretli servis yoktur. V4 tasarımındaki yedi ana kart, tarih/km bilgileri, menzil/SOH, giderler, varsayılan özel bilgi maskelemesi ve kişiselleştirilebilir kısayollar korunur.

| Bileşen | Kaynak / davranış |
|---|---|
| Dashboard ve menü | Mevcut V4, 28 ekran hedefi; masaüstü sol menü, mobil alt menü |
| Araç kimliği ve ekspertiz | Yapılandırılmış ruhsat, ayrı ekspertiz SOH geçmişi, özel alanların maskelenmesi |
| Araç dosyası ve belge merkezi | Kaynak kayıt ve belge referansı, MTV, yol yardım; mükerrer gider eklenmez |
| Araç geçmişi | Salt okunur tarih/km, plan-sınır ayrımı, kaynak belge, CSV |
| Uyarılar | Kategori bazlı gün/km, kritik kaynak uyarısının teyit veya erteleme sonrası korunması |
| Enerji ve maliyetler | Mevcut hesap motorları, şarj, tüketim, SOH, stres, lastikler, servis ve sahiplik giderleri |
| Seyahat | Mevcut OSRM/HeiGIT, EV karşılaştırma, sabitleme, GEZ manuel aktarım, yerel DEM ve EPDK yakın istasyon araması |

## Kararlı sürümdeki düzeltmeler

- Görünen uygulama, kayıt edilen yeni yolculuk anlık görüntüsünün sürümü ve navigasyon dışa aktarımının `appVersion` değeri 0.26.0 olarak eşitlendi. Kayıt şeması 25, dışa aktarım şemaları ve eski kayıtların sürüm bilgileri değişmedi. GEZ ilerleme imzası değişmedi.
- Eksik veya null sahiplik başlangıç SOC'si olan bir kayıt açıldığında eski bir geçiş kuralı güncel km/SOC değerlerini 33537/%76 ile değiştirebiliyordu. Bu kural kaldırıldı. Eksik başlangıç SOC'si null kalır; mevcut kaydedilmiş güncel değerler ve diğer ayarlar korunur. Ayarlar formu bilinmeyen başlangıç SOC'sini sıfıra çevirmeden kaydeder; form dışındaki ek ayar anahtarları korunur. Bu düzeltme geçmişte yanlış kaydedilmiş veriyi otomatik geri getirmez; yedek ve veri kontrolü gerekir.
- Araç dosyası ve belge dizini görünür değilken ayrıntılı liste DOM'u oluşturulmaz; ilgili ekran açıldığında mevcut kaynak verilerden tekrar hesaplanır. Zaman çizelgesi ve dosya modelinde önceden oluşturulan kaynak kayıt listesi yeniden kullanılır. Gerçek cihazda hız kazanımı ölçülmedi; bu optimizasyon kayıtları, filtreleri ve belge bağlarını değiştirmez.
- Ayarlar > Veri Güvenliği & Tutarlılık denetimi, şekli bozuk liste öğelerini bildirir ve güvenli şekilde devam eder. MTV dönem/gider tekrarları, bağlı vergi gideri eksikliği, yol yardım tarih/km çelişkileri, geçersiz kategori eşikleri, belge URL/ilişki/mükerrer referansları için ilave kontrol. Salt okunur; herhangi bir otomatik düzeltme/silme yapılmaz. Bağlantı denetimi söz dizimi ve kaynak kayıt ilişkisidir, Drive erişim yetkisi doğrulaması değildir.
- PWA statik kabuk önbelleği artık uygulama kapsamına ve sürüme bağlıdır. Yalnız listelenen statik dosyalar önbellekten sunulur. Başka uygulama önbellekleri, eski kapsamı belirsiz önbellekler ve yerel veri depoları silinmez. Yeni statik dosyalar tam kurulmadan yeni worker etkinleşmez. Eski kapsamı belirsiz cache'ler otomatik temizlenmez. Bir sürüm geçişinde açık oturum/düzenlemeleri kaydedip uygulamayı kapatıp yeniden açın; otomatik sayfa yenilemesi yoktur. Sonraki güncellemelerde worker sürümü de değiştirilmelidir.

## Kurulum
1. Ayarlar / veri menüsünden mevcut JSON yedeğini al. Firebase eşitleme durumunu kontrol et. Yerel DEM paketlerini ayrıca yedekte tut. JSON yedekleri özel kimlik ve belge referansları içerebilir.
2. **v0.26.0e yüklüyse küçük final fark ZIP'i**; **v0.25.0d veya v0.26.0a–d yüklüyse v0.26 serisi toplu fark ZIP'i** kullan. İki paketi birlikte yüklemek gerekmez. Daha eski kaynaklar önce v0.25.0d seviyesine getirilmeli. ZIP'lerdeki klasör yapısını koruyarak mevcut GitHub deposunun köküne çıkar ve aynı adlı dosyaların üzerine yaz. Önceki dosyaları topluca silme.
3. `firebase-config.js`, Firebase kuralları, mevcut kişisel kayıtlar ve depolama anahtarları paketlerle değiştirilmez. GitHub Pages dağıtımı tamamlandıktan sonra eski açık sekmeleri/PWA'yı kapatıp yeniden aç. İlk açılış eski sürümse uygulama tamamen kapatılıp yeniden açılabilir. Alt bilgi ve menüde **v0.26.0** doğrulanmalıdır. Site verilerini, localStorage veya IndexedDB'yi temizleme.
4. GitHub değişikliklerini geri alman gerekirse önceki commit'i revert et; eski sürümün worker'ı yeniden yüklenirken dikkatli ol. JSON geri yükleme ancak gerçekten veri düzeltmesi gerekiyorsa ve yedek doğrulandıktan sonra yapılmalı.

## Kabul kontrolü
- Dashboard'da yedi kart, tarih/km, doğru güncel km/SOC, SOH tarih/km ve maliyet kapsamı; kişisel kısayollar ve görünüm.
- Ruhsat/ekspertiz ve MTV/yol yardım kayıtları; maskeli kimlikler; arşiv bağlantıları; ilişki ve gider tutarlılığı.
- Ayarlar > Veri Güvenliği & Tutarlılık > Kayıtları Kontrol Et. Yeni uyarı varsa ilgili kaynak kaydı incele; otomatik veri değişikliği yapılmaz.
- Zaman çizelgesinde geçmiş ve plan, kaynak belge ve CSV; uyarı eşikleri, kritik kaynak uyarıları, kişisel görev ve takvim aktarımı.
- iPhone'da menüler, görünüm, konum izniyle yakın EPDK istasyonları, GEZ koordinat aktarımı. OSRM yerel DEM kapsamı ve mevcut raster/önbelleklerin korunması.
- Şarj, sürüş, SOC, SOH, maliyet ve yolculuk kayıtlarının eski yedekle karşılaştırılması; Firebase eşitleme ve Google Drive özel belge erişimi.

## Testler ve sınırlar
Otomatik testlerde gerçek kaynak modülleri, sentetik veriler, taklit kimlik/yerel depolama ve harici servis yanıtları kullanılır. `node --test tests/*.test.js`, `python tools/test-release-browser.py`, `tools/test-*-browser.py` ve `python tools/test-offline-dem-converter.py` ile doğrulama yapılabilir. Service worker kontrol akışı Node ortamında simüle edilir; canlı GitHub Pages ve iOS PWA güncelleme davranışı kabul testine tabidir. Canlı Firebase, Google Drive, EPDK, Open-Meteo/rota servisleri, Trumore ve gerçek iPhone testleri yapılmadı. Harita altlığı, yeni güzergâh ve hava verileri internet gerektirebilir; DEM gerçek paket verisi bu ZIP'e dahil değildir. Yakın istasyonlar kuş uçuşu mesafedir, canlı doluluk/erişim teyidi değildir. Otomatik arka plan push/e-posta bildirimi yoktur. Yeni gelişim kapsamı açılmadan önce gerçek cihaz kabulü önerilir.

### Bu paket için doğrulama sonucu

- 65 mevcut Node test dosyası + 1 yeni kararlı sürüm test dosyası: 66/66 başarılı.
- 17 önceki Chromium senaryosu + 1 yeni kararlı sürüm kabul senaryosu: 18/18 başarılı.
- Sentetik GeoTIFF dönüştürme testi: başarılı.
- 28 menü hedefi, 1605 benzersiz HTML kimliği ve 103 statik PWA kaynağı: doğrulandı.
- 320, 390, 430, 768, 1024, 1440 piksel genişliklerde tarayıcı yerleşimi: başarılı.

Chromium senaryoları (çıkış kodu 0):

- `test-alternative-ev-browser.py`
- `test-api-budget-browser.py`
- `test-dashboard-v26-browser.py`
- `test-elevation-browser.py`
- `test-map-summary-browser.py`
- `test-offline-dem-browser.py`
- `test-osrm-browser.py`
- `test-provider-management-browser.py`
- `test-release-browser.py`
- `test-road-alternatives-browser.py`
- `test-routing-provider-browser.py`
- `test-smart-alerts-browser.py`
- `test-smart-discovery-browser.py`
- `test-stop-wizard-browser.py`
- `test-terrain-efficiency-browser.py`
- `test-vehicle-file-browser.py`
- `test-vehicle-identity-nearby-browser.py`
- `test-vehicle-timeline-browser.py`
