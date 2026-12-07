# v0.26.3e — Güzergâh Doğrulama ve EV Plan Karşılaştırması

## Değişiklikler
- Gerçek durak sorgusu sonrası geometrik uyuşmazlıkta, kota ve iptal kuralları içinde iki farklı sabitleme denemesine izin verilir. Önceden ilk teknik denemenin başarısızlığında döngü erken sonlanabiliyordu. Aynı sorgu tekrarlanmaz; geometrik olmayan doğrulama hataları için yeni teknik sorgu yapılmaz.
- TomTom Orbis sabitleme aralıklarında sıralı çift yönlü eşleşme kontrolü uygulanır. Mevcut mesafe, sapma, snap ve yerel DC toleransları gevşetilmedi. Tanı çıktısında geometri uzunluk farkı ayrı gösterilir. %100 koridor kapsaması, aynı yolculuk sırası veya uzunluğu demek değildir.
- Bağımsız EV planı, seçili TOSUN planıyla mesafe, sürüş, şarj, toplam süre, varış SOC ve durak sayısında karşılaştırılır. Başarısız TOSUN kontrolü halinde ön plan değerleri nihai sonuç değildir. Eksik değerler çizgi ile gösterilir.
- Geçerli, bağlantılı ve uç noktaları uyumlu TomTom EV geometrisi haritada mor kesikli çizgi; şarj önerileri mor noktalar olarak gösterilebilir. Aktif TOSUN rotası değişmez. Geometri eksik/uyumsuzsa harita ve aktarım devre dışı kalır. Sonuç oturumluk, 15 dakika sonra temizlenir.
- EPDK aday eşleştirme: mevcut resmi, planlamaya uygun CCS kayıtları ve seçili güç/marka filtreleri kullanılır. 150 m içinde tek aday, normalize edilmiş istasyon adı veya işletmeci eşitliği aranır. Bu bir aday eşleşmesidir; canlı erişim/müsaitlik teyidi değildir. Çoklu adayda otomatik aktarım yoktur.
- Açık onayla yalnız başlangıç/varış yolculuğunda tüm eşleşen istasyonlar zorunlu durak taslağına aktarılır. TomTom EV çizgisi, SOC ve şarj hedefleri aktif plana aktarılmaz; seçili yol sağlayıcısıyla yeni rota, rakım, enerji, şarj ve nihai yol/hava kontrolü gerekir. Eski plan geçersiz olur. Ara duraklı planlar bu aktarımda desteklenmez. Önceki arşiv/navigasyon sınırlamaları korunur.

## Ankara–Sivrihisar kabul senaryosu
1. Önceki başlangıç/varış, araç SOC, hedef SOC ve sağlayıcıları aynen seçin. İlk alternatiflerden TomTom Orbis rotasını seçin.
2. TOSUN planını hesaplayın; son yol/hava kontrolünü başlatın. Başarısızlıkta doğrudan sorgu ve iki ayrı sabitleme denemesinin (farklı sorgular mevcutsa) tanısını inceleyin. Başarı zorunlu değildir; gerçek sapma varsa reddedilmelidir.
3. Bağımsız TomTom EV sorgusu yapın. Karşılaştırmada iki planın değerlerini ve TOSUN doğrulama durumunu kontrol edin.
4. Mor EV çizgisini açın. Önceki kırmızı reddedilen rota ve turkuaz TOSUN çizgisiyle ilişkisini inceleyin. Mor şarj noktası ile EPDK adayını karşılaştırın.
5. Aksa Şarj tek güvenilir EPDK adayıysa ve koşullar uygunsa açık onayla durak taslağına aktarın. Yeniden planlayın; nihai yol/hava ve SOC kontrolünü tamamlayın. Eşleşme yoksa EPDK durağını elle seçin.
6. SOC, uç nokta, anahtar değişikliğinde ve süre dolduğunda dış sonuçların temizlendiğini doğrulayın.

## Test sınırı
79 Node.js testi başarılı; bunlara tekrarlanan koridor ve 10 km üzeri ilave geometriyi reddeden sentetik senaryo dahildir. Ankara–Sivrihisar gerçek TomTom yanıtı elde olmadığı için gerçek rota tekrarı, canlı API, tarayıcı/WebGL ve lisans koşulları doğrulanmadı. EV geometrisini doğrudan TOSUN rota sağlayıcısı olarak kullanmak veya ara duraklı EV planını otomatik içe almak bu sürümde yapılmamıştır.
