# TOSUN v0.56.8 — Günlük resmî web kampanya takibi

Bu güncelleme v0.56.7’nin üzerine uygulanır. ZIP’in içeriğini, klasör yapısını ve gizli `.github` dizinini koruyarak TOSUN deponuzun varsayılan dalına yükleyin. Pakette ilk canlı kampanya raporu bulunur.

## İlk çalıştırma

1. GitHub’da **Actions → TOSUN günlük resmî kampanya kontrolü → Run workflow** yolunu açın.
2. Çalışma özetinde tam, kısmi ve erişilemeyen kaynak sayılarını kontrol edin.
3. TOSUN’da **Tarifeler → Kampanyalar → Günlük kampanya taraması** ekranına girin. **Raporu yenile** düğmesi yayımlanan son raporu getirir.
4. **Trugo**, **Bankalar** ve **Ankara’da hizmet veren ağlar** filtreleriyle listeyi daraltabilirsiniz.

İş akışı her gün 09.23 TSİ için zamanlanmıştır. Kampanya taraması için hesap, Meta belirteci, banka oturumu veya yeni GitHub secret’ı gerekmez. Mevcut dalda rapor kaydeden otomasyonun depo yazma iznini kullanır.

## Ankara kapsamı

EPDK’nın kamuya açık REST servisindeki halka açık istasyonlar marka ve il bazında özetlenir. Yeni bir başarılı EPDK kopyası en erken yedi gün sonra sorgulanır. Başarısız sorgudan sonra aynı gün tekrar EPDK isteği gönderilmez. Geçerli önceki özet varsa erişim sorunu ile birlikte gösterilir.

Resmî adresi teyit edilmiş markaların sorguları her gün çalışır. Trugo, Ovolt ve banka kaynakları önce sorgulanır. Ardından Ankara’daki halka açık istasyon sayısı dikkate alınır. Eşleşmesi bekleyen markalar **EPDK · Ankara kaynak kapsamı** bölümünde listelenir. Yeni bir resmî adres teyit edildiğinde `campaign-web-sources.json` dosyasına marka adı ve kampanya sayfası eklenebilir.

İstasyon konumları, adresler, soketler ve özel istasyonlar kampanya raporuna yazılmaz. Yayımlanan EPDK özeti marka ve istasyon sayılarından oluşur.

## Kampanya değerlendirmesi

- **Erişilemedi** ve **Kısmi kontrol** durumlarında önceki duyuru silinmez. Son tam kontrol tarihi biliniyorsa kaynak satırında görünür.
- **Biten** durumu, tanınan son katılım tarihine göre gösterilir. **7 gün içinde biten** seçeneği yakın tarihli duyuruları bulur.
- TOSUN, doğrudan fiyat indirimlerini kullanıcı onayı için taslağa açar. Banka puanı, Voltpuan veya iade duyurusu normal tarifeden düşülmez.
- Kampanya kartında algılanan koşulları denetlemek için kaynak bağlantısını ve duyuru metnini kullanın. Uygulama içi kişisel teklifler web taramasına girmez.

## Kaynaklar

- [EPDK Enerji Dönüşüm Piyasası Web Servisleri](https://epdk.gov.tr/Detay/Icerik/3-34680/enerji-donusum-piyasasi-web-servisleri)
- [Trugo](https://www.trugo.com.tr/) ve [Togg Trugo](https://www.togg.com.tr/trugo)
- [Ovolt](https://ovolt.com.tr/)
- [Garanti BBVA Bonus akaryakıt kampanyaları](https://www.bonus.com.tr/kampanyalar/sektor/akaryakit)
- [Ziraat Bankkart akaryakıt kampanyaları](https://www.bankkart.com.tr/kampanyalar/akaryakit)

## 2 Ocak 2027 canlı kontrolü

- 30 resmî web kaynağında 10 tam, 15 kısmi ve 5 erişilemeyen sonuç. Ziraat Bankkart ve Trugo okundu. Garanti BBVA’da kısmi kalan son kontrolde bir önceki başarılı kontrolün Ovolt duyurusu korundu.
- Ankara’da 101 marka ve 1.322 halka açık istasyon. Resmî siteyle eşleştirilen 27 Ankara markası, 992 istasyonu kapsıyor.
- Trugo’nun Togg sahiplerine ilişkin %20 duyurusunda geçerli kampanya dönemi ayrıştırılamadı. Rota teklifine uygulanmadan önce dönem koşulları teyit edilmeli.
