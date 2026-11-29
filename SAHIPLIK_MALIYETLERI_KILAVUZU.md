# TOSUN v0.21.0 – Araç Sahiplik Maliyetleri

## Kapsam

**Genel → Sahiplik Maliyetleri** menüsü, TOSUN'da kaydettiğiniz harcamaları tek bir ekranda sunar. Mevcut kayıtları değiştirmez veya silmez. Dönem olarak tüm sahipliği ya da başlangıç–bitiş tarihlerini seçebilirsiniz. Kategori grafiği, ayların toplamı, yıllık tablo, ayrıntılı gider listesi ve CSV dışa aktarımı bulunur.

## Otomatik okunan kaynaklar

- Şarj kayıtları: **maliyet (TL)**; önceki sahip kaydı (`previous_owner`) hariç.
- Periyodik bakım: **cost**.
- Servis ziyaretleri: **paidCost** girilmişse sizin ödediğiniz tutar, yoksa **totalCost** (ödeme doğrulanmadı); ziyaret bedeli varsa bu ziyarete bağlı işlemler ve ilişkili bakım bedeli tekrar sayılmaz.
- Bağımsız, bedeli girilmiş servis müdahaleleri: **paid**, yoksa **cost**.
- Zorunlu trafik sigortası ve kasko: **paidAmount** girilmişse bu tutar, yoksa **premium**; ödeme tarihi yoksa poliçe başlangıcı kayıt tarihi olarak kullanılır. Eksik ödeme bilgisinin gerçek ödeme kanıtı olmadığı belirtilir.
- Garanti uzatması/ek teminat: **premium**, ödeme günü ayrıca kaydedilmediği için teminat başlangıç gününe yerleştirilir.
- Araç muayenesi: **fee**.
- Lastik seti ve tekil lastikler: alış fiyatı; aynı alıma ait olabilecek set/tekil tutarlar iki kez sayılmaz. Setten daha sonra (14 günü aşan farkla) alınan tekil lastikler ayrı harcama kabul edilir. Dönüş tarihleri kesin ödeme tarihleri olmayabilir.
- Lastik oteli: **fee**; teslim tarihi esas alınır.
- Lastik işlemleri: **cost**.

Otopark, yol/geçiş ücretleri, MTV, yıkama ve bağımsız aksesuar giderleri **Manuel Harcama Kaydı** bölümünden eklenebilir. Başka bir modülde kayıtlı bedeli manuel giriyorsanız **"Bu masraf başka kayıtta da var mı?"** alanından ilgili kaydı seçerek otomatik mükerrer toplamayı engelleyin.

## Tutar niteliği

- **Ödendiği bildirilen**: Kullanıcının ödediği/ödenen tutar alanına girdiği ya da şarj maliyeti olarak kaydettiği miktar. Banka veya makbuz doğrulaması yapılmaz.
- **Ödeme bilgisi eksik bedeller**: Prim, fatura, alış bedeli vb. Bu değerler masrafı gösterebilir ama ödemenin yapıldığını garanti etmez.
- **Toplam kaydedilen gider**: İki grubun nominal toplamı. Gerçek nakit çıkışı veya vergi belgesi sayılmaz.
- **Araç alım bedeli**: Manuel girilebilen ayrı bir sermaye kalemidir; rutin kullanım TL/km ve aylık gider toplamına eklenmez.

## Çifte sayımı kontrol etme

Önce servis ziyareti/işlem ve bakım bağlantıları ile lastik seti/tekil lastik kayıtları için otomatik çifte sayım koruması uygulanır. Başka ortak faturalar için **Maliyet Kayıtları ve Mükerrerlik Kontrolü → Hariç tut** işlemini kullanın. Bu tercih yalnızca maliyet raporunu etkiler; servis ya da poliçe kaydı silinmez.

Otomatik hariç tutulan bir tutarı, bunun gerçekten farklı bir ödeme olduğunu doğruladıysanız **Dahil et** ile bilinçli olarak hesaplamaya katabilirsiniz. Yanlış yaptığınız tercihleri tersine çevirebilirsiniz.

## TL/km hesabının sınırları

- **Tüm sahiplik**: Kayıtlı toplam gider / (güncel kilometre − sahiplik başlangıç kilometresi). Başlangıç tarihi Ayarlar'da boşsa tarihsel masrafların hangi sahiplik dönemine ait olduğu belirsiz olabilir; önce başlangıç tarihini girin.
- **Özel tarih aralığı**: Yalnızca iki farklı tarihte doğrulanmış kilometre gözlemi varsa hesaplanır. Kilometre gözlemleri arasında kalan **o tarih penceresindeki** harcamalar kullanılır; dönem dışı kilometre tahmin edilmez. Bu, tam takvim ayının/yılının kesin TL/km'si değil, kapsanan gözlem aralığının oranıdır.

Kredinin finansman maliyeti, değer kaybı, zaman değeri, fırsat maliyeti ve enflasyon hesabı henüz bulunmuyor. Bunları netleştirmeden toplam masrafı "araç sahipliğinin ekonomik maliyeti" diye yorumlamayın.

## Veri güvenliği

Yeni giderler `costs.manual`; maliyetten çıkarılan kayıtların anahtarları `costs.excluded`, otomatik çıkarılanların bilinçli olarak dahil edilenleri `costs.includedAuto` alanında tutulur. Yeni şema **v25**, önceki v24 verileri değiştirilmeden okunur. Önce JSON yedeği alıp tüm dosyaları GitHub Pages köküne yükleyin. Firebase güvenlik kuralı değişikliği gerekmez. Canlı Firebase/iPhone testi bu ortamda yapılamadı.
