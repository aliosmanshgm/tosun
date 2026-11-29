# TOSUN v0.20.0 – Bireysel Lastik ve Konum Takibi

Bu modül, **son onaylanan TOSUN v0.19.0** projesi üzerine eklenmiştir. Eski lastik setleri, set bazlı takma/sökme, otel ve konuma göre ölçüm kayıtları **değişmeden saklanır**. Yeni fiziksel lastik kayıtları bunların yerine otomatik geçmez.

## İlk kullanım (önerilen sıra)

1. **Lastikler & Lastik Oteli** menüsündeki mevcut setleri kontrol edin. Yoksa lastik seti oluşturun.
2. Yeni **Tek Tek Lastik & Konum Takibi → Fiziksel Lastik Ekle / Düzenle** bölümünde seti seçip **Eksik Lastikleri Oluştur** düğmesine basın. Bir setin `adet` değerine göre eksik lastikler ayrı kimliklerle açılır.
3. Her lastiği düzenleyerek farklı ayırt edici etiketini, varsa DOT hafta/yılını ve seri/işaretini girin. Setin DOT değeri **otomatik bireysel DOT ölçümü sayılmaz**. Belge üzerinden doğrulamadığınız kodları girmeyin.
4. **Araç Üzerindeki Konumlar / Rotasyon** bölümünden ilk gerçek konum kaydınızı girin: tarih, aracın o tarihteki kilometresi ve dört tekerin konumu (ön sol, ön sağ, arka sol, arka sağ). Daha önce yapılan kullanım için bireysel kilometre uydurulmaz.
5. Rotasyon, tek lastik değişimi veya sökme yaptığınızda **yeni bir konum kaydı** oluşturun. Mevcut konumlar otomatik ön-doldurulur. Değişen konumu seçin veya boş bırakın; yanlış tarih/km girerseniz kayıt reddedilir. “Ön ↔ Arka” düğmesi yalnızca seçenekleri değiştirir; lastik ebadı, yön ve üretici gerekliliklerine uygunluğu sizin kontrol etmeniz gerekir.
6. **Lastik Bazında Ölçüm** bölümünden diş derinliği ve/veya basınç kaydedin. Konum değişse bile bu ölçüm aynı fiziksel lastiğe bağlı kalır.

## Bireysel kullanım km hesabı

Sistem bir konum kaydı ile sonraki konum kaydı arasında, **ilk kayıt anında o konumda bulunan lastiklerin** araç kilometre farkını toplar. Son geçerli konum kaydında takılı görünen lastikler için güncel araç km bilgisinden hesap yapılır. Sökülen lastik kilometre biriktirmeyi bırakır; yeniden takılırsa tekrar devam eder.

Örnek: 40.000 km’de takılan dört lastik, 46.000 km’de rotasyona girdi. Bir lastik 49.000 km’de söküldü; diğer üçü devam etti. Eski lastik 9.000 km’de kalır; 49.000 km’de yeni takılan lastik sıfırdan başlar. Şarj, bakım veya eski set kilometrisi burada çift sayılmaz.

**Dikkat:** Bu değerler araç km kayıtları ile konum girişlerinizin doğruluğuna bağlıdır. Lastik değişimlerini sisteme geç işlemişseniz geçmişe ilişkin hesap kesinliği azalır. Yeni konum kaydından önceki yılların eski set kilometreleri bireysel lastiklere dağıtılmaz.

## DOT / diş derinliği / hatırlatmalar

- Her lastiğin DOT uyarısı **kendi DOT** bilgisine dayanır. Bireysel veriler tüm set için tamamlanmadıysa eski set düzeyi uyarılar da geçiş süresince görünebilir.
- Her lastiğin en son diş derinliği ölçümü, onun için uyarı üretir. Eski konum ölçümleri geriye dönük olarak fiziksel lastiğe eşlenmez; hangi lastiğin hangi konumda olduğu kesin değilse bu bilinemez.
- Uyarılar **Hatırlatmalar / Akıllı Görev Merkezi** içinde görünür; ilgili fiziksel lastik formuna doğrudan gidilebilir.
- DOT yaşı veya diş eşiği bir **kontrol hatırlatmasıdır**, otomatik bir hukuki uygunluk ya da kesin değiştirme kararı değildir.

## Eski kayıtlar ve belgeler

- `tires.sets`, `events`, `hotels`, `measurements`, `services` aynen korunur.
- Yeni alanlar: `tires.units`, `tires.positions`, `tires.unitMeasurements`.
- Belgeler menüsünde **Fiziksel lastik** eşleştirmesi yapılabilir; set, otel ve servis bağlantıları da korunur.
- Eski set kullanım kilometresi ile yeni fiziksel lastik kilometresi toplanmaz.
- Sonradan yanlışlıkla kayıt silinmesini önlemek için konum ya da ölçüm geçmişi olan bireysel lastiğin silinmesi engellenir. Bunun yerine araçtan söküp **Elden çıkarıldı** durumunu kullanın.

## Güvenli güncelleme

GitHub'a yüklemeden önce **JSON yedeğinizi indirin**. ZIP'teki `tire-units-model.js`, `tire-units-ui.js` dahil tüm dosyaları yükleyin. Firebase tek kullanıcı güvenlik kuralları değişmez. Cihazlarınızda farklı sürümleri aynı anda kullanmayın. Uygulamanın v0.18.1'den gelen güvenli senkronizasyon ve çakışma ekranı korunur.

Yerel hesaplama ve mobil arayüz testleri yapılmıştır. Gerçek Firebase oturumu ve fiziksel iPhone Safari ile uçtan uca test ayrıca gereklidir.
