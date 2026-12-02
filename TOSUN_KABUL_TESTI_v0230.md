# TOSUN v0.23.0 — Kullanıcı kabul testi

**Amaç:** v0.22.0–v0.23.0 seyahat modüllerini gerçek cihaz, API ve kişisel kayıtlarla uçtan uca doğrulamak. Test sırasında mevcut kişisel kayıtları silmeyin. Test fiyatı ve geçici şablonları belirgin adlandırın; varsa daha sonra yalnız test kayıtlarını silin/iptal edin. Test sürüşü yapmanız gerekmez; gerçek yolculuk sonrası sonuçları ayrıca karşılaştırabilirsiniz. Test sonuçları: Geçti / Kaldı / Uygulanmadı. Her hata için sürüm, cihaz, saat, işlem, hata metni ve ekran görüntüsünü kaydedin. API anahtarları ve kişisel adresleri paylaşırken gizleyin.

| No | Kontrol | Beklenen sonuç | Sonuç |
|---|---|---|---|
| 01 | Araç JSON + EPVYS yedeği, GitHub commit | İki ayrı yedek okunabilir; önceki sürüm not edilmiş | |
| 02 | ZIP'i yükle, Pages dağıtımı, masaüstü yenileme | v0.23.0; ana menü açılır; mevcut kayıt sayıları/tutarları değişmez | |
| 03 | iPhone/PWA açılış, giriş/çıkış | Menü ve form okunur; çıkışta kişisel plan/şablon/bütçe görünmez | |
| 04 | Firebase eşitleme (diğer cihazda eski uygulamayı önce güncelle) | Var olan şarj/tüketim/araç/tarife kayıtları görünür; çakışma sessizce ezilmez | |
| 05 | Türkiye Şarj İstasyonları, EPDK otomatik güncelleme ve son başarılı kayıt zamanı | Güncel kayıt sayısı, koordinatlar ve CCS filtreleri makul; özel/inceleme kayıtları rota dışında | |
| 06 | İstasyon kaynağı | EPDK REST/Firebase tek aktif rota kaynağı; eski OCM verisi karışmaz | |
| 07 | API ayarları | HeiGIT anahtarı ve mevcut servis testleri çalışır; gizli anahtar URL/yolculuk dosyasına yazılmaz | |
| 08 | Ankara–Germencik örnek rota (kendi seçtiğiniz noktalar) | Yol mesafesi, rakım grafiği, başlangıç/varış ve tek harita çizgisi | |
| 09 | Afyon ve Denizli ara ziyaret/ geçiş noktalarını ekleyin, ziyaret 30 dk | Sıra korunur; süre ve etap toplamları tutarlı; Google aktarımı durakları içerir | |
| 10 | Hesaplanmış Afyon–Denizli etabından DC seçin | Yalnız o koridordaki uygun CCS adayları; seçilen istasyon araya eklenir; rota yeniden hesaplanır | |
| 11 | 100/250/500 m ve 1 km koridor | Dar koridor daha az/eşit aday; harita ve etap seçimi aynı kapsam | |
| 12 | Otomatik koridor, uygunluk bulunamayan dar aralık | İlk uygun plana kadar genişler; sınır ve SOC tercihleri korunur | |
| 13 | Azami toplam sapma 5 km, sonra değiştir | Eski plan geçersiz; ön tahmin ve net yol farkı ayrı; sınırı aşan kontrol navigasyonu açmaz | |
| 14 | Hareket tarihi ve saatini seç, meteorolojiyi al | Saatlik sıcaklık/rüzgâr/yağış ve kapsam; Türkiye saati; eksik tahminde açık uyarı | |
| 15 | Kişiselleştirilmiş tüketim modeli ve sayaç teyidi | Uygun kayıt/mesafe tutarlı, eski 19,06 referansı yeni kayıtlarla değişebilir; çakışma iki kez sayılmaz | |
| 16 | Kişisel DC şarj modeli | Yeterli oturum yoksa öneri uygulanmaz; varsa oran ve kapsam görünür | |
| 17 | Enerji hesabı, normal ve kötümser | Referans, kapasite, rezerv, toplam enerji, SOC senaryoları; parametre değişince eski plan silinir | |
| 18 | Hızlı ve derin arama | Derin aramada uygun adayların tamamı; hızlı örnekleme açıklaması; iptal çalışır | |
| 19 | En hızlı / en az durak / sabit durak alternatifleri | Farklı çözümler veya aynı plan açıklaması; plan başlıkları ve ayrıntılar tutarlı | |
| 20 | Sağlayıcı filtresi dahil/hariç | İstenmeyen sağlayıcı kullanılmaz; zorunlu DC çelişkisi uyarılır | |
| 21 | Bilinen sağlayıcı AC/DC tarifesi, güç veya istasyon istisnası | Yürürlük tarihi ve koşullarına göre fiyat; eski kayıt değişmez | |
| 22 | Fiyatı bilinmeyen istasyon, açık yedek fiyat | Bilinmiyor ücretsiz değildir; yedek fiyat işaretlenir; kısmi maliyet açık | |
| 23 | Ekonomik ve zaman/maliyet dengesi (150 ve 300 TL/sa) | Ayrı istasyon/SOC seçimi; süre ve bedel kıyaslanabilir; fiyat değişince yeniden arama uyarısı | |
| 24 | Seçili planı dinamik meteoroloji ile doğrula | Bütün duraklar korunur; geçiş saatleri, yeni SOC/süre/fiyat; başarılıysa navigasyon | |
| 25 | Eksik hava/HTTP hata senaryosu (kota aşımı yaratmayın) | Başarısız kontrolde şarjlı navigasyon/kayıt kapalı; eski hava otomatik kullanılmaz | |
| 26 | Planlar arasında geçiş, geri dönüş | Mevcut doğrulama korunur; farklı planın doğrulaması karışmaz | |
| 27 | Google Maps aktarımı (masaüstü ve iPhone) | Tek bağlantı desteklenirse tüm noktalar; 9 ara nokta üzeri veya mobil uyumsuzlukta bölümlü yedek; açınca kontrol | |
| 28 | Üst panelden yeni seyahat şablonu oluştur | Doğru noktalar ve durak süresi; kayıtlı tercihler; hesaplama sonucu/anahtar yok | |
| 29 | Şablon yükle, farklı hareket zamanı/SOC ile yeniden planla | Önceki rota, hava, izin ve fiyat varsayımları taşınmaz; güncel profil kontrolü gerekir | |
| 30 | Zorunlu istasyonlu şablon ve güncel EPDK durumu | Güncel ID ile çözülür; bulunamazsa mevcut taslak bozulmadan hata | |
| 31 | Şablon güncelle/sil, yeniden aç ve cihazlar arası eşitle | Yalnız seçili şablon değişir; yolculuk defteri ve araç kayıtları korunur | |
| 32 | Üst panelde 6 adım, strateji değişimi ve Google Maps | Düğmeler asıl işlemi kullanır; hazır/başarısız durumları gerçek modüle uyar | |
| 33 | Bütçede otoyol 200, otopark 0, diğer 25 TL | DC maliyeti biliniyorsa toplam DC+225; boş veya fiyat eksikse tam toplam bilinmiyor | |
| 34 | Yolculuk defterine plan kaydet | Plan, tarih, şarj istasyonları, fiyatlar, meteoroloji ve bütçe sabitlenir; sonradan fiyat değişimi eski planı etkilemez | |
| 35 | Gerçek yolculuk tamamlandığında ilgili sürüş ve DC kayıtlarını seç | Gerçek mesafe/enerji/SOC/süre/maliyet ayrı karşılaştırılır; çift kayıt engellenir; CSV alınabilir | |
| 36 | Yeni JSON yedeği al; yedekte şablon ve bütçe alanları | Önceki kayıtlar ve yeni alanlar korunmuş; anahtarlar kişisel plan şablonunda yok | |
| 37 | Mobil, koyu tema, uzun durak listesi | Sayfa yatay taşma yapmaz; kritik uyarılar ve düğmeler okunur | |
| 38 | Eski araç modüllerine kısa regresyon | Dashboard, şarj, tüketim, SOH, bakım, lastik, maliyet ve görev merkezi açılır; veri değişmez | |

**Bekleyen dış bağımlılık:** v0.22.3c alternatif yol geometrileri / çoklu rota sağlayıcısı, HGM erişimi doğrulanmadığı için kapsam dışıdır. En hızlı/ekonomik seçenekler farklı şarj planlarıdır; farklı yol güzergâhı değildir. Canlı navigasyon, ücretli yol tarifelerinin otomatik alınması, soket doluluk ve trafik de kapsam dışıdır.

**Öncelik:** 01–07 kurulum/veri güvenliği; 08–27 rota ve enerji; 28–36 yeni sürüm ve kayıt; 37–38 arayüz/regresyon. Bir kontrol başarısız olursa sonraki bağımlı kontrolleri uygulamadan hata kaydını alın. Üretim verisini geri yükleme veya silme işlemlerini otomatik test amacıyla yapmayın.
