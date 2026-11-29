# TOSUN v0.18.0 – Lastikler Modülü Kullanım Kılavuzu

## Yeni Lastik Seti

1. **Bakım & Servis > Lastikler & Lastik Oteli** menüsüne girin.
2. Marka, model, ebat, yazlık/kışlık/4 mevsim, adet ve takılı/depoda/elden çıkarıldı durumunu kaydedin.
3. Varsa alım tarihi, fiyat, satıcı, DOT hafta/yıl ve jant tipini ekleyin.
4. **Kilometre hesabının doğru olması için** seti taktırdığınız tarih ve kilometreyi ayrıca **Takma/Sökme Kaydı** bölümüne girin. Başlangıç km'si bilinmiyorsa tarih/mesafe uydurulmaz.

## Kullanım Kilometresi

- Her takma–sökme çifti için `sökme km - takma km` hesaplanır.
- Şu anda takılı olan set için `güncel araç km - son takma km` hesaplanır.
- Sökülmüş halde görünen ancak son sökme kaydı eksik olan sette ilave km hesaplanmaz; veri aralığı eksik bildirilir.
- Mevsimlik yer değişimi sırasında mutlaka eski set için **Söküldü**, yeni set için **Takıldı** kaydı girin.
- Aynı gün birden fazla lastik hareketi varsa km ve tarih sırasının tutarlı olmasına dikkat edin.

## Otel, Ölçümler ve Rot/Balans

- **Lastik Oteli:** tesisi, teslim/alış tarihini, fiş numarasını, ücretini ve lokasyon notunu girin.
- **Diş / Basınç:** dört konum için mümkün olan ölçümleri kaydedin; ölçüm bilinmeyen hücreleri boş bırakın. Yeni basınç kaydı önceki diş derinliğini silmez.
- **Rot / Balans / Rotasyon:** işlem türü, tarih, kilometre, ücret ve parça yön değişikliklerini yazın.

## Uyarılar

- DOT kontrol yaşı varsayılan **6 yıl**; bu bir **teknik değerlendirme hatırlatıcısıdır**, zorunlu veya kesin değiştirme tarihi değildir.
- Diş derinliği için varsayılan **yazlık 3 mm / kışlık 4 mm** kullanıcı uyarılarıdır; yürürlükteki bütün mevzuat veya üretici kriterlerinin yerine geçmez.
- Mevsim kontrolü varsayılan **1 Kasım** ve **15 Nisan**; bunlar yalnızca kişisel planlama tarihleri olup değiştirilebilir.
- 4 Ekim 2025 tarihli değişiklik uyarınca ulusal kış lastiği yükümlülüğünde belirlenen dönem, ilgili şehirlerarası taşımacılık araçlarında **15 Kasım–15 Nisan** olarak düzenlenmiştir. Hususi araç için bu modül otomatik hukuki yükümlülük oluşturmaz; yerel düzenlemeleri ayrıca değerlendirin.
- Yaklaşan tarihli uyarılar **Hatırlatmalar** menüsünde ve **.ics** takvim dışa aktarımında yer alır. Tarihi geçirmiş uyarılar uygulamada açık kalabilir; ICS çıktısı mevcut tasarım gereği sadece bugünkü/gelecek etkinlikleri içerir.

## Belge İlişkilendirmesi

- **Belgeler > Belge Ekle/Düzenle** alanında *Lastik seti*, *Lastik oteli* ve *Lastik işlemi* kayıtlarına Drive belgeleri bağlanabilir.
- Örneğin lastik faturası, otel teslim fişi, balans raporu vb. belge bağlantılarını kullanabilirsiniz.

## Veri güvenliği ve yükseltme

- Yalnızca kullanıcının verdiği **`tosun.zip` (v0.17.0)** baz alınmıştır.
- Firebase yolu, tek kullanıcılı erişim yapısı ve önceki kayıt grupları değiştirilmemiştir. Veri modeli `schemaVersion:22` ve `t10xBatteryTracker_v22` yerel anahtarını kullanır; v21 yedeği okunur.
- Güncellemeden **önce JSON yedeği alın**. Sitede eski dosyaların üzerine ZIP içindeki tüm dosyaları yükleyin. `tire-model.js`, `tire-ui.js` ve `assets/` klasörünü unutmayın.
- `assets/t10x-vehicle.jpg` yüklediğiniz fotoğraftır; dashboard fotoğrafı, giriş simgesi ve PWA ikonları ondan oluşturuldu.
- Yeni dosya yüklemesi sonrası uygulamayı tamamen yenileyin; gerçek Firebase ve iPhone Safari testini kendi hesabınızla yapın.

## Mevzuat kaynağı
- [4 Ekim 2025 tarihli Resmî Gazete, 33037 sayılı Tebliğ](https://www.resmigazete.gov.tr/eskiler/2025/10/20251004-3.htm)


> **v0.20.0:** Fiziksel lastik kimliği, rotasyon ve bireysel ölçümler için `LASTIKLER_V020_KULLANIM.md` dosyasına bakınız. Eski set kayıtları korunmuştur.
