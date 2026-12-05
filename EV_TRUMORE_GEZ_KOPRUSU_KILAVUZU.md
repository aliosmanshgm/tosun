> **c5-r1 notu (güncel yöntem):** Gerçek iPhone testinde iki paylaşım yolu da Trumore’u açtı ancak GEZ hedefi açılmadı; koordinatı elle yapıştırmak çalıştı. Aşağıdaki c5 açıklaması tarihsel kayıttır. Yeni varsayılan akış ve yerel teyit kaydı için [GEZ Manuel Aktarım kılavuzuna](EV_GEZ_MANUEL_AKTARIM_KILAVUZU.md) bakın.

# TOSUN v0.25.0c5 — Trumore GEZ Yolculuk Köprüsü

## Kapsam ve kurulum

v0.25.0c4-r2 üzerine fark güncellemesidir. Araç verilerinin JSON yedeğini alın, paketi depo köküne klasör yapısıyla yükleyin; alt bilgi v0.25.0c5 olmalıdır. Site verilerini silmeyin. Firebase, araç veri şeması, doğrulama kuralları, rakım önbelleği ve API kota anahtarları değiştirilmedi.

Bu köprü **tek hedefli kullanıcı onaylı paylaşım** sağlar. Togg'un kamuya açık, belgelenmiş üçüncü taraf GEZ rota gönderim API'si bu araştırmada bulunmadı. Özel API, kimlik doğrulama, tahmini deep link veya toplu rota içe aktarımı uygulanmadı. Kullanıcı bildirimi 2 Şubat 2026 tarihli videoda iPhone Google Maps/WhatsApp konum paylaşımının Trumore ile çalıştığını belirtmektedir; TOSUN'dan doğrudan paylaşım ve araçta teslim henüz gerçek cihazda doğrulanmadı.

## Kullanım

1. Geçerli EV planını oluşturun ve gerekiyorsa nihai yol/hava kontrolünü tamamlayın. Başarısız, eski veya eksik plan aktarılmaz; mevcut aktarım uygunluğu korunur.
2. **Rotayı haritaya / araca aktar** panelini açın. Varsayılan olarak yalnız gerçek yolculuk noktaları seçilidir. Başlangıç, GEZ'e gönderilecek hedef sayılmaz. Kullanıcı tarafından belirlenen geçişler, molalar, gerçek DC durakları ve varış sıralıdır. İstenirse keşif veya tüm teknik geçişler aktarım kapsamından eklenebilir.
3. **Trumore GEZ · Yolculuk köprüsü** bölümünden hedefi seçin. Planlı DC güç, şarj süresi, hedef SOC ve varsa mola bilgisi TOSUN'da gösterilir, GEZ'e gönderilmez.
4. **Konumu GEZ için paylaş** düğmesi yalnız seçilen koordinatın Google Maps arama URL'sini işletim sisteminin paylaşım menüsüne verir. iPhone'da listeleniyorsa Trumore'u seçin; gerekiyorsa Trumore içindeki araç/hedef onayını tamamlayın. Menü açılması, paylaşım sonucunun dönmesi veya kopyalama teslim onayı değildir. Uygulama paylaşım hedefini kendisi seçemez.
5. Trumore yoksa **Google Maps'te konumu aç**; Google Maps uygulamasında konumu paylaşmayı ve Trumore'u seçmeyi deneyin. Alternatif olarak koordinatı veya bağlantıyı kopyalayın ve GEZ'de konumu elle arayın. Tarayıcı paylaşımı desteklemiyorsa, iptal edilmişse veya pano izni yoksa açık geri dönüş mesajı gösterilir; pano başarısızlığında seçilebilir metin sunulur. Bunların hiçbiri otomatik araca gönderim değildir.
6. Araç ekranında hedefin doğru olduğunu gördüğünüzde **Hedef araçta göründü**, park halindeyken durağı tamamladığınızda **Durağa ulaştım / tamamladım** seçeneğini kullanın. Sonraki tamamlanmamış hedef yalnız seçilir, paylaşım otomatik başlatılmaz. Teyit geri alınabilir. Gidiş/dönüşte aynı koordinata yapılan ayrı ziyaretler ayrı hedef sayılır. Aktarım kapsamı değişince ortak hedeflerin teyitleri korunur. Paneli kapatıp aynı aktif planla yeniden açınca teyitler korunur; sayfa yenilenirse, aktif/geçerli plan değişirse veya oturum kapanırsa sıfırlanır. Teyitler sadece sayfa belleğindedir, Firebase/LocalStorage'a yazılmaz.
7. Yedek DC bölümünden istasyonun **Yedek konumu GEZ için paylaş** düğmesini kullanabilirsiniz. Bu tekil hedef paylaşımıdır; istasyon planlı durağa dönüşmez, ilerleme sayaçları ve enerji hesabı değişmez. Gerçek erişim mesafesi, SOC yeterliliği, tarife ve müsaitlik doğrulanmamıştır. Şarj planını değiştirmek istiyorsanız yeni planı hesaplayıp doğrulayın.

Harici navigasyon kendi güzergâhını hesaplar. Teknik koordinatlar dahil edilse dahi yol birebir korunmayabilir. GEZ rota, SOC ve mola planını TOSUN'dan almış sayılmaz. Yola çıkmadan hedef/rota, batarya rezervi ve istasyonları kontrol edin; yalnız araç güvenli şekilde park halindeyken işlem yapın. TOSUN yeni yol/rakım/hava API isteği yapmaz; harici uygulamanın ağ ve veri kullanımından sorumlu değildir. Paylaşım yalnız açık kullanıcı eyleminde hedef koordinatı iletir; TOSUN hesap anahtarı veya araç kimliği göndermez.

## Test ve gerçek cihaz kabulü

- `node --test tests/*.test.js`: tekil WGS84 URL, enlem/boylam sırası, tekrar ziyaretler, kapsamlar, teyit/sıfırlama, geçersiz koordinat ve plan değişmezliği. 56 test dosyası.
- `python tools/test-road-alternatives-browser.py`: gerçek TOSUN planı/Worker ile Chromium; OSRM/HeiGIT/Open-Meteo ve işletim sistemi paylaşımı/pano taklit edildi. Tek hedef URL, iptal/desteklenmeyen paylaşım, pano, manuel teyit, paneli yeniden açma, yedek istasyon ve önceki güzergâh doğrulama senaryoları. Diğer tarayıcı paketleri ve gerçek iPhone/Trumore/araç teslimi bu sürümde çalıştırılmadı.
- Gerçek iPhone'da ilk test: doğrulanmış kısa bir rota; GEZ köprüsünde varış hedefini paylaşın. Trumore paylaşım menüsünde var mı? Varsa konum doğru mu, araçta görüntülendi mi? Yoksa Google Maps üzerinden paylaşım yolunu deneyin. Her iki yöntem de sonuç vermezse koordinatı elle girin. Sonraki testte planlı DC ve yedek DC hedefini ayrı gönderin. Başarı bildirimi ancak araç ekranında konum teyidi ile mümkündür.

## Başvuru kaynakları (5 Aralık 2026)

- Google Maps URLs: https://developers.google.com/maps/documentation/urls/get-started — belgelenmiş tekil konum arama URL'si, anahtar gerektirmez.
- MDN Web Share API: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share — HTTPS, kullanıcı hareketi ve tarayıcı/işletim sistemi desteği.
- Togg Trumore: https://www.togg.com.tr/trumore — platform açıklaması; üçüncü taraf aktarım API'si belgesi değildir.
- Kullanıcı deneyimi videosu (2 Şubat 2026): https://www.youtube.com/watch?v=OZNXwk50LGY — tekil konum paylaşımı hakkında kullanıcı bildirimi; resmi protokol veya TOSUN entegrasyonunun kanıtı değildir.
