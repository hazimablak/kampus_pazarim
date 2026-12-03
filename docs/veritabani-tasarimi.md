# Veritabanı tasarımı (şema v2)

Şemanın kaynağı `db/migrations/*.sql` dosyalarıdır (PostgreSQL 18). ER diyagramı bu veritabanından üretilir:
[`er-diyagrami.png`](er-diyagrami.png) (`npm run docs:er:png`). Aşama 1-2'de teslim edilen ilk tasarım 11 tabloydu;
v2'de oturum, hız sınırı, bildirim, şikâyet, engelleme ve doğrulama eklendi.

## Tablolar (17)

| Grup | Tablo | Ne tutar |
|---|---|---|
| Referans | `universite` | Her kampüs ayrı pazar; okul e-postasının alan adı |
| | `kategori` | Kendine referanslı ağaç: Elektronik › Laptop |
| | `bulusma_noktasi` | Kampüs içi güvenli teslim yerleri (yönetici tanımlar) |
| Kimlik | `kullanici` | Ad, giriş e-postası, bcrypt özeti, rol, doğrulama tarihleri |
| | `oturum` | Çerezdeki rastgele token'ın yalnızca SHA-256 özeti |
| | `dogrulama_kodu` | E-posta / okul / şifre sıfırlama kodlarının özeti, deneme sayısı |
| | `hiz_siniri` | Sabit pencereli istek sayacı (kaba kuvvet ve spam koruması) |
| İlan | `ilan` | Başlık, açıklama, fiyat, ürün durumu, ilan durumu |
| | `ilan_gorseli` | Bir ilana 1-8 sıralı fotoğraf |
| | `favori` | Kullanıcı N:N ilan (bileşik birincil anahtar) |
| | `ilan_goruntulenme` | Tekilleştirilmiş görüntülenme kaydı (trendler) |
| Süreç | `teklif` | Alıcının ilana önerdiği tutar ve mesaj |
| | `islem` | Kabul edilmiş teklifin buluşması ve teslimi (teklif ile 1:1) |
| | `degerlendirme` | Tamamlanan işlemde her tarafın 1-5 puanı ve yorumu |
| Destek | `bildirim` | Kime, hangi tür, hangi kayıt hakkında |
| | `sikayet` | İlan **ya da** kullanıcı şikâyeti, yönetici kararı |
| | `kullanici_engel` | Kim kimi engelledi (kullanıcı N:N kullanıcı) |

İlişki türleri: çok sayıda 1:N (`universite → kullanici`, `kullanici → ilan`, `ilan → teklif` …), N:N (`favori`,
`kullanici_engel`), 1:1 (`teklif → islem`: `islem.teklif_id` UNIQUE), kendine referans (`kategori.ust_kategori_id`).

## Normalizasyon (3NF): yazılmayan bilgi

Her tablo 1NF (atomik değerler, tekrar eden grup yok: görseller ayrı tablo), 2NF (bileşik anahtarlı `favori` ve
`kullanici_engel`'de anahtarın bir parçasına bağlı kolon yok) ve 3NF'tedir: anahtar olmayan hiçbir kolon başka bir
anahtar olmayan kolona bağlı değildir. Bunun pratik sonucu, **başka yerden türetilebilen bilginin yazılmamasıdır**:

| Yazılmayan bilgi | Neden yazılmıyor | Nereden türetiliyor |
|---|---|---|
| İlanın üniversitesi | Satıcının üniversitesidir; ayrıca yazılırsa ikisi çelişebilir (ilan → satıcı → üniversite geçişli bağımlılık) | `ilan JOIN kullanici JOIN universite` |
| İşlemin alıcısı, satıcısı, fiyatı | Teklifte (alıcı, tutar) ve ilanda (satıcı) zaten var | `v_islem_detay` görünümü |
| Değerlendirilen kişi | İşlemin karşı tarafıdır | `v_degerlendirme_detay` görünümü |
| Kullanıcının ortalama puanı | Değerlendirmelerden hesaplanır; saklanırsa her yeni puanda güncellenmesi unutulabilir | `v_kullanici_puan` görünümü (AVG, COUNT) |
| Bildirim metni | İlan başlığı değişince bildirim eskimesin; metin tür + ilgili kayıttan arayüzde üretilir | `bildirim.tur` + `ilan`/`teklif`/`islem` |
| Favori / görüntülenme / teklif sayıları | Sayaç kolonu eşzamanlı yazmada bozulur | `COUNT` alt sorguları |

## Kurallar veritabanında da var

Uygulama hata yapsa bile veri bozulmasın diye değişmez kurallar PostgreSQL'de de korunur. Her biri
`db/testler/*.sql` içinde kırılmaya çalışılarak test edilir (`npm run db:test`).

| Kural | Nasıl |
|---|---|
| Şifre düz metin yazılamaz | `CHECK (sifre_hash ~ '^\$2[aby]\$[0-9]{2}\$.{53}$')` |
| Fiyat, puan, ürün ve ilan durumu geçerli değerde | Adlandırılmış `CHECK` kısıtları (`chk_ilan_fiyat`, `chk_degerlendirme_puan` …) |
| Aynı ilana bir alıcının tek bekleyen teklifi | Kısmi unique index `ux_teklif_tek_bekleyen … WHERE durum = 'beklemede'` |
| Bir ilanda en fazla bir kabul (çifte satış imkânsız) | Kısmi unique index `ux_teklif_tek_kabul` |
| Teklif yalnızca aktif ilana; kendi ilanına teklif yok | Trigger K2 |
| Buluşma noktası satıcının kampüsünde | Trigger K3 |
| Değerlendirme yalnızca tamamlanmış işlemde, taraflarca, bir kez | Trigger K4 + unique `(islem_id, degerlendiren_id)` |
| Durum geçişleri (ör. `satildi → aktif` olamaz) | Trigger K6 (`fn_durum_gecis_kontrol`) |
| Teklif kabulü atomik ve kilitli | `teklif_kabul_et()` fonksiyonu, `FOR UPDATE` |

## Tasarım gerekçeleri (kısa)

1. **Kabulde ilan "rezerve", teslimde "satıldı".** Buluşma gerçekleşmezse ilan satışa geri döner; diğer alıcılara
   haber gider. Hemen "satıldı" yapmak gerçek hayattaki yarım kalan buluşmaları kaybederdi.
2. **Oturum veritabanında, JWT değil.** Çıkışta ya da yönetici askıya aldığında satır silinir, oturum anında biter.
   Token'ın yalnızca özeti tutulduğu için veritabanı sızsa da oturum çalınamaz.
3. **Hesap silmede satır silinmez, anonimleşir.** Tamamlanmış alım-satım ve değerlendirmeler karşı tarafın
   geçmişidir; ad, e-posta ve şifre geri döndürülemez biçimde silinir.
4. **Para `NUMERIC(10,2)`.** Kayan nokta para için yanlış yuvarlar.
5. **Kısmi index'ler.** Listeleme yalnızca aktif ilanlara bakar; ölçüm için [`performans.md`](performans.md).
