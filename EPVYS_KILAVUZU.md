> v0.22.1b güncellemesi: Firebase eşitleme ve toplu kabul için `EPVYS_BULUT_KILAVUZU.md` dosyası geçerlidir; aşağıdaki cihaz bazlı saklama açıklamaları önceki sürüme aittir.

# TOSUN v0.22.1a — EPDK EPVYS Excel entegrasyonu

Akıllı EV Rota Planlayıcı > EPDK EPVYS · Excel istasyon veritabanı. Birden çok XLS (EPVYS BIFF8) veya XLSX dosyası seçin, Excel raporlarını aktar düğmesine basın. Dosyalar cihazda okunur; sunucuya gönderilmez. Yeni IndexedDB deposu, Firebase ve eski istasyon önbelleklerinden bağımsızdır. Tarayıcı verileri temizlenirse silinir; JSON dışa aktarımı arşiv amaçlıdır (bu sürümde JSON geri yükleme yoktur). Araç JSON yedeğine dahil değildir.

Kısmi raporlar kayıt ekler/günceller; eksik kayıtları silmez. Yalnızca aynı tarih ve filtre kapsamındaki tüm sayfalar tek seferde seçilmişse tam kapsam kutusunu işaretleyin ve ekrandaki güncel toplam sayıyı girin. Benzersiz istasyon sayısı eşleşmezse aktarım reddedilir. Tam kapsamda görünmeyen eski kayıtlar saklanır, rota adaylarından çıkarılır; bu kapanmış istasyon olduğu anlamına gelmez. Başka kapsamda tam rapor olarak işaretlemeyin. Çelişkili tekrarlar reddedilir. Ad, marka, işletmeci veya adres değişirse eski koordinat onayı kaldırılır.

İl adresin son / bölümünden tahmin edilir; kesin idari alan değildir. Soket ve minimum güç filtresi aynı sokete uygulanır. OCM önbelleğindeki adaylar ad/marka/adres puanıyla sıralanır; puan güven yüzdesi değildir. Her öneriyi doğrulamadan onaylamayın. Manuel koordinat girebilirsiniz. Yalnızca onaylı halka açık kayıtlar rota adaylarına katılır. Güç en yüksek raporlanan soket gücüdür; gerçek şarj gücü ve müsaitlik bilinmez. OCM eşleştirmesi OCM veri kaynağını değiştirmez. OCM ile eşleştirilen tekil OCM rota adayı yerine EPVYS soket bilgisi kullanılır; diğer kaynaklar korunur.

## Yardımcı araç (isteğe bağlı)
Windows PowerShell: `py -m pip install playwright`, `py -m playwright install chromium`, ardından `py tools/epvys_collect.py`. Normal EPVYS ekranı açılır. Sorgula, 500 kayıt, Raporla ve sonraki sayfa işlemlerini elle yapın. İndirilen dosyalar tarihli klasöre sıralı kaydedilir. Otomatik sayfalama henüz doğrulanmadı ve etkin değil. EPDK kota/kullanım koşullarını aşmaya çalışmayın. Bu araç canlı EPVYS üzerinde test edilmemiştir; doğrudan tarayıcıdan indirilen raporlar da yeterlidir.

## Test
`node --test tests/*.test.js`; gerçek örnekle: `EPDK_XLS=/path/to/sarjIstasyonlari.xls node tests/epdk-registry.test.js` (PowerShell: `$env:EPDK_XLS='C:\...\sarjIstasyonlari.xls'`). Gerçek örnekte 500 istasyon, 1024 soket, 428 AC ve 128 DC içeren istasyon doğrulandı. XLS okuyucu BIFF8 rapor formatına özeldir; XLSX okuyucu modern tarayıcının DecompressionStream desteğini kullanır; genel amaçlı Excel düzenleyici değildir.
