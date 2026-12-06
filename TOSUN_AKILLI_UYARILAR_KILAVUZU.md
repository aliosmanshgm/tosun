# TOSUN v0.26.0e — Akıllı Uyarılar ve Kişiselleştirme

## Kurulum
v0.26.0d üzerine bu fark paketinin dosyalarını uygulayın. Önce JSON yedeği alın. Firebase ayarları, mevcut veri, yerel depolama ve IndexedDB'yi silmeyin. Servis çalışanı önbellek sürümü güncellendi. Alt bilgide v0.26.0e görünmelidir.

## Uyarı eşikleri
Dashboard > Yaklaşan görevler > Uyarı eşikleri veya Diğer > Görev merkezi > Akıllı uyarı eşikleri. Erken/öncelikli eşiklerin her biri ayrı ayarlanır. Gün 0–365, km 0–20.000 (tam sayı). Öncelikli değer erken değeri aşamaz. 0 yalnızca sınır anındaki ve aşılmış koşulları kapsar. Tarih veya km koşullarından biri karşılanırsa en yüksek seviye uygulanır. Ayarlar kaynağın vade veya kilometre sınırını değiştirmez.

| Kategori | Erken uyarı (gün / km) | Öncelikli (gün / km) |
|---|---|---|
| Bakım | 60 / 5.000 | 15 / 1.000 |
| Muayene, trafik, kasko, MTV | 30 / — | 7 / — |
| Araç garantisi, batarya garantisi, ek teminat | 90 / 5.000 | 30 / 1.000 |
| Yol yardım | 30 / 3.000 | 7 / 1.000 |
| Servis, lastik | 30 / — | 7 / — |
| Kişisel görev | 30 / 3.000* | 7 / 1.000* |

*Eski genel `warnKm` tercihi korunur ve kişisel görev varsayılanı olarak kullanılır; öncelikli km değeri erken eşikten büyük olamaz. Kategoriye özel tercih girilirse o tercih önceliklidir. Genel takip penceresi (30/60/90/180/365 gün) yakın listede planlı tarihleri de gösterir; kritik/erken uyarıları gizlemez. Kayıtlı tarih ve km sınırları üreticinin veya resmi merciin gerekliliklerinden ayrı tutulur. Kaynak modüller kendi geçerlilik ve erken uyarı bilgilerini korur; yeni eşikler ortak görev ve Dashboard uyarı özetini yönetir.

### Öncelik ve kaynak güvenliği
- Tarih geçtiğinde, km sınırına ulaşıldığında veya kaynak kritik durum bildirirse kritik; öncelikli eşiğe giren kayıt da kritik/öncelikli gösterilir. Bugün son gün ifadesi, tarih geçmeden gecikme iddiasında bulunmaz.
- Kritik otomatik kaynak uyarısı kapatılmış veya ertelenmiş olsa bile Dashboard ve açık/acil listelerde kalır. Teyit durumu tamamlanan/ertelenen filtrelerinde de bulunur; bu nedenle sayaçlar örtüşebilir. Gerçek işlem kaynak kayıtta tamamlanmalıdır. Kişisel görevler normal kullanıcı kontrolünü korur.
- Kayıtlı gelecek poliçesi bugün geçerli bir poliçe olduğunu kanıtlamaz; kayıtlı poliçeler arasında boşluk varsa açıkça uyarı verilir. Hiç poliçe girilmemişse mevcut dosya kartında kayıt eksikliği görülür, gerçek hayatta sigortasız olunduğu iddia edilmez.
- Görev merkezi ve dashboard aynı güncel kayıtlı km hesabını kullanır. Bilinmeyen km sıfır sayılmaz; bilinen mutlak sınır gösterilir. Yeni kapatma/erteleme teyitlerinde mutlak km sınırı da eşleşir; kaynak km sınırı değişirse eski teyit uygulanmaz. Eski teyitler korunur.
- Kişisel göreve isteğe bağlı km sınırı eklenebilir. Hem tarih hem km varsa hangisine önce ulaşılırsa ilgili uyarı verilir. Sadece km sınırı olan uzak bir görev, sırf tarihi eksik olduğu için yakın sayılmaz.
- Uygulama açıkken gün değişimi kontrol edilir; geri dönüldüğünde yenilenir. Yeni push/e-posta sistemi yoktur. Eski .ics takvim dışa aktarımı ayrı çalışır ve otomatik senkronize olmaz.

## Görünüm tercihleri
Dashboard > Görünümü düzenle. Dengeli (onaylı V4), Kompakt, Geniş aralıklı; 3/5/8 kritik olmayan görev; başlangıç analiz dönemi; ek stres göstergesini aç/kapat. Yedi ana kart, kritik kaynak uyarıları, tarih/km, menzil, SOH, maliyetler ve maskeleme korunur. Kritik görev sayısı sınırlandırılmaz. Stres ayrıntı ekranı daima erişilebilir. Kısayollar önceki yerel anahtarında kalır. Görünüm tercihi ayrı `tosun.dashboard26.display.v1:<uid>` anahtarıyla cihaz/hesap bazında saklanır; Firebase'e aktarılmaz. Depolama başarısız olursa oturum içi kullanım ve açık uyarı. Kategori eşikleri ise mevcut `tasks.preferences.rules` içinde, normal araç veri eşitleme ve JSON yedeği kapsamında saklanır. Firebase kuralları ve veri şeması sürümü değişmedi. Görünüm tercihleri cihazlar arası eşitlenmez.

## Kabul
- Varsayılan eşikleri, özel eşik kaydetme ve kategori sıfırlamayı kontrol edin; hatalı eşik kaydedilmemeli.
- Bir kritik otomatik görevi teyit edin/erteleyin: kritik uyarı devam etmeli. Kaynak işlemi değiştirildiğinde yeni hesap yapılmalı.
- Km-only kişisel görev ekleyin. Km ve tarih sınırı olan bakım/garantide mutlak sınırları inceleyin.
- Görünümü değiştirin, 7 kartın ve tüm kritik uyarıların kaldığını kontrol edin. Mevcut kısayollar değişmemeli. Hesabı değiştirip geri gelin.
- JSON yedeğini alın; görev eşikleri ve kişisel görevler dahil olmalı. Gerçek iPhone Safari, Firebase ve canlı servisler için kullanıcı kabulü gerekir.

## Teknik kapsam
`task-center-model.js` ortak kural, öncelik, sıralama, filtre; `task-center-ui.js` kategori düzenleme, kişisel km ve teyit durumu; `phase5-model.js` / `vehicle-file-model.js` mutlak km sınırı ve eksik km ayrımı; `dashboard-v26-model.js` / `dashboard-v26-ui.js` ortak görev özetleri ve yerel görünüm; `dashboard-v26.css`, `index.html`, `sw.js` arayüz/önbellek. Testler sentetik kayıtlar, gerçek uygulama modülleri ve simüle edilmiş oturum, depolama ve dış servislerle çalışır. Yeni ağ isteği veya bildirim hizmeti eklenmedi.
