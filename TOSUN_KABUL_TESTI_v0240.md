# TOSUN v0.24.0 — Kullanıcı kabul testi

Tarih: __________   Cihaz / tarayıcı: __________   Test edilen sürüm: __________

Önce mevcut JSON yedeğini alın. Testleri araç hareket etmezken yapın. Her adım için başarılı / başarısız / uygulanamaz durumunu, ekran görüntüsünü ve varsa hata metnini kaydedin. Gerçek rota erişimi, şarj müsaitliği, trafik ve tüketim her zaman ayrıca kontrol edilmelidir. Bu liste rota planlama alanına odaklanır; eski araç, servis, şarj, lastik ve veri güvenliği modülleri için `TOSUN_KABUL_TESTI_v0230.md` içindeki kontrolleri de uygulayın.

| No | Test | Beklenen sonuç | Durum / not |
|---:|---|---|---|
| 01 | v0.24.0d üstüne güncelle, yeniden aç | Sürüm v0.24.0; giriş, menüler ve eski veriler korunur. | |
| 02 | Kişisel JSON yedeği, Firebase diğer cihaz | Araç, şarj, tarifeler ve eski yolculuklar değişmez. | |
| 03 | EPDK merkezi ve otomasyon durumu | Mevcut kayıtlar, marka ve soket bilgileri okunur. Yeni anahtar gerekmez. | |
| 04 | Standart/Gelişmiş geçiş | Aynı adres, SOC, sağlayıcı ve bütçe kontrolleri korunur. | |
| 05 | SOC teyidini kaldır | Hesap başlamaz; kullanıcı geçerli hareket SOC değerini teyit eder. | |
| 06 | Şimdi / gelecek tarih ve saat | Sorgu zamanı veya girilen geçerli Türkiye saati kullanılır. | |
| 07 | Ankara–Afyon–Denizli–Germencik örneği | Nokta sırası korunur; dört otomatik hesaplama aşaması tamamlanır. | |
| 08 | Sağlayıcıyı yalnız seçili olarak sınırla | Uygun olmayan otomatik istasyonlar seçilmez; zorunlu durak çelişkisi uyarılır. | |
| 09 | Kişisel tüketim önerisi, sayaç teyidi | Teyitsiz sayaç kullanılmaz; veri yetersizse standart model. | |
| 10 | 100 m / otomatik koridor ve azami sapma | Dar koridor uygun aday yoksa kuralları koruyarak genişler; sapma sınırı kontrol edilir. | |
| 11 | Haritayı aç/kapat ve menülerde gezin | Türkiye istasyonları kendiliğinden yüklenmez; harita kapanır, kasma gözlenmez. | |
| 12 | Haritada seçilen etaba yeni 30 dk mola ekle | Taslakta API sorgusu yapılmaz; uygulayınca sıralı yeni rota hesaplanır. | |
| 13 | Taslağa DC durağı ekle ve iptal et | Önceki plan korunur; iptal edilen durak eklenmez. | |
| 14 | DC durağını zorunlu yap, sabit 25 dk net şarj | Süre üst sınırına uyulur; SOC hedefi hesaplanır. | |
| 15 | 45 dk yemek eş zamanlı / ardışık | Eş zamanlıda süre çift sayılmaz; ardışıkta eklenir. | |
| 16 | Normal ziyaret ve şarj dışı mola için 2 kW | Yardımcı enerji ayrı; ayrılış SOC değişir. | |
| 17 | Yetersiz sabit süre / SOC hedefi | Sistem sessizce artırmaz; ilave durak veya uygulanamaz uyarısı. | |
| 18 | Yalnız mola süresini değiştir | Rota/rakım tazeyse bellekten; uygun saatlik hava ile yeniden hesap. | |
| 19 | Sağlayıcı, hareket saati veya SOC değiştir | Etkilenen hesaplar yenilenir; önceki şarj planı geçersizdir. | |
| 20 | Tüm verileri yeniden sorgula | Rota ve meteoroloji yeni istekle alınır. | |
| 21 | Hızlı / az durak / ekonomik / dengeli | Stratejiye göre plan değişir; eksik fiyat sıfır kabul edilmez. | |
| 22 | İlk plan zaman çizelgesi ve grafikler | Sıralı duraklar; yaklaşık ilk rota km ekseni, SOC rezervi; ön plan etiketi. | |
| 23 | Son yol/hava kontrolü | Kararlı, uygulanabilir plan; yeni saatler, enerji/SOC ve fiyatlar; grafik ekseni yol kontrollü. | |
| 24 | Hava servisi kesintisi veya başarısız doğrulama | Sonuç/navigasyon/kayıt kapalı; eski hava sessizce kullanılmaz. | |
| 25 | Şarj gerektirmeyen kısa rota | İki uç nokta, 0 DC; ana rota model tahmini olarak etiketlenir. | |
| 26 | Gidiş-dönüşte aynı istasyon | İki farklı geçiş/saat, sürekli SOC; tek satıra birleşmez. | |
| 27 | Bütçede boş, 0 ve pozitif giderler | Bilinen kısmi toplam ile tam toplam ayrı; fiyatı eksik DC bedeli bilinmiyor. | |
| 28 | Şablon kaydet, yükle ve diğer cihazda kontrol et | Durak tercihleri korunur; eski saat, hava, SOC ve fiyat hesapları taşınmaz. | |
| 29 | Doğrulanmış planı deftere kaydet | Plan/bütçe kayıt anındaki değerlerle sabit; sonraki tarife değişimi geçmişi değiştirmez. | |
| 30 | Google Maps aktarımı ve mobil yedek bağlantılar | Noktalar doğru sırada; harici uygulamada tüm durakları elle kontrol et. | |
| 31 | 390 px/iPhone, masaüstü, açık/koyu tema | Grafik ve zaman çizelgesi okunur; hava tablosu kendi içinde kaydırılır. | |
| 32 | Hesap sırasında iptal, menü değişikliği | Geç gelen yanıt eski planı veya navigasyonu geri getirmez. | |

Sonuç: __________ / 32 tamamlandı. Kritik hatalar: __________. Ek notlar: __________.
