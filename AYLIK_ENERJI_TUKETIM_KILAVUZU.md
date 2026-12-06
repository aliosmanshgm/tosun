# TOSUN v0.20.1 – Aylık enerji ve tüketim raporu

## v0.26.2 güncellemesi

Analizler ekranındaki Akıllı Tüketim ve Şarj Çevrimi Analizi ile teyitli birikimli sayaç kayıtları, mevcut bağımsız sürüşler ile aynı raporda değerlendirilir. Öncelik ayrıntılı sürüştedir; çakışan sayaç aralığı hariç tutulur. Tamamen seçilen dönemin içinde kalan ancak ay sınırını aşan aralık dönem toplamında ayrıca korunur, aylara bölünmez. Ayrıntılar ve şarj öncesi okuma için `TOSUN_AKILLI_TUKETIM_SARJ_CEVRIMI_KILAVUZU.md`. Aşağıdaki v0.20.1 açıklaması tarihsel sürüş raporu davranışını anlatır.

## Nerede?

**Analizler → Aylık Enerji & Tüketim Raporu**. Başlangıç ve bitiş tarihlerini seçin, **Raporu Göster** düğmesine basın. En çok 120 aylık aralık seçilebilir. **Aylık CSV İndir** ile kayıtların özetini bilgisayarınıza alabilirsiniz.

## Dört ayrı veri türü

1. **Kayıtlı sürüş enerjisi (hesaplanan):** Her sürüşte `mesafe (km) × girilen tüketim (kWh/100 km) / 100`. Aynı oturumla bağlı sürüş iki kez sayılmaz. Bu sayı araçtan doğrudan alınmış hücre enerjisi değildir; tüketim sayacınızın verisinden hesaplanmıştır.
2. **Mesafe ağırlıklı aylık sürüş ortalaması:** `100 × Σ sürüş enerjisi / Σ sürüş mesafesi`. Her sürüşün kWh/100 değerlerinin basit aritmetik ortalaması değildir.
3. **SOC temelli alternatif tahmin:** Uygun, şarjsız SOC/odometre gözlem aralıklarından `SOC düşüşü × ayarlı kapasite / 100`. 88,5 kWh nominal referans ölçülmüş kullanılabilir kapasite değildir. Bu tahmin doğrudan sürüş enerjisiyle **toplanmaz**; aynı kilometreyi içerebilir. Şarj kaydını atlamak hatalı tahmin yaratabilir.
4. **Şarj istasyonu enerjisi:** Her şarjın kaydedilmiş, istasyon tarafından verilen kWh değeri. AC/DC kayıpları, dönem başı/sonu SOC ve harici tüketimler nedeniyle aylık sürüş enerjisine eşit olmayabilir. Ölçülemeyen oturumlar 0 kabul edilmez, eksik olarak sayılır. **≥** işareti eksik kayıtlar nedeniyle gösterilen tutarın yalnızca bilinen alt toplam olduğunu belirtir.

## Veri eksikliği ve aylık tarih sınırları

- Bir ayda kayıt bulunmaması **0 kWh tüketim** anlamına gelmez; **—** gösterilir.
- Başlangıç/bitiş tarihleri ay ortasına denk gelirse **kısmi ay** etiketi görünür.
- Ay sınırını geçen sürüş veya SOC gözlem aralıkları aylar arasında keyfî paylaştırılmaz.
- **Son şarjdan beri kWh/100 km** sayacı kümülatif bir ortalamadır; bu değerleri ay içinde toplayıp tüketilmiş enerji hesaplamıyoruz.
- Eski sürümlerdeki sahiplik dönemi enerji dengesi tahmini; AC/DC şarj verim varsayımları, tam şarj kaydı beyanı ve SOC sınırlarından etkilenir. Bu yüzden aylık birincil ölçüm olarak kullanılmaz.
- **Kayıtlı sürüşlerin mesafesi**, aynı ay gerçekten kullandığınız toplam kilometrenin yalnızca kayıtlı bölümüdür; tam aylık kapsamın ölçüsü değildir.

## Kullanım önerisi

Normal günlük rutininiz olan Dashboard **Güncel Km + SOC Kaydet** işlemine ve her şarjdan sonra Şarj Kaydı girmeye devam edin. Aylık rapor SOC üzerinden yalnızca uygun aralıklar varsa alternatif tahmin gösterecektir. Araçtan alınan **son şarjdan beri tüketim** tek başına bütün bir ay için enerji hesabını doğrulamaz. Daha yüksek doğruluk için ay içerisinde gerektiğinde mesafe ve kWh/100km bilgisi olan sürüş kayıtları ekleyin.

## Test ve güvenlik

v0.20.1 yalnızca raporlama mantığını günceller, Firebase veri yapısına yeni zorunlu alan eklemez (şema v24). Mevcut v0.20.0 kayıtları korunur. Yerel hesaplama testleri yapılmıştır; gerçek Firebase ve iPhone Safari üzerinde uçtan uca test ayrıca gerekir.
