# TOSUN v0.25.0a1 — Harita Merkezli Seyahat Planlayıcı

## Kurulum

Bu paket v0.25.0a üzerine uygulanır. Kişisel araç kayıtlarının JSON yedeğini alın. ZIP içindeki dosyaları aynı isimleriyle GitHub deponuza aktarın. GitHub Pages dağıtıldıktan sonra sayfayı yenileyin; alt bilgi ve başlıkta v0.25.0a1 görünmelidir. PWA eski önbelleği kullanıyorsa uygulamayı kapatıp yeniden açın.

Firebase yapılandırmasına, güvenlik kurallarına, EPDK otomasyonuna, API anahtarlarına, araç verilerine veya tarife kayıtlarına değişiklik yapılmamıştır. Veri şeması ve dışa aktarma formatının sürümü v0.25.0a ile uyumludur.

## Kullanım

1. Batarya & Şarj → Akıllı EV Seyahat Asistanı menüsünü açın.
2. Masaüstünde 960 piksel ve üzerinde form solda, harita sağdadır. Sol panel kendi içinde kaydırılır; Rotayı planla / güncelle ve işlem iptal düğmeleri panelin alt kısmında kalır. Boş adres arama sonuçları gizlenir. Rota servisi ve API ayarları ile rota/istasyon teknik ayrıntıları açılır bölümlerdedir.
3. Başlangıç, ara durak ve varışı seçin. Noktalar haritada gösterilir. Yolculuk tercihlerini girin ve başlangıç SOC değerini teyit edin. Rotayı planla / güncelle mevcut otomatik zinciri çalıştırır.
4. Haritada mola ve şarj düzenle ile aynı sol panelde taslak düzenleyicisini açın. Haritadan seçim yapın; taslak işlemleri yeni rota/hava isteği oluşturmaz. İptal önceki planı korur; uygula mevcut akıllı yeniden hesaplama zincirini çalıştırır.
5. Harita üzerindeki özet: mesafe, süre, sürüş enerjisi, varış SOC. Ana rota şarj dahil değildir; ön plan tahmindir; dinamik kontrol tamamlanınca durum güncellenir. Başarısız veya eski plan nihai olarak gösterilmez. Rota ayrıntıları ve bütünleşik sonuç ekranı mevcut düğmeyle erişilebilir.
6. Son planı doğrula, ardından Rotayı haritaya / araca aktar. Bu düğmeler orijinal kontrolleri çalıştırır; eski güvenlik koşulları ve navigasyon uygunluk kontrolleri korunur.
7. Dar ekranlarda iki sütun tek sütuna dönüşür. Haritayı göster düğmesiyle isteğe bağlı açılır; Girişlere dön ile form alanına dönülür. Harita düzenleme sırasında harita önce gösterilir. Gelişmiş mod teknik ayarlara erişimi korur.

## Performans ve veri kaynakları

- Masaüstünde planlayıcıya ilk girişte MapLibre haritası açılır; yalnız rota ve ilgili noktalar çizilir. Türkiye istasyonları ancak açıkça seçildiğinde yüklenir. Haritayı kapatmak aynı ziyaret içinde otomatik yeniden açmaya neden olmaz. Menüden ayrılınca veya oturum kapanınca harita serbest bırakılır.
- Harita büyüklüğü değiştiğinde mevcut nesne yeniden boyutlandırılır; yeni harita oluşturulmaz. İlk seçilen konumlar ve hesaplanan rota görüş alanına alınır. Harita taban katmanı mevcut OpenStreetMap karo servisini kullanmaya devam eder. Harita açılması karo/kitaplık erişimi oluşturabilir; rota/hava sorgusu oluşturmaz.
- Hesaplamaların ve dışa aktarımın algoritması değiştirilmedi. Alternatif yol sağlayıcıları bu sürümde eklenmedi.

## Kabul testi

- Masaüstünde sol paneli kaydırın, sağ haritanın sabit kaldığını ve hesap düğmesinin erişilebilir olduğunu kontrol edin.
- Adres arayın: yalnız gerçek arama sonucu varsa seçim listesi görünmeli. Başlangıç, varış ve ara durak seçildiğinde harita işaretleri güncellenmeli.
- İlk planı hesaplayın; harita özeti ile ayrıntı ekranındaki mesafe, süre, enerji ve SOC değerlerini karşılaştırın.
- Harita düzenleyicisine geçin; mola ekleyin, önce iptal edin, sonra yeniden ekleyerek uygulayın. Son planı doğrulayın ve navigasyon panelini açın.
- SOC veya adres değiştirin: eski rota/sonuç ve aktarım geçersiz olmalı. Standart ve gelişmiş mod arasında geçiş yapın; aynı giriş değerleri korunmalı.
- Haritayı kapatın, başka menüye geçip dönün. Mobilde haritayı isteğe bağlı açın. Gerçek iPhone üzerinde kaydırma, dokunma ve PWA davranışını kontrol edin.

## Teknik doğrulama

41 mevcut otomatik JavaScript test dosyası başarıyla tamamlandı. 1440 ve 390 piksel Chromium testlerinde gerçek rota, enerji ve şarj hesaplama motorları, mevcut harita düzenleyici ve navigasyon paneli çalıştırıldı. HeiGIT, Open-Meteo, EPDK veri erişimi, Worker taşıma katmanı ve MapLibre çizimi taklit edildi. Ekran görüntülerinde test haritası özellikle etiketlidir; gerçek coğrafi harita veya canlı veri değildir. Canlı MapLibre/WebGL, HeiGIT ve Open-Meteo erişimi ile gerçek iPhone/PWA kabulü ayrıca yapılmalıdır.
