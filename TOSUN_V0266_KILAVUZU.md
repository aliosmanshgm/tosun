# TOSUN v0.26.6 – Akıllı Bakım ve Garanti Takip Merkezi

## Kullanım
Dashboard'daki Akıllı Bakım ve Garanti Merkezi bağlantısını veya Bakım menüsünü açın. Yeni merkez, Periyodik Bakım Yönetimi ekranının üst kısmındadır. Garanti, Servis & Arızalar, Servis Raporları, Sahiplik Giderleri ve Görev Merkezi için kısayollar vardır. Kayıtların düzenlenmesi mevcut kaynak formlarından yapılır; merkez yeni veri kaydı oluşturmaz.

## Bakım ve kilometre tahmini
- Var olan bakım başlangıcı, aralıklar, tamamlanmış bakım sıraları ve güncel km üzerinden sonraki üç tamamlanmamış bakım sırası gösterilir. Önceki bakımın erken yapılması takvimi sıfırlamaz. Servisin ayrı tarih/km önerisi gösterilir, otomatik olarak takvimin yerine geçmez.
- Kullanım hızı, son 180 gün içinde sahiplik başlangıcından sonraki kilometre gözlemlerinden hesaplanır. Aynı gün için en büyük gözlem kullanılır. En az üç farklı gün, en az 30 gün ve en az 200 km artış, son gözlemin en fazla 30 gün eski olması, güncel km ile eşleşmesi ve artan/tutarlı kilometre dizisi gerekir. Günlük hız = son ve ilk gözlemin farkı / gün sayısı. Km eşiği tahmini son gözlem tarihinden hesaplanır; on yıldan uzak tahmin gösterilmez. Eşik geçmiş olabilir; bu durumda gerçek güncel kilometreyi kontrol edin. Tahmin kesin değildir ve görev tarihini değiştirmez.
- Kayıtlı tarih ve kilometre sınırları esas alınır; km eksik olduğunda garanti satırı doğrulama gerektiğini belirtir. Her garanti ve ek teminat ayrı tutulur; garanti başlangıcı veya sınırı uydurulmaz. Mevcut üretici garantisi ve bakım aralıkları kendi belgelerinizle doğrulanmalıdır.

## Servis, garanti ve parçalar
- Aktif servis görevleri mevcut servis görev motorundan okunur. Tamamlanmış eski randevular tekrar görev oluşturmaz. Bağımsız açık takip ve parça işleri korunur.
- Garanti/teminat kararları işlem kayıtlarından okunur: talep, kabul, ret, bilinmeyen, uygulanmadı. Sayaçlar işlem satırlarını sayar; benzersiz garanti başvurusu sayısı değildir. Garanti süresi bir onarımın karşılanacağını garanti etmez.
- Parça değişimlerinde eski/yeni numara, bileşen, servis, tarih, ziyaret km ve mevcut km ile fark (biliniyorsa), kayda dayalı kapsam ve ödenen tutar gösterilir. Parçaya özel yeni garanti başlangıcı veya süresi otomatik türetilmez. Tekrar analizi tanımlı bileşenler üzerinden yapılır (en az iki vaka veya iki değişim); bileşeni olmayan kayıtlar ayrı belirtilir.

## Maliyetler
Sahiplik Giderleri motorunun bakım, servis ve ek teminat kategorileri kullanılır. Bağlı ziyaret toplamı ve alt işlemleri mevcut dahil/hariç tercihleriyle uzlaştırılır. Kullanıcının açıkça yeniden dahil ettiği kayıtlar mevcut gider kurallarına tabidir. Kayıtlı tutar, ödendiği belirtilen ve diğer beyan/fatura/prim tutarları ayrı gösterilir. Bilinmeyen ödeme sıfır sayılmaz; mevcut bakım gider modelindeki beyanlar kesin ödeme kanıtı değildir. Eksik tutarlar ve hariç tutulan kayıtlar belirtilir. Sigorta, lastik, şarj gibi diğer kategoriler bu özetin dışında; tam rapor Sahiplik Giderleri ekranındadır.

## Kurulum ve kabul
v0.26.5 üzerine tam kaynak paketi; kendi Firebase yapılandırmanızı koruyun. Firebase şeması, kuralları, servis kayıtları, önceki konum ve TomTom anahtarı davranışı değişmez. PWA statik sürümü v0.26.6.

1. Dashboard bağlantısından merkezi açın; bakım takvimindeki bir sonraki tarih ve km ile kaynak bakım formunu karşılaştırın.
2. Garanti ve ek teminat sınırlarını kendi kayıtlarınızla karşılaştırın. Bilinmeyen km ve eksik veri durumlarını kontrol edin.
3. Tamamlanan servis randevularının aktif görev olarak dönmediğini, açık takiplerin kaldığını doğrulayın.
4. Parça değişimlerini genişletin; eski/yeni numaraları ve kayıtlı servis kararlarını kontrol edin.
5. Maliyet özetini Sahiplik Giderleri ekranındaki aynı kategorilerle karşılaştırın.
6. Kaynak kayıt güncellendikten sonra merkezin değişikliği yansıttığını ve kaynak geçmişini koruduğunu kontrol edin.

## Testler ve sınırlar
`node --test tests/*.test.js`: 78 dosya, toplam 91 test, 91 başarılı. `python tools/test-maintenance-hub-browser.py`: sentetik verilerle başarılı; 390, 768, 1440 px, kaynak bağlantısı, maliyet ve parça tablosu, veri değiştirmeyen merkez, ağ çağrısı yok. Canlı Firebase, gerçek garanti belgeleri ve cihaz GPS/harita servisleri bu geliştirmede test edilmedi. Yeni otomatik bildirim veya parçaya özel garanti sözleşmesi alanı eklenmedi; mevcut görevler ve kayıtlar kullanılır.
