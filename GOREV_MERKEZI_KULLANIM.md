# TOSUN v0.19.0 – Akıllı Görev Merkezi

Bu sürüm, **TOSUN v0.18.1 Veri Güvenliği** paketini baz alır. Yeni `tasks` verisi, mevcut bakım, muayene, servis, lastik, sigorta ve garanti kayıtlarını değiştirmeden eklenir.

## Kullanım

1. Genel → **Akıllı Görev Merkezi** bölümünü açın. Dashboard üstündeki *Akıllı Görev Merkezi* kartı da en önemli üç kaydı gösterir.
2. **Açık ve yakın**, **Acil / yaklaşan**, **Ertelenen**, **Tamamlanan** ve **Tümü** filtreleriyle kayıtları listeleyin. Alan seçimi ve arama da vardır.
3. Otomatik kayıtlarda **İlgili menüye git / Kaydı aç** ile esas servis dosyasına, poliçeye, lastik kaydına veya ilgili menüye geçebilirsiniz.
4. **Hatırlatmayı kapat** yalnızca bildirim tercihinizi işaretler; periyodik bakım yapılmış, poliçe yenilenmiş, araç muayeneden geçmiş ya da servis sorunu çözülmüş sayılmaz. Bunu ilgili modülde ayrıca kaydedin. Kaynak tarihi değişirse otomatik hatırlatma yeniden açılır.
5. **Ertele** alanında 1/3/7/14/30 gün seçebilirsiniz. Erteleme, yasal veya teknik son tarihleri değiştirmez.
6. **Kişisel görev ekle / düzenle** bölümünden kendi notunuzu, tarih ve alanını girin. İsterseniz doğrudan bir mevcut servis dosyasına, bakım, poliçe veya lastik kaydına bağlayın.
7. **Takvim, erken uyarılar ve eski hatırlatma listesi** başlığı altında yakın dönem filtresini, kilometre erken uyarı eşiğini ve `.ics` takvim çıktısını kullanabilirsiniz.

## Görev kaynakları ve davranışları

- Periyodik bakım: hesaplanan sonraki tarih ve km sınırı.
- Araç muayenesi: ilk tarih veya son muayene raporundaki tarih; başarısız muayenenin tekrar takibi.
- Araç ve batarya garantisi: belgeye girilen tarih ve km koşulları; ek garanti ve teminatlar ayrı.
- Trafik sigortası ve kasko: güncel/sonraki poliçenin son tarihi.
- Servis süreçleri: açık takip görevleri, randevular, parça bekleme. Parça için beklenen tarih bilinmese de bekleyen iş kaybolmaz; başka işlemle ilişkilendirilmemiş açık servis dosyası ayrıca görünür.
- Lastikler: DOT inceleme tarihi, diş derinliği, mevsimsel kişisel kontrol uyarıları.
- Kişisel görevler: kullanıcı tarafından eklenen işler; başka kaydı otomatik güncellemez.

### Veri koruma

- Yeni alan: `tasks.manual[]`, `tasks.decisions[]`, `tasks.preferences`.
- Eski `t10xBatteryTracker_v22` verileri `v23` anahtarına kopyalanarak okunabilir. Bulut senkronizasyonu v0.18.1'deki güvenli sürüm karşılaştırma ve çatışma denetimiyle devam eder.
- Mevcut araç kayıtlarının kimlikleri ve ilişkileri otomatik olarak değiştirilmez. Otomatik görevler veri kaynağından yeniden hesaplanır. Kalıcı kaydedilen yalnızca kişisel görevler ve kapatma/erteleme tercihleridir.
- Eski kayıtları silmeyin. GitHub güncellemesinden önce Ayarlar → JSON Yedeği Al kullanın.

### Hatırlatma sınırları

- Uygulama kapalıyken kendi kendine e-posta veya push göndermez.
- `.ics` dosyası içeri aktarılınca takvim uygulaması bildirim verebilir. Daha sonraki değişiklikler takvimde otomatik senkronize olmaz; yeni ICS aktarımı gerekebilir. Daha önce eklenmiş takvim etkinlikleri kendiliğinden silinmez.
- Kişisel görevlerin tarihli olanları takvim çıktısına eklenir. Kapalı görevler yeni çıktıda yer almaz. Ertelenen kişisel görevler için erteleme tarihi kullanılır. Otomatik işlerde gerçek kaynak son tarihi korunur.
- Hukuki ve teknik sınırlar, uygulama hatırlatmasıyla değil, resmî belge ve kayıtlarla doğrulanmalıdır.

### İlk test önerisi

1. Dashboard'da **Araç Muayenesi 18.12.2026** gibi mevcut bir hatırlatmanın Görev Merkezi'ne geldiğini doğrulayın.
2. Bir kişisel görev ekleyin, erteleyin, tamamlayın ve yeniden açın.
3. Varsa açık bir servis dosyasına bağlı görevi **Kaydı aç** ile inceleyin.
4. Bilgisayarda yaptığınız küçük bir değişikliğin iPhone'da eşitlendiğini ve Firebase'de senkron durumunu doğrulayın.

**Not:** Yerel testlerde işlevler doğrulandı; gerçek Firebase hesabına ve fiziksel iPhone Safari'ye bağlanarak uçtan uca test burada yapılmadı.


> **v0.20.0:** Bireysel lastikler için DOT ve diş uyarıları Görev Merkezi’ne eklenmiştir; görev bağlantısı ilgili fiziksel lastiğe yönlendirir.
