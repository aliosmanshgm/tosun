# TOSUN v0.26.0d – Araç yaşam döngüsü ve zaman çizelgesi

## Kurulum
Mevcut v0.26.0c üzerine ZIP içeriğini depo köküne aktarın. Önce mevcut JSON yedeğini alın. Commit/Push sonrasında alt bilgide v0.26.0d sürümünü doğrulayın. Service worker yeni dosyaları önbelleğe alır. Tarayıcı verilerini / IndexedDB'yi silmeyin.

## Erişim
- Dashboard > Dijital araç dosyam > Zaman çizelgesi
- Aracım > Araç geçmişi / Zaman çizelgesi
- Dijital araç dosyam > Araç geçmişi
- Hızlı işlemler > Düzenle > Araç geçmişi (isteğe bağlı; mevcut kısayol düzeni korunur).

## Görünümler ve filtreler
Varsayılan Tarihli geçmiş: kaynakta tarihi bulunan ve bugünü aşmayan olaylar. Bu görünümdeki kayıt, işlemin bağımsız doğrulanması değildir. Plan / tarih ve km sınırı: kayıtlı planlar, gelecekteki olaylar, poliçe/garanti/bakım/muayene/MTV sınırları, randevular ve beklenen tarihler (geçmiş olsa bile gerçekleşen işlem sayılmaz). Tarihi eksik: takvim tarihi bulunmayan kayıtlar. Bütün kayıt türleri: bir arada, açık tür etiketleriyle. Tarih yoksa oluşturma tarihinden veya başka kayıttan tarih türetilmez. Eski kaynak URL'leri, kaynak olayın belge referansı olarak gösterilir; tarih uydurulmaz.

Kategori, sahiplik kapsamı, artan/azalan tarih, tarih ve km aralığı, arama ve belge referanslı olaylar filtreleri bulunur. Ayrıntılı filtreler açılır bölümde yer alır. Tarih / km aralığı uygulandığında ilgili bilgisi eksik olaylar hariç kalır. Km filtresi kaynak araç km'sini, bu yoksa plan/sınırın km eşiğini kullanır; yolculuk mesafesi araç km'si değildir. Aynı tarihteki kayıtlar arasında kesin saat sırası varsayılmaz. Sayfa başına 40 olay gösterilir, Daha fazla göster ile artırılır; CSV tüm filtre sonucunu içerir.

## Kaynaklar
Ruhsat (ilk tescil ve ruhsat düzenleme ayrı), sahiplik, ekspertiz, poliçeler ve garanti/ek teminat, muayene, bakım, servis ziyaretleri/işlemleri/arıza/vaka gelişmeleri/parça ve takip tarihleri, lastik alımları/konum/ölçüm/otel/hareketleri, MTV, yol yardım, şarj/SOC/tüketim, sürüş oturumu ve seyahat kayıtları, SOH testleri, manuel giderler ve belge referansları. Mevcut modelin bakım ve muayene ayarlarından hesaplanan sınırlar ayrı etiketlenir. Geçmiş garanti ve poliçe sınırları, güncel görev anlamına gelmez; güncel eylem için görev merkezini kullanın. Sahiplik öncesi kayıtlar da görünebilir; tarih/km çatışması belirsiz olarak etiketlenir. Sahiplik tarihi yoksa uyarı verilir.

Kaynak kayıt düğmesi mevcut modülün kayıt yönetimine, kaynak modül düğmesi ilgili modüle gider; kaynak belge bağlantıları v0.26.0c belge merkezi filtreleri üzerinden açılır. Bazı modüller doğrudan kayıt düzenleme kısayolu sağlamadığından o modülün ana ekranına yönlendirilir. Belge sayıları olay başına referanstır; benzersiz dosya sayısı değildir. URL biçimi kontrol edilir, Drive erişimi doğrulanmaz. Servis görüşmesindeki bağımsız eski URL kaynak servis ekranında kalır.

## Maliyet hesaplama
Mevcut TOSUNOwnershipCost.entries/report kullanılır. Servis ziyaretine bağlı bakım/işlem ve lastik seti/tekil lastik gibi mükerrerler, manuel gider bağları ve kullanıcı hariç tutmaları aynı kurallarla değerlendirilir. Kayıtlı gider bir kez, kendi tarihindeki olayda gösterilir; farklı tarih veya çelişen km varsa ayrı maliyet olayıdır. MTV gideri aynı tarih ve uyumlu km varsa ödeme olayına bağlanır, aksi halde ayrı gider olayıdır. Gelecek tarihli veya kapsam dışı tutar işletim toplamına dahil edilmez; araç alım bedeli ayrı gösterilir. Eksik tutar sıfır değildir. Geçersiz/çakışan gider anahtarları toplamdan çıkarılır ve uyarı gösterilir. Tutarlar nominal kayıt değerleridir; ödeme kanıtı değildir. Filtrelenmiş toplam yalnız görünen seçimin dahil edilen maliyetlerini kapsar; Dashboard toplamı ile karşılaştırırken aynı tarih ve kayıt kapsamını kullanın. Sürüş özeti ve EV plan maliyeti toplamda yeniden sayılmaz. Sürüş oturumunun birebir eşleşen bağlı trip/SOC kaydı tekrar gösterilmez, farklı gözlem ise ayrı etiketlenir. Fiziksel SOH ve maliyet hesaplama modellerine müdahale edilmez.

## Veri güvenliği ve sınırlar
Tamamen salt okunur özet model; kayıt ekleme/silme/düzenleme, Firebase, JSON şeması, güvenlik kuralları veya harici servis değiştirilmez. CSV'de plaka/VIN, belge adı, URL, özel notlar ve rota koordinatları yer almaz; ancak tarih, kilometre ve giderler kişisel kullanım verisi olduğundan CSV'yi uygun şekilde saklayın. Filtreler oturum kapsamındadır; çıkışta ekran temizlenir. Veri kaynağının doğruluğu ve gerçek cihaz kabulü kullanıcıya bağlıdır.

## Kabul
1. Yedi Dashboard kartı ve eski menüler aynı; yeni zaman çizelgesi bağlantısını açın.
2. İlk tescil, ruhsat tarihi, sahiplik ve ekspertiz ayrı görünsün; tarih/km eksikleri açıkça belirtilsin.
3. Geçmiş, plan/sınır, tarihi eksik görünümlerini; kategori, tarih/km ve belge filtrelerini deneyin.
4. Aynı bakım ve servis giderinin, MTV giderinin, lastik seti ve birim giderinin iki kez toplamda yer almadığını kontrol edin.
5. Bakım kaydından belge merkezine ve kaynak modüle geçin; kaynakta değişiklik yapmadığınız sürece araç verisi değişmesin.
6. CSV seçilen filtrelere uysun ve özel tanımlayıcılar/URL'ler bulunmasın.
7. Mobil ve koyu tema; yakın istasyon, EV planlayıcı, DEM ve eski kayıtlar korunmalı.
