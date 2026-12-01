# TOSUN v0.22.1i — Türkiye Şarj İstasyonları Merkezi

## Kurulum (v0.22.1h üzerine)

1. TOSUN araç verilerinizin ve EPVYS kayıtlarınızın yedeğini alın.
2. Güncelleme ZIP'ini açın ve içindeki dosyaları mevcut GitHub deponuzun aynı yollarına ekleyin/değiştirin. Pakette bulunmayan mevcut dosyaları silmeyin. `.github/workflows/epdk-auto.yml` dosyasını özellikle aktarın.
3. GitHub Pages dağıtımının tamamlandığını kontrol edin. Ctrl+F5 ile sayfayı yenileyin; alt bilgide v0.22.1i görünmelidir. iPhone'da uygulamayı kapatıp yeniden açın.
4. Mevcut Firebase hesabınızla giriş yapın. Batarya & Şarj → Türkiye Şarj İstasyonları menüsünü açın. Mevcut veritabanı ve bulut eşitlemesi kullanılır; yeniden JSON/Excel yüklemek veya EPDK sorgulamak gerekmez.

## Kullanım

- Varsayılan filtre: aktif, halka açık istasyonlar. İl, marka, ŞRJ no/isim/adres araması, akım tipi, bağlantı, asgari güç, kayıt kaynağı, kayıt durumu ve kalite filtreleri birlikte çalışır. Akım tipi, bağlantı ve güç kriterlerinin **aynı geçerli sokette** sağlanması gerekir. Bir soketin AC olması ve başka bir soketin 180 kW olması gibi yanlış çapraz eşleşmeler yapılmaz.
- T10X · CCS ≥ 120 kW / CCS ≥ 180 kW düğmeleri halka açık, aktif DC CCS filtresini uygular; il, marka ve arama tercihinizi korur. Bunlar nominal soket gücü filtreleridir, aracın her koşulda alacağı şarj gücü değildir.
- Haritayı aç: mevcut MapLibre GL JS 4.7.1 ve OpenStreetMap altlık katmanı kullanılır. Yeni API anahtarı gerekmez. Harita çevrimiçi altlık gerektirir; servis erişilemezse liste ve istatistikler çalışabilir. Küme sayısı istasyon sayısıdır (soket değil); kümeye dokunarak yakınlaşın. Sayı etiketleri ekrandaki ilk 150 kümeyle sınırlandırılır. Harita sayfadan çıkarken kapatılır.
- Harita varsayılan olarak yalnızca halka açık, aktif, geçerli koordinatlı, geçerli filtreyle eşleşen soketi bulunan ve EPDK resmî veya manuel konumlu istasyonları gösterir. İnceleme ve yardımcı konumları isteğe bağlı olarak açabilirsiniz; bunlar teyit gerektirir. Özel, pasif ve konumsuz kayıtlar haritada gösterilmez. Bu yeni merkez, mevcut rota seçimi algoritmasını değiştirmez.
- İl/marka grafiklerinde en fazla 12 grup gösterilir; il ve marka adlarına dokunarak filtre uygulayabilirsiniz. İstatistikler filtrelenmiş kapsama bağlıdır. Aktif soket toplamı, seçili aktif istasyonların tüm kayıtlı soketlerini (kalite uyarılı olanlar dahil) sayar; geçerli eşleşen soket ayrıca gösterilir. AC/DC dağılımı kayıtlı akım tipine, CCS sınıfı ise her aktif istasyonun en yüksek **geçerli** CCS soket gücüne göre hesaplanır. Her güç sınıfı birbirini dışlar. Pasif kayıtların soketleri aktif istatistiklere dahil değildir.
- İstasyon rehberi sayfa başına 30 kayıt gösterir. Detayda soketler, kaynak, kalite uyarıları, varsa halka açık koordinat ve operatör bilgileri bulunur. Normal harita konumları harici Google Maps bağlantısıyla açılabilir. CSV seçili kayıtları indirir; özel kayıtların adresi ve koordinatı dışa aktarılmaz. Pasif / inceleme / yardımcı koordinatlar CSV'de boş bırakılır. CSV formül başlangıçları metin olarak güvenli biçimde işaretlenir.
- EPDK resmî kayıtları saha teyidi değildir. İl uyum kontrolü hâlâ yaklaşık dağılım kontrolüdür; il sınırı doğrulaması yapılmaz. Anlık fiyat, boş/dolu durumu, otopark erişimi, yol yönü ve eşzamanlı güç paylaşımı bilinmez. Operatör uygulamasından ayrıca doğrulayın.

## v0.22.1h otomasyonunun korunması

EPDK sorgu saatini, `EPDK_AUTO_ENABLED`, mevcut Secrets/Variables, Firebase hesabı, güvenlik kuralları ve `tools/epdk_auto.cjs` betiğini değiştirmedik. Otomatik güncelleme açık ise açık kalır. Yeni merkez mevcut yerel ve Firebase verisini sadece okur. Manuel güncelleme notu eski EPDK sayfasında korunur.

Node.js 20 uyarısı için `actions/checkout` v4.2.2 yerine resmî v7.0.1 commit `3d3c42e5aac5ba805825da76410c181273ba90b1` kullanılır. `action.yml` bu sürüm için `using: node24` tanımlar. `persist-credentials: false` ve `contents: read` izinleri korunmuştur. Kaynak: https://github.com/actions/checkout/releases/tag/v7.0.1 ; https://github.com/actions/checkout/blob/v7.0.1/action.yml

### Kabul testi

- GitHub → Actions → TOSUN EPDK otomatik guncelleme → Run workflow → main → verify. Bu mod EPDK isteği veya veri yazma yapmaz. Logda `Firebase erişimi, dar yetki ve başlangıç veri seti doğrulandı. EPDK isteği/yazma yapılmadı.` sonucunu ve checkout kaynaklı Node.js 20 uyarısının artık olmadığını kontrol edin. Canlı çalıştırma bu sürüm için henüz yapılmamıştır.
- Türkiye Şarj İstasyonları ekranında toplam, filtre, detay, CSV ve haritayı kontrol edin. 01.12.2026 20:18:02 TSİ tarihli dosyada 17.295 aktif kayıt, 50.709 soket ve 13.312 halka açık istasyon bulunur. Veri güncellenmişse sayılar değişebilir. Bu veri setinde Ankara + CCS ≥120 kW: 582 istasyon, 555 normal harita konumu ve 27 konum incelemesi.
- GitHub günlük çalıştırmasını ve gerçek veri değiştiğinde Firebase'e yayımlanan yeni sürümü kontrol edin. Değişen verinin canlı Firebase yazımı v0.22.1h testinde henüz doğrulanmamıştı; bu sürüm söz konusu betiği değiştirmez. Yeniden EPDK API sorgusu yapmanız gerekmez.

## Test kapsamı ve sınırlar

21 JavaScript test dosyası, gerçek EPDK JSON ve önceki EPVYS yedeğiyle başarılı. Yeni panel gerçek HTML/CSS/JS ile Chromium'da bağımsız test edildi; veri okuma, filtre, detay, CSV, sayfalama, mobil genişlik ve oturum kapanış temizliği kontrol edildi. Harita GeoJSON veri bağlantısı taklit MapLibre ile test edildi; CDN, gerçek WebGL haritası, OSM katmanları, tam uygulama Firebase bağlantısı ve güncellenen GitHub workflow canlı ortamda tekrar doğrulanmalıdır. Yerel HTTP navigasyonu test ortamında engellendiğinden tarayıcıya HTML/CSS/JS doğrudan yüklenmiştir.
