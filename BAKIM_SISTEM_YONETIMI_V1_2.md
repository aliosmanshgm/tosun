# TOSUN v0.56.3 — Bakım ve Sistem Yönetimi v1.2
29.12.2026

## Değişiklik
- DTC rehberindeki yetkili servis teyidi zorunlu kutusu kaldırıldı. Servise danışılması tereddüt halinde öneridir; işaretleme kısıtı değildir.
- Güncel DTC kontrol listesi 16 adımdır. Hazırlık (güvenli park, arıza kodlarının kaydı ve kritik güvenlik uyarısı bulunmaması) tamamlanınca menü ve işlem adımları sırayla etkinleşir.
- DTC rehberinin **resmî üretici talimatı olmadığı** ve 2.2.0 sürümünde birebir doğrulanmadığı uyarısı korunur. Kritik veya tekrarlayan arıza halinde işlem yapılmamalı, yetkili servisle görüşülmelidir. Kod silmek onarım değildir. Menü/düğme farklıysa işlem durdurulmalıdır.
- ECU yeniden başlatma isteğe bağlı ayrı işlemdir; resmî ECU rehberi değişmemiştir.
- Çevrimdışı DTC rehberi de aynı 16 adımı kullanır.
- Önceki v1.0/v1.1 tamamlanmış/durdurulmuş DTC kayıtları özgün listeleriyle korunur. Açık taslaklar v1.2 ile görüntülenir, eşdeğer işaretler korunur; ilk kayıtta uyarlama saklanır. v1.0 taslağında yalnız üç eşdeğer hazırlık kutusu aktarılır. Önceki sürüm bilgisi kayıt içinde tutulur.
- Firebase yapısı, diğer modüller ve araçla bağlantı göndermeyen mimari değişmemiştir.

## Kurulum
GitHub main 912f174e0ffa91117c49dbcc174b6621895133d7 (v0.56.1) üzerinde hazırlanan bu kümülatif paket v0.56.1 veya v0.56.2 üzerine yüklenebilir. Yeni sürüm v0.56.3, rehber v1.2. Mevcut JSON yedeğini alıp ZIP içeriğini klasör yapısı korunarak depo köküne yükleyin; diğer dosyaları silmeyin. Çevrimiçi yeniden açılışta sürümü kontrol edin. Doğrudan GitHub yüklemesi yapılmamıştır.

Kaynaklar önceki v1.1 kılavuzunda bulunur; kaynakların erişim ve doğrulama sınırlamaları devam eder. Model ve regresyon testleri çalıştırılmıştır. Gerçek araç/Firebase testi yapılmamıştır; mobil tarayıcı testi için çalışan Chromium gerekir.
