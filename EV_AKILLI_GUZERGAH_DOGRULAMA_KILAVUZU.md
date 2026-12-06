# TOSUN v0.26.1 — Akıllı Güzergâh Doğrulama Optimizasyonu

## Neden?

v0.26.0'da alternatif seçeneklerden seçilen her aday, tek doğal ana yol olsa bile otomatik teknik sabitlemeye tabi tutuluyordu. Bir yolculukta Ankara–Sivrihisar ön rotası 140,6 km / 1 sa 37 dk olarak görüntülenmiş; 9. sabitleme aralığı %91,5 eşleşme nedeniyle reddedilmişti. Bu, bütün rotanın %91,5 eşleştiği veya yolun bulunamadığı anlamına gelmez. Gerçek servis cevapları bu çalışmada mevcut değildir; fiziksel farkın kesin nedeni belirlenemedi.

## Yeni akış

1. Başlangıç, varış ve varsa gerçek ara durakları seçin. Yol seçeneklerini getirmeniz halinde tek doğal ana yol `Tek ana yol` olarak etiketlenir; `Ana yolu kullan` ile seçilebilir. Benzer servis yolları tek seçenek olarak birleştirilmeye devam eder. İlk plan seçilen gerçek geometriden hesaplanır.
2. Hareket SOC, hedef SOC, sağlayıcı ve tercihleri kontrol edip **Rotayı planla / güncelle** ile ön planı hesaplayın. Ön plandaki otomatik şarj noktalarını inceleyin. **Son planı doğrula** seçildiğinde ilk nihai yol isteği yalnız gerçek sıralı yolculuk olaylarıyla (başlangıç, gerçek ara duraklar, seçilmiş DC, varış) yapılır. Varsa zorunlu manuel/akıllı keşif geçişi ve HeiGIT yol tercihleri de korunur. Otomatik teknik sabitleme noktası ilk isteğe eklenmez.
3. Yanıt seçilen ana yolla uyumluysa ek yol isteği olmadan gerçek etap toplamları kullanılır. Nihai rakım (OSRM: hassas 500 m hedef), dinamik meteoroloji, enerji, rezerv, hedef SOC ve şarj kontrolleri aynen çalışır. Başarılı kontrol sonrası yalnız gerçek olayların aktarımı varsayılandır.
4. Gerçek durak yanıtında geçerli fakat uyuşmayan geometri varsa önceki sabitleme algoritması en fazla iki ek istekte devreye girer. İlk ve ikinci sabitleme, en fazla 12/24 otomatik nokta ve toplam 48 nokta sınırını korur. Gerçek durak, keşif ve sağlayıcı değişmez. OSRM'nin mevcut 1,1 sn yerel hız sınırı için gerektiğinde iptal edilebilir 1,2 sn bekleme uygulanır. HTTP 429, taşıma, zaman aşımı veya iptal hatalarına otomatik sorgu tekrarı yapılmaz. Önceden desteklenen yalnız otomatik teknik pinin servisçe teyit edilmiş çakışmasında kontrollü çıkarma/tekrar kuralı korunur.
5. Yol yine doğrulanmazsa sürüş enerjisi/varış SOC ve aktarım doğrulanmış olarak gösterilmez. Hata ayrıntısında ilgili aralık, yaklaşık başlangıç/bitiş km, genel geometrik kapsama, yaklaşık eşleşmeyen uzunluk (ana/yeni), net mesafe/süre farkı, sağlayıcı ve şarj durağı sayısı yer alır. Bunlar örneklem temelli ölçütlerdir; yol kimliği veya gerçek sürüş mesafesi farkının kesin yerini kanıtlamaz. Son sabitleme denemesinin ölçütleri ile gösterilen doğrudan yolun ölçütleri ayrı belirtilir.
6. Eğer ilk gerçek durak yanıtı geçerli, kullanıcı durakları ve keşif kısıtlarıyla uyumlu fakat ana koridorla farklıysa, haritada kırmızı kesikli olarak gösterilir. **Yeni yolu kabul et ve yeniden hesapla** ancak açık kullanıcı onayıyla çalışır. Eski enerji/şarj planı geçersiz olur. Kullanıcının asıl durakları, ziyaret süreleri ve geçerli keşif kısıtları korunur. Otomatik şarj noktaları zorunlu ara duraklara dönüştürülmez; yeni güzergâhta yeniden optimize edilir. Geçerli yeni yol geometrisi ilk plana alınır, ancak yeni nihai doğrulama başarılı olmadan navigasyon aktarılmaz. Geçerli alternatif oluşturulamıyorsa önceki seçimi bırakma veya yeni seçenekleri isteme yolu kullanılabilir.

## Teknik notlar

- Yüzde 97 iki yönlü koridor kapsamı, normal yüzde 3 geometrik uzunluk farkı, gerçek durak 300 m, teknik/keşif 180 m ve OSRM etap sınırı 2 m toleransları gevşetilmedi. İlk gerçek durak kontrolünde ayrıca sıralı eşleşme ve yaklaşık 1 km kesintisiz eşleşmeme sınırı aranır. Mevcut sınırlı yerel DC sapma istisnası korunur. Aynı koordinatlara yakın farklı yollar, yol kimliği ve trafik açısından kesin olarak ayrıştırılamayabilir.
- `routeLock.attempt=0`: doğrudan gerçek durak kontrolü; `attempt=1/2`: gerektiğinde otomatik sabitleme. Teknik noktalar olay sayısına eklenmez. `routeLock` mevcut oturum içi modelde kalır.
- Seçim değişikliği, anahtar/sağlayıcı değişikliği, durak değişikliği, hesap kapatma veya geçersiz plan durumunda eski doğrulama ve yeni yol onayı kaldırılır. 60 dk aday geçerliliği korunur. Rota isteği doğrulanmadan DEM/hava isteği başlatılmaz.
- Firebase kuralları ve şema, araç/şarj/sürüş kayıtları, GEZ ilerleme anahtarları, EPDK, DEM ve kota depoları değişmedi. v0.26.1 statik PWA önbelleği aynı kapsam kuralını kullanır. Tarayıcı site verilerini veya IndexedDB'yi temizlemeyin.

## Ankara–Sivrihisar kullanıcı kabulü

- v0.26.0 üzerine ZIP fark dosyalarını klasör yapısı ile aktarın; Commit/Push ardından açık sekmeleri veya PWA'yı kapatıp yeniden açın ve alt bilgide v0.26.1'i doğrulayın.
- Ankara → Sivrihisar; aynı adres/koordinatlar, hareket %65, varış hedefi %50, tüm sağlayıcılar, en hızlı. Yeni seçenekleri getirip tek ana yolu seçin. Rotayı planlayın ve son planı doğrulayın.
- Ön plan uygun ise, nihai ilk yol isteği gerçek olayları içermeli. Uyumlu cevapta `otomatik sabitleme gerekmedi` durumunu, gerçek şarj duraklarını ve varış SOC değerini kontrol edin. Şarj istasyonuna erişim, EPDK kayıt güncelliği, rakım/hava servisi ve anlık müsaitlik ayrı teyit gerektirir.
- Farklı yol dönerse haritadaki yeni doğrudan yol ve son sabitleme ayrıntılarını karşılaştırın. Yeni yolu kabul etmeniz halinde tekrar ön plan ve son doğrulama şarttır. Gerçek canlı rota sonucu garanti edilmez.
- Birden fazla alternatifli Ankara–Aydın senaryosunda seçilen yol ve manuel keşif geçişinin korunmasını, GEZ aktarımı ve yerel DEM'i tekrar kontrol edin.

## Testler

`node --test tests/*.test.js`; `python tools/test-direct-verification-browser.py`; önceki güzergâh, manuel keşif ve diğer Chromium regresyonları. Yaklaşık 140,6 km sentetik koridorda %65 → %50 ve bir otomatik DC olaylı plan: gerçek uygulama modülleri ve Worker, taklit OSRM/rakım/hava yanıtları. Gerçek Ankara–Sivrihisar cevabı, canlı Firebase, canlı yol servisleri ve iPhone Safari/PWA kabulü bu testlere dahil değildir.
