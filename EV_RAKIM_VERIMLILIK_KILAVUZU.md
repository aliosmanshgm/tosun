# TOSUN v0.25.0b-r2 — Rakım Önbelleği Verimlilik Analizi ve Performans İyileştirmesi

## Kurulum
Bu fark paketi v0.25.0b-r1 üzerine uygulanır. Önce araç JSON yedeğini alın. ZIP'i depo köküne klasör yapısını koruyarak açın; Commit/Push sonrasında uygulamayı yeniden yükleyin ve alt bilgide v0.25.0b-r2'yi doğrulayın. Site verilerini/LocalStorage'ı temizlemeyin. b4 önbellek ve kota anahtarları, 365 gün geçerlilik, 30.000 nokta kapasitesi, r1 örnekleme modları ve kota sınırları (500/4.000/8.000/240.000, 60 birim hava rezervi) aynen korunur. Firebase, API anahtarları, araç ve istasyon verileri değişmedi. Önceki sürümde biriken rakım verileri kullanılabilir; eski sürümlerin verimlilik geçmişi geriye dönük üretilmez.

## Yeni ekran
Ayarlar > API ve Servis Ayarları > Akıllı API kota ve rakım önbelleği > **Rakım önbelleği verimlilik merkezi**. Başarılı bağımsız rakım hesapları, başarısız/iptal denemeler ve hazır profil tekrarları üç ayrı aşamada tutulur: ön planlama, nihai doğrulama, sağlayıcı karşılaştırması. Her işlem bir bağımsız rakım zenginleştirme çağrısıdır, benzersiz yolculuk kaydı değildir. Bağlantı testleri ve HeiGIT'in kendi rakımı kapsam dışıdır.

| Ölçüt | Tanım |
| --- | --- |
| Benzersiz koordinat | İşlemde ilk örnekleme ve adaptif sıklaştırma dahil, altı basamaklı anahtarların birleşimi. |
| Önbellek eşleşmesi | İşlem başında veya ilk kez ihtiyaç duyulduğunda önceden geçerli bir değerden karşılanan, aynı işlemde ağdan alınmamış benzersiz koordinat. |
| Kalıcı depodan ilk okuma | RAM'de bulunmayıp kalıcı depodan ilk defa okunan eşleşmeler. Daha sonra RAM'den okunan kalıcı kökenli noktalar oturum eşleşmesi olarak sayılır. |
| Eşleşme oranı | Başarılı işlemlerdeki toplam eşleşme / toplam benzersiz ihtiyaç; işlem yüzdelerinin basit ortalaması değildir. |
| Önlenen koordinat birimi | Başarılı işlemlerdeki eşleşme sayısı. TOSUN'un ihtiyatlı bir koordinat = bir yerel tahmini birim yaklaşımına göre hesaplanır; sunucunun gerçek kota muhasebesi değildir. |
| Teorik önlenen HTTP paketi | Her başarılı işlem için ceil(benzersiz/100) − ceil((benzersiz−eşleşme)/100). 100'lük tam paket varsayımı; adaptif aşama, dinamik kısmi paket ve beklemeler nedeniyle gerçek HTTP farkı değildir. |
| Gönderilen rakım HTTP ve koordinat | Gönderim girişimleri, başarısız ve iptal dahil. Geçerli yanıtla alınan koordinatlar ayrıca görünür. Kota tarafından göndermeden engellenen paket HTTP sayılmaz. |
| Tam profil tekrarları | Hazır 3D rotanın tekrar kullanılması. Yeni rakım çağrısı yapılmaz; koordinat eşleşmesine tekrar eklenmez. |
| Süreler | Rakım zenginleştirme toplam süresi, örnekleme/ankraj/merge işlem süresi, kota rezervasyonu/bekleme ve paket işleme (istek, yanıt, doğrulama, saklama dahil). Bu süreler yol, meteoroloji, şarj hesabı toplamı değildir. |

Aynı hesap içinde bir kez ağdan alınan noktanın adaptif ikinci turda RAM'den okunması yeni bir tasarruf değildir. Başarısız/iptal işlemler başarılı eşleşme oranına eklenmez; aktif hesapta tamamlanan denemelerin gönderim maliyeti ayrıca sayılır. Hesap değiştirme/çıkış nedeniyle terk edilen işlemler yeni hesaba yazılmaz. İstatistik depolama hatası EV planını geçersiz kılmaz. Tam profil tekrarında eski profil değerleri yeni sorgu gibi gösterilmez. Son 60 işlem tutulur; son 15 satır ve son 10 başarılı eşleşme çubuğu görünür. Kümülatif toplamlar geçmiş satırları silinmeden ayrı tutulur.

## Kalıcı veri yaşı, kapasite ve yerel harita
Geçerli nokta sayısı, kapasite doluluk oranı, kayıt yaş grupları (0–29, 30–179, 180+ gün), en eski/yeni kayıt zamanı ve rakım aralığı gösterilir. Yerel koordinat haritası enlem-boylam ızgarası üzerinde gerçek kayıt noktalarını (rakım renk gruplarıyla) gösterir. Yaş filtresi, yakınlaştırma/uzaklaştırma, tümünü göster ve haritaya dokunarak merkezleme bulunur. Harici harita altlığı veya karo isteği yapılmaz; çevrimdışı nokta görünümü yol ağı kapsamı veya bir DEM dosyası değildir. Açılan paneldeki görünüm güncel geçerli kalıcı noktalara aittir. Harita ve istatistik yenilemesi yeni API isteği yapmaz.

## Depolama ve performans
- b4 kalıcı nokta şeması ve anahtarı korunur. Depolama içeriği değişmediği ve bir kaydın kullanım süresi dolmadığı sürece doğrulanmış veri tekrar ayrıştırılmaz. Başka sekme yazarsa veya süre dolarsa yeniden doğrulanır. Kapasite aşılmadığında tüm kayıtların sıralanması gerekmez. Depolamadan okuma ve yeni Map üretimi gibi kalan işlemlerin maliyeti vardır. Bu iyileştirme HTTP hızını garanti etmez.
- Verimlilik geçmişi yeni `tosun_terrain_efficiency_r2_v1_` hesap anahtarında, bu cihazda saklanır. Koordinat, rota adı, güzergâh kimliği, API anahtarı veya araç kaydı içermez; işlem zamanı ve sayısal performans verileri vardır. Firebase, araç JSON yedeği ve GitHub'a aktarılmaz; hesaplar/cihazlar arasında senkronize edilmez. Kalıcı rakım saklama kapalı olsa da bağımsız, konumsuz verimlilik istatistiği tutulur. Depo yoksa oturum istatistiği kullanılır.
- **Yalnız verimlilik geçmişini sil** istatistikleri siler, rakım ve kota kayıtlarına dokunmaz. Kalıcı rakım silme düğmesi koordinatları siler, konumsuz geçmişi ve kota kayıtlarını değiştirmez. Çıkışta açık ekran/harita ve hesapla ilgili geçici veri temizlenir. Desteklenen tarayıcılarda Web Locks, kalıcı istatistik güncellemelerini sekmeler arasında sıralar; desteklenmeyen ortamlarda eşzamanlı yazma riski vardır.

## Kabul testi
1. Sürüm, kalıcı saklama onayı ve eski rakım sayısını kontrol edin. Sayaçları ve site verisini silmeyin.
2. Verimlilik merkezini açın. Henüz r2 hesabı yapılmadıysa eşleşme oranı '—' ve geçmiş boş olmalıdır; mevcut rakım kapasitesi yine görünür.
3. OSRM + Open-Meteo + Dengeli ile önceden hesaplanmış bir rotayı normal planlayın. Ön planlama satırında toplam, önbellek, yeni koordinat, HTTP ve süreleri not edin.
4. Bir ara veya DC durağı ekleyip yeniden planlayın, ardından hassas nihai kontrolü tamamlayın. Nihai doğrulama ayrı satırda görünmelidir.
5. Sağlayıcı karşılaştırması yapın; hazır profil tekrar kullanılırsa yeni bir koordinat tasarrufu yazılmamalıdır.
6. Sayfayı yenileyip aynı hesabı açın. Geçmiş ve rakım noktaları korunmalı, normal rota hesabı geçerli önbelleği kullanmalıdır.
7. Yerel koordinat haritasını açın, yaş filtresini ve yakınlaştırmayı deneyin. Kota sayaçları yalnız paneli açtığınız için artmamalıdır.
8. Hesap çıkışıyla harita ve geçmiş görünümü temizlenmelidir. İstatistikleri silmek isterseniz rakım sayısı ve kota sayaçlarının değişmediğini kontrol edin.

## Teknik doğrulama
49 Node test dosyası ve altı Chromium test paketi; taklit servis yanıtları ve simüle tarayıcı deposu. Yeni testte adaptif ikinci turda çift sayım engellendi; başarısız/iptal istek, aşama ayrımı, eski anahtarların okunması, süre sonu, hesap ayrımı, geçmiş sınırı ve bağımsız silme sınandı. Sağlayıcı yönetimi tarayıcı testinde gerçek Worker'lı ön plan, zorunlu DC duraklı nihai dinamik kontrol ve hazır profil karşılaştırması ayrı sayaçlara yazıldı. Yeni ekran testinde yeniden açılan sayfa dört noktanın tamamını önbellekten aldı (0 rakım HTTP). Harita filtreleri ve yenileme ağ isteği yaratmadı. Gerçek tarayıcı deposu, Web Locks davranışı, iPhone/PWA ve canlı sağlayıcı kabulü bu ortamda doğrulanmadı. 30.000 nokta içeren sentetik Node belleği üzerinde 30 sıcak 100-nokta okumasının üç tekrar medyanı yaklaşık r1 955 ms ve r2 0,23 ms idi; bu dar CPU testi gerçek tarayıcı veya ağ süresi değildir.
