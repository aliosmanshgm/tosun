> **v0.25.0c güncellemesi:** Yeni beş aşamalı iş akışı, alternatif rota ve GEZ bütünleşmesi için güncel [Bütünleşik Akıllı Yolculuk Asistanı kılavuzuna](EV_BUTUNLESIK_AKILLI_YOLCULUK_KILAVUZU.md) bakınız. Aşağıdaki bölüm v0.24.0 tarihsel kılavuzudur.

# TOSUN v0.24.0 — Bütünleşik Etkileşimli Akıllı Seyahat Planlayıcı

## Kurulum

Bu fark paketi **v0.24.0d** üzerine uygulanır. Önce uygulama içinden kişisel JSON yedeği alın. ZIP'i açıp dosyaları (tests/ alt dizini dahil) mevcut GitHub deposuna aynı yollarla aktarın. `firebase-config.js`, veritabanı kuralları, GitHub Actions, EPDK otomasyonu ve API anahtarlarını değiştirmeyin. Dağıtım tamamlanınca sayfayı yenileyin; eski PWA ekranı kalırsa uygulamayı kapatıp yeniden açın. Sürüm göstergesi v0.24.0 olmalıdır. Yeni JS modülleri `ev-journey-result-model.js` ve `ev-journey-result-ui.js`, service worker önbellek listesine dahildir.

## Kullanım

**Batarya & Şarj → Akıllı EV Seyahat Asistanı → Standart.**

1. Başlangıç, sıralı ara duraklar ve varışı seçin; hareket saati (şimdi veya belirtilen tarih/saat), SOC teyidi, varış hedefi ve sağlayıcı tercihlerini girin. Şablonlar artık Standart ekrandaki açılır bölümden de yönetilir. Şablon yükleme, hareket SOC ve güncel kişisel tercihlerin yeniden kontrol edilmesini gerektirir; eski hava veya ücret tahmini taşımaz.
2. **Rotamı oluştur / güncelle** ile mevcut otomatik zinciri çalıştırın. Hata ve iptal kontrolleri, önbellek süreleri ve kişisel model onayı önceki sürümlerle aynı kalır.
3. **Haritada mola ve şarj düzenle** ile etap seçip durak ekleyin, süre/SOC ve eş zamanlı veya ardışık yemek molası tercihlerini değiştirin. Taslak bitince değişiklikleri uygulayın; sonuç yeniden hesaplanır. Güzergâh değişmediyse oturum belleğindeki uygun rota ve saatlik tahminler kullanılabilir.
4. Sonuç ekranında strateji seçin ve süre dağılımını, zaman çizelgesini, SOC, rakım ve hava profillerini inceleyin. İlk plan, henüz gerçek şarjlı yol kontrolü değildir. **Son planı yol ve hava servisiyle kontrol et** düğmesi seçilen şarjlı güzergâhı yeniden doğrular. Dinamik kontrol başarısızsa rapor ve navigasyon temizlenir; koşulları değiştirip tekrar deneyin.
5. Toplam seyahat bütçesi bölümünü açın. Yol üzerindeki DC bedeli tarife verilerinden gelir; otoyol, köprü, feribot, otopark ve diğer giderleri elle ekleyin. Boş değer bilinmiyor, 0 ücretsiz/yok anlamına gelir. Bilinen kısmi toplam, tam toplam olarak gösterilmez. Ek giderleri her yeni rota veya plan değişikliğinde yeniden kontrol edin.
6. Başarılı dinamik kontrol ardından planı Google Maps'e aktarın veya yolculuk defterine kaydedin. Şarj gerektirmeyen plan mevcut ana rota ve enerji/hava model tahminidir; bu durum ayrıca belirtilir. Google Maps kendi yolunu hesaplar; ara noktaları ve tesis girişlerini kontrol edin. Yolculuk defteri, kayıt anındaki ölçütleri ve bütçeyi saklar; tarifelerin sonradan değişmesi geçmiş tahminleri değiştirmez.

## Sonuç ekranı nasıl okunur?

- **Zaman çizelgesi**: başlangıç, ziyaret/geçişler, otomatik ve zorunlu şarj durakları ve varış, hesaplanan seyahat sırasıyla gösterilir. Şarj bitişi ve istasyondan ayrılış SOC'si farklı olabilir. Yol kontrolünden sonra etap mesafe/süre/enerji değerleri gerçek servis geometrisinden hesaplanır. Aynı fiziksel istasyonun farklı geçişleri ayrı satırlardır.
- **Süre dağılımı**: sürüş, net DC şarj, şarj işlemleri ve ziyaret/ek bekleme ayrı bileşenlerdir. Eş zamanlı faaliyetler çift sayılmaz. Toplam süre motorun çıktısıdır; bileşenler tutarsızsa dağılım çubuğu gizlenir ve uyarı çıkar.
- **SOC profili**: duraklarda hesaplanan varış, şarj bitiş ve ayrılış değerleri, rezerv eşiğiyle birlikte çizilir. Duraklar arası kesik bağlantı temsili olup anlık batarya ölçümü veya her kilometredeki SOC tahmini değildir. Ön planda eksen ilk rotanın km'sidir; toplam mesafe otomatik şarj sapmalarını da içerebilir. Doğrulama sonrasında eksen duraklı yol mesafesine geçer.
- **Rakım**: mevcut hesaplama profilinden toplam tırmanış/iniş ve yol rakımları. Grafikte en çok 200 örnek; aralıkların minimum/maksimum değerleri ve uç noktaları korunur. Grafik örneklemesi enerji hesabının girdilerini değiştirmez.
- **Meteoroloji**: sıcaklık grafiği, konum örneklerinin geçiş saati, rüzgâr hızı/yönü, yağış. Dinamik kontrol tamamlandıysa yeni geçişler ve ilk saatler gösterilir. Yalnız yol kontrolünde ilk rota hava verileri ayrı eksende, eski örnek olarak etiketlenir. Eksik veri sıfır sayılmaz. Saatler Europe/Istanbul saat dilimindedir.
- **Tarifeler**: her DC durakta enerji ve bedel; yedek/manuel fiyat, eski teyit ve saat değişimi varsa uyarı. Kayıtlı fiyatlar canlı doluluk veya canlı fiyat garantisi değildir.
- **Gelişmiş mod**: mevcut bütün ayrıntılı ayarlar korunur. Şablon ve bütçe alanları aynı DOM kontrollerini kullanır; iki ayrı veri kopyası yoktur.

## Teknik sınırlar

Yeni rapor ağ isteği başlatmaz, yalnızca seçili plan ve mevcut profil verisini kullanır. Aynı plan/veri için grafikler yeniden oluşturulmaz. Bu sürüm enerji, DC güç eğrisi, optimizasyon, yol/meteoroloji ve EPDK motorlarını yeniden yazmaz. Model tahminleri gerçek tüketim, doluluk, trafik, hava ve tesis erişimini garanti etmez. Yol doğrulamasında güncellenen istasyon sırası sabit kalır; ekonomik sıralama mutlak optimum değildir. Otoyol ücretleri otomatik sorgulanmaz. HGM/alternatif yol sağlayıcısı entegrasyonu beklemededir.

## Test kapsamı

40 JavaScript test dosyası başarılı (gerçek kayıtlı EPDK veri dosyasıyla ilgili regresyonlar dahil). 1440 ve 390 piksel Chromium testlerinde gerçek optimizasyon, enerji, dinamik meteoroloji, tarife/bütçe ve yolculuk kaydı kodları; taklit rota/enerji servis arayüzleri, meteoroloji yanıtları, Worker taşıma katmanı ve veri deposu kullanıldı. Seçili strateji, şablon kaydı, modlar arası tekil bütçe kontrolleri, grafikler, kayıt anındaki kısmi bütçe ve başarısız doğrulama kontrol edildi. Canlı Firebase, HeiGIT, Open-Meteo, Google Maps, gerçek MapLibre/WebGL ve iPhone performansı bu çalışmada doğrulanmadı.

Kullanıcı kabulü için `TOSUN_KABUL_TESTI_v0240.md` ve önceki modüllerin ayrıntılı kılavuzlarını kullanın.
