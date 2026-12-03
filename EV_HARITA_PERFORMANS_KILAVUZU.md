# TOSUN v0.23.1 — Harita performansı ve şarj istasyonu seçimi

## Kurulum

Bu fark paketi v0.23.0 üzerine uygulanır. Önce kişisel JSON yedeğini alın. ZIP içindeki dosyaları aynı ad ve klasör yapısıyla GitHub deponuza yükleyin; GitHub Pages dağıtımından sonra sayfayı yeniden yükleyin. Alt bilgide v0.23.1 görünmelidir. Firebase kuralları, EPDK otomasyonu, API anahtarları ve kayıt şeması değişmedi. Geri dönüş gerekirse v0.23.0 dosyalarını ve önceki servis çalışanını geri yükleyin. Kişisel verileri silmeyin.

## Harita

- Harita başlangıçta kapalıdır. Açıldığında varsayılan görünüm yalnız rota ve manuel duraklardır; rota yoksa Türkiye genelindeki istasyonlar otomatik yüklenmez.
- Görünüm: yalnız rota; önerilen DC durakları; rota koridorundaki DC adayları; Türkiye istasyonları (EPDK filtreleri). Türkiye katmanı açık seçimle yüklenir, değişiklik yoksa yeniden oluşturulmaz. Haritayı kapatınca MapLibre nesnesi ve katman belleği serbest bırakılır. Başka menüye geçişte harita kapanır.
- Harita güncellemeleri animasyon karesinde birleştirilir; rota çizgisi, manuel durak, koridor adayı, önerilen durak ve ülke katmanı ayrı veriler kullanır. Değişmeyen kaynaklar tekrar setData almaz. Eski koridor geometrisiyle aynı uzaklık hesabı, konumsal segment indeksiyle hızlandırılmıştır; uç durumlarda eski taramaya döner.

## Son aşamada seçim

1. Rota, meteoroloji/enerji ve optimizasyon hesabını yapın.
2. Üst panel veya şarj planındaki **Şarj istasyonlarını haritada seç** düğmesine basın.
3. Mavi işaretler seçili planı, turuncu işaretler diğer uygun ön planları gösterir. Bir fiziksel istasyon birden fazla planda veya gidiş-dönüşte birden fazla geçişte kullanılmışsa tek işarette gruplanır; her geçiş ayrı satırdır.
4. İşarete veya alttaki istasyon adına dokunun. Plan, durak sırası, yaklaşık kilometre, SOC ve şarj süresi görünür. **Bu planı seç** tüm planı seçer; farklı planlardan tek tek SOC/şarj süreleri karıştırılmaz. Başarısız doğrulanan plan önerilerden çıkarılır. Daha önce doğrulanmış aynı planın kontrolü mevcut mekanizmayla korunur.
5. **Bu istasyonu zorunlu yap** (veya koridor görünümünde uygun sarı istasyona dokunma) seçilen geçişi güncel EPDK ve etap koşullarıyla kontrol edip doğru etaba ekler. Kullanıcı onayından sonra rota yeniden hesaplanır; eski enerji, optimizasyon ve yol kontrolü geçersiz olur. Enerji ve şarj planını yeniden hesaplayın. Mevcut 10 manuel durak sınırı geçerlidir. Otomatik durakları elle birleştirmek yerine yeniden optimizasyon zorunludur.
6. Seçilen son plan için **Seçili planı doğrula** ile yol/hava kontrolü yapın; ardından navigasyon ayrıntılarına veya üst paneldeki Google Maps bağlantısına dönün. Müsaitlik ve gerçek şarj gücü yine teyit edilmelidir.

## Kabul testi

- Haritayı rota olmadan açın; Türkiye verisi varsayılan yüklenmemeli. Adres yazın, ara durak ve SOC değiştirin; eski plan kalkmalı, harita etkileşimi sürmeli.
- Uzun rota, 100 m / 1 km / otomatik koridor ve sağlayıcı filtresiyle deneyin. Koridor adayları ve opt sonuçları tutarlı kalmalı.
- Seçili plan ve diğer alternatiflerin işaretlerini görün; işaretin plan seçimini deneyin. Gidiş-dönüşte aynı istasyonun farklı geçişleri ayrılmalı.
- Bir otomatik istasyonu zorunlu yapın, yeni rota ve enerji hesabı gereksinimini kontrol edin. Başarısız yol kontrolünde eski şarjlı navigasyon açılmamalı.
- Türkiye katmanını açıkça seçin, sonra önerilere dönün ve haritayı kapatın. Menü geçişi ve yeniden açmayı deneyin.
- Windows ve iPhone'da eski ve yeni sürümü aynı rota ve koridorla karşılaştırın. Sorun sürerse cihaz/tarayıcı, aday sayısı, hangi harita modu ve hangi alanı değiştirirken gecikme oluştuğunu kaydedin.

## Teknik doğrulama ve sınırlar

35 otomatik test dosyasındaki kontroller geçti. Gerçek EPDK veri dosyasıyla (13.196 aday konum) 15.001 noktalı sentetik yol geometrisinde 1 km koridorda eski ve yeni hesap 134 aynı istasyonu, aynı projeksiyon değerleriyle buldu. Tek yerel Node ölçümünde 770,1 ms → 34,0 ms (22,6 kat); bu tüm uygulamanın veya gerçek iPhone harita FPS değerinin ölçümü değildir. Chromium kontrolünde gerçek UI ve optimizasyon modeli, taklit MapLibre/ORS/Worker taşıması kullanıldı; 20 ardışık aynı çizim isteği veri aktarımını artırmadı, Türkiye katmanı yalnız açık seçilince hazırlandı, plan seçimi, zorunlu durak ekleme, kapatma ve eski planı geçersiz kılma başarılı. Canlı harita karo ağı, WebGL/GPU, gerçek cihaz ve Firebase kabulü bu çalışmada yapılmadı. Alternatif yol geometrileri için yeni rota sağlayıcısı eklenmedi.
