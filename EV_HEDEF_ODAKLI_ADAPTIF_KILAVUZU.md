# v0.26.3f — Hedef Odaklı Adaptif EV Yolculuk Optimizasyonu

## Kullanım

- Standart veya gelişmiş yolculuk ekranında varış SOC hedefini girin. Varsayılan tolerans ±5 yüzde puandır (0–10 arası ayarlanabilir); örneğin %45 hedefte alt sınır %40, rezerv daha yüksekse rezervdir. Hedefin üzerindeki SOC tek başına ret sebebi değildir. Tam hedef önceliklidir.
- Hedef odaklı adaptif yol varsayılan olarak açıktır. Kapatarak önceki sıkı güzergâh sabitleme davranışını kullanabilirsiniz.
- Otomatik arama koridoru varsayılan olarak 0,5/1/2/3/5/10/20 km (adaptif kapalıysa 10 km'ye kadar); sabit koridor tercihi korunur. Koridor kuş uçuşu aday uzaklığıdır, ilave sürüş mesafesi değildir. Kullanıcının belirlediği azami toplam ilave yol sınırı kaldırılmaz.
- Rotayı planlayın ve Son planı doğrula düğmesine basın. Gerçek şarj durağı sırası, koordinat eşleme, sağlayıcı ve zorunlu keşif noktaları kontrol edilir. İlk gerçek duraklı yol geometrisi seçili ana yoldan farklı olsa bile adaptif modda enerji hesabına alınabilir. Bu, sıkı geometri kilidinin geçtiği anlamına gelmez.
- Gerçek yolun rakım ve enerji hesabı yapılır. Dinamik modda saatlik hava tahminleri ile şarj hedefi ve süre tekrar hesaplanır. Şarj üst sınırı, rezerv, zorunlu durak ve sabit süre/hedef politikaları korunur. Yalnız nihai varışta tolerans uygulanır.
- İlk aday başarısızsa, gerçek sapma tahminden belirgin yüksekse veya tam hedefe erişilemiyorsa alternatif şarj dizileri incelenir. Bir doğrulamada en fazla 5 farklı yol adayı, 2 yerel yeniden optimizasyon; bunlar API istek sayısı değildir. Otomatik koridorda yeniden arama 20 km'ye kadar genişleyebilir. Yeniden arama önceki adayların bazı otomatik duraklarını dışlayabilir; zorunlu duraklar dışlanmaz. Optimizasyon mevcut aday kümesiyle sınırlıdır; küresel optimum garantisi yoktur.
- Doğrulanan adaylar arasından önce tam hedefi karşılayanlar, sonra seçilen stratejiye (en hızlı, en az durak, en ekonomik, dengeli) göre seçim yapılır. Ürün erişimi, kota, ağ veya hava/rakım servisinin başarısızlığı durumunda sınırsız tekrar yoktur. Doğrulamayı iptal edebilirsiniz.
- Teknik ayrıntılarda adayların mesafesi, SOC ve başarısızlık gerekçesi görünür. Doğrulanmış uygun aday yoksa navigasyon kapalı kalır. TomTom pilot arşiv ve navigasyon aktarımı için önceki sınırlamalar sürer.

## Kabul testi

1. Ankara–Sivrihisar; hareket %54, varış hedefi %45, tolerans 5; HeiGIT seçin. Otomatik koridor, adaptif yol açık, kullanıcıya ait ilave yol sınırını kontrol edin.
2. İlk planı hesaplayın ve son yol/hava kontrolünü başlatın. Gerçek 152 km civarı yol gelirse yalnız ana güzergâhtan farklı olduğu için reddedilmemeli; gerçek SOC, mesafe, enerji ve şarj süreleri hesaplanmalı. Mesafe ve istasyon canlı servis yanıtına bağlıdır.
3. Tam hedef mümkün değilse yalnız %40 ve üzeri, rezervi koruyan bir plan kabul edilmeli. %50 üzeri güvenli varış ret sebebi olmamalı.
4. Azami ilave mesafeyi örneğin 5 km yapın; sınırı aşan aday kabul edilmemeli; varsa başka aday denenmeli. Uygun aday yoksa navigasyon kapalı olmalı.
5. Adaptif yolu kapatıp önceki sıkı rota kilidinin davranışını kontrol edin. Zorunlu ara durakları ve sabit şarj hedefini değiştirmediğini kontrol edin.
6. OSRM ve TomTom Orbis ile karşılaştırın; bağımsız TomTom EV kartının mevcut çalışma biçimi korunmuştur. TomTom pilot aktarım kısıtları sürer.

## Test ve sınırlar

84 Node.js testi başarılı (79 mevcut, 5 yeni). Yeni testlerde 140,6 → 152,63 km sentetik rota, gerçek yol üzerinden SOC hesabı, şarj artışı, rezerv ve mesafe sınırı, hedef toleransı, dinamik meteoroloji ve geniş koridor test edilmiştir. Bu canlı Ankara–Sivrihisar API yanıtının tekrar oynatılması değildir. Tarayıcı kabul testi ortamda zaman aşımı nedeniyle tamamlanamamıştır. Canlı API ve gerçek harita testi gereklidir. İstasyona özel bağımsız giriş/çıkış ölçümü, tüm alternatif yol ağının taranması ve kesin global optimum bu sürümde yoktur; gerçek duraklı tam yol sorgusu ve sınırlı aday araması vardır. Model tahminleri istasyon müsaitliği veya gerçek araç menzili garantisi değildir.
