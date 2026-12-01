# TOSUN v0.22.1f — Tesis bazlı OCM eşleştirmesi

## Kurulum
v0.22.1e üzerine ZIP içindeki dosyaları aynı dizinlere aktarın. Firebase yapılandırmasını veya tarayıcı site verilerini değiştirmeyin. Önce araç ve EPVYS JSON yedeklerini alın. Ctrl+F5 sonrası alt bilgide v0.22.1f yazısını kontrol edin.

## Kullanım
1. Akıllı EV Rota Planlayıcı > EPDK EPVYS bölümünde Firebase eşitlemesinin bitmesini bekleyin.
2. OCM cihaz kayıt sayısını kontrol edin. Sıfırsa Şarj istasyonu veri kaynağı bölümündeki Open Charge Map verisini al / yenile düğmesini kullanın (OCM kota/bekleme kuralları geçerlidir). Sıfır değilse yeniden indirmek gerekmiyor.
3. Mevcut kayıtları topluca kabul et / OCM A1-A2 eşleştir düğmesine basın. İşlem tüm aktif halka açık konumsuz kayıtları (ve A1'e yükseltilebilir A2 kayıtlarını) değerlendirir; liste filtreleri bu OCM toplu işlemine uygulanmaz. Onay penceresinde A1 ve A2 yeni kayıt sayılarını ayrı kontrol edin, kabul edin. Bu işlem HeiGIT isteği göndermez. OCM önbelleği yereldir.
4. Firebase aktarımı bitince toplam A2 sayısını kontrol edin. Konum filtresinden A2 tesis tahmini seçilerek bu kayıtlar ayrı listelenebilir. EPVYS JSON dışa aktarımı kaynak ve kalite alanlarını içerir.

## Kalite ve güvenlik
- A1: istasyon kimliği ve konum eşleşmesi adayı; bağımsız fiziksel doğrulama garantisi değildir. Mevcut güçlü HeiGIT sonuçları ayrı gösterilir.
- A2: aynı tesis adı, mahalle, sokak, bina numarası, ilçe ve il uyumu; farklı şarj işletmecisinin koordinatı referans olabilir. OCM istasyon kimliği birleştirilmez; EPDK soketleri, güç ve işletmeci korunur. Mor harita işareti ve açık uyarı; planningEligible=false. Gelecekteki otomatik durak optimizasyonu bu alanı kontrol etmelidir. A2 tahmini A1 ile yükseltilebilir; kullanıcı gerçek cihazı bağımsız doğruladıysa manuel koordinat kaydedebilir.
- B/C/D: önceki HeiGIT bina / yaklaşık / sonuç yok sınıfları korunur. Bunlar otomatik olarak onaylanmaz. Eski doğrulanmış konumlar değiştirilmez.
- A2 puanı: sokak 25, bina 20, ilçe 15, tesis adı benzerliği 15, mahalle 10, il 10, marka 5. Puan olasılık değildir. Adres, yön veya bina çelişkileri ve birbirinden 100 m'den uzak uygun tesis adayları otomatik atamayı engeller. A1 için aynı marka/işletmeci ve güçlü kimlik şartı da vardır. Aynı tesisin birden fazla ayrı istasyonu ortak A2 referansı kullanabilir; A1 mükerrer eşleştirme engeli korunur.
- Koordinat atfı, kalite, puan ve OCM referansı mevcut Firebase EPVYS snapshot yapısında korunur. Yeni API anahtarı, kural veya veri tabanı gerekmez. Önceki sorgu sonuçları ve kota sayacı değişmez.

## Doğrulama
Kullanıcının ekran görüntüsünden yeniden oluşturulan OCM örneği (Vega Subayevleri AVM, Otopriz) ve gerçek EPVYS ŞRJ/4036 kaydı: A2 95/100. HeiGIT ilçe sonucu C olarak kalır. Gerçek JSON 16.800 istasyon / 49.676 soket, gerçek XLS 500 istasyon / 1.024 soket; 18 Node test dosyası başarılı. Gerçek tam OCM önbelleği, canlı Firebase ve tarayıcı kabul testi bu ortamda doğrulanmadı. Gerçek eşleşme adedi ancak kullanıcının önbelleğinde görülebilir.
