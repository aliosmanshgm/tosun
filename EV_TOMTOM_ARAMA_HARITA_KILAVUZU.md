# v0.26.3c — TomTom arama ve trafik katmanları

- Ayarlar > API ve Servis Ayarları: TomTom anahtarını ve kullanım koşullarını onaylayıp etkinleştirin. Search v2 ve Traffic API erişimi ayrıca hesabınızda bulunmalıdır; eski bağlantı testi yalnız Routing'i doğrular.
- Planlayıcıda adres sağlayıcısını TomTom olarak seçin. Başlangıç, varış ve normal ara durak araması çalışır. POI sonuçları da gelebilir. Zorunlu DC istasyon seçimi EPDK'dan devam eder.
- Öneriler varsayılan olarak kapalıdır. Açıldığında başlangıç/varışta 4 karakter ve 850 ms bekleme ile sorgulanır. HeiGIT'e otomatik geçiş yapılmaz; kullanıcı seçebilir.
- Haritayı açın, TomTom trafik katmanlarından yoğunluğu ve/veya olayları etkinleştirin. Yoğunluk zoom 10+; olaylar en fazla 2 x 2 derece görünümde elle yenilenir. Harita hareketinde olaylar temizlenir. Renkler göreli trafik hızını ifade eder, yol açıklığı garantisi yoktur.
- Arama, olay ve her karo ortak TomTom yerel bütçesinden düşer. Harita kapanınca veya anahtar temizlenince katmanlar kaldırılır. Anahtar varsayılan olarak oturumluk kalır; v0.26.5 ile isteğe bağlı tarayıcıda hatırlanabilir. TomTom'un üçüncü taraf harita ve veri kullanım koşullarını doğrulamadan pilotu kullanmayın.
- Canlı API ve gerçek WebGL tarayıcı testi gerekli. Reverse geocoding, ara durakta otomatik öneri ve bağımsız EV Routing bu pakette yoktur. TomTom arama sonuçlarının kalıcı kullanımına ilişkin lisans ayrıca doğrulanmalıdır.
