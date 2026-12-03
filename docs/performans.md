# Transaction, kilit ve index'ler

Rubrik Aşama 5 maddesi: "transaction ve index kullanımı". Bu belgede her biri gerçek sorgularla ve ölçümle gösteriliyor.

## 1. Transaction: çok tablolu yazmalar ya hep ya hiç

| İşlem | Neler birlikte yazılır | Nerede |
|---|---|---|
| İlan oluşturma | `ilan` + 1-8 `ilan_gorseli` + sıra | `servisler/ilan.ts` → `transaction()` |
| Teklif kabulü | teklif `kabul_edildi`, diğer bekleyenler `reddedildi`, ilan `rezerve`, yeni `islem`, bildirimler | `teklif_kabul_et()` PL/pgSQL fonksiyonu + servis transaction'ı |
| Teslim / iptal | işlem durumu, ilan durumu (`satildi` / `aktif`), bildirimler | `islem_tamamla()` / `islem_iptal()` |
| Hesap silme | oturumlar, favoriler, bildirimler, ilanlar, teklifler, kişisel bilgiler (anonimleştirme) | `servisler/hesap.ts` |

Herhangi bir adım hata verirse (ör. ikinci görsel geçersiz) transaction geri alınır; yarım ilan ya da görselsiz ilan kalmaz.

## 2. Kilit: aynı ilanda iki teklif aynı anda kabul edilemez

`teklif_kabul_et()` önce ilan satırını `SELECT … FOR UPDATE` ile kilitler. Satıcı iki sekmeden iki farklı teklife aynı
anda "Kabul et" derse ikinci istek birincinin bitmesini bekler, sonra ilanı `rezerve` bulur ve `409` alır. Ayrıca
`ux_teklif_tek_kabul` kısmi unique index'i (bir ilanda tek `kabul_edildi` teklif) son savunma hattıdır.

Test: `tests/entegrasyon/teklif.test.ts` → *"aynı ilanda iki teklif AYNI ANDA kabul edilirse yalnızca biri başarılı olur
(FOR UPDATE)"*. İki kabul `Promise.allSettled` ile gerçekten eşzamanlı gönderilir; biri başarılı, diğeri `CAKISMA`.

Aynı yöntem: şikâyet sonuçlandırma (`sikayetKilitle`), doğrulama kodu (`sonKod … FOR UPDATE`: aynı kod iki kez
kullanılamaz), hesap silme (`saticininIlanlariniKilitle … FOR UPDATE OF ilan`).

## 3. Index'ler

Liste ve aramalar yalnızca **aktif** ilanlara bakar. Satılmış ve kaldırılmış ilanlar zamanla tablonun çoğunluğu olacağı
için listeleme index'leri **kısmi** (`WHERE durum = 'aktif'`): hem küçük kalırlar hem de doğrudan doğru satırları tutarlar.

| Index | Tür | Hangi ekran |
|---|---|---|
| `ix_ilan_aktif_yeni (olusturma_tarihi DESC) WHERE durum='aktif'` | kısmi B-tree | Ana sayfa "en yeni" sıralaması |
| `ix_ilan_aktif_kategori_fiyat (kategori_id, fiyat) WHERE durum='aktif'` | kısmi, bileşik | Kategori + fiyat aralığı filtresi |
| `ix_ilan_aktif_baslik_trgm`, `ix_ilan_aktif_aciklama_trgm` | kısmi GIN (pg_trgm) | `ILIKE '%kelime%'` araması |
| `ux_kullanici_eposta (lower(eposta))` | ifade, unique | Giriş (büyük/küçük harf duyarsız) |
| `ux_teklif_tek_bekleyen (ilan_id, alici_id) WHERE durum='beklemede'` | kısmi unique | İş kuralı: aynı ilana tek bekleyen teklif |
| `ix_bildirim_okunmamis (kullanici_id) WHERE okundu_tarihi IS NULL` | kısmi | Menüdeki zil sayacı |
| `ix_goruntulenme_ilan_kullanici / _ziyaretci (…, zaman)` | bileşik | 30 dakikalık tekil görüntülenme kontrolü |

### Ölçüm

Demo verisinde ~20 ilan var. Bu kadar küçük tabloda PostgreSQL index yerine tüm tabloyu okur; doğru karar da budur.
Index'in etkisini görmek için `db/sunum/explain_demo.sql` bir transaction içinde **50.000 ilan** ve 2.000 kullanıcı
ekler, `EXPLAIN ANALYZE` çalıştırır, sonunda `ROLLBACK` yapar. Veritabanında iz kalmaz.

```bash
npm run db:explain      # yalnızca yerel veritabanında çalışır
```

Sonuçlar (yerel PostgreSQL 18, 50.010 ilan, 35.005'i aktif):

| Sorgu | Plan | Süre |
|---|---|---|
| 1. En yeni 24 aktif ilan | `Index Scan using ix_ilan_aktif_yeni` + `Limit` (sıralama adımı yok) | **0,07 ms** |
| 2. Kategori + 100-300 ₺ arası | `Bitmap Index Scan on ix_ilan_aktif_kategori_fiyat` | **0,30 ms** |
| 2'. Aynı sorgu, index kapalı | `Seq Scan on ilan`: 49.874 satır okunup atıldı | 8,1 ms (**~27 kat yavaş**) |
| 3. Başlıkta nadir kelime (`ILIKE '%makinesi #4999%'`) | `Bitmap Index Scan on ix_ilan_aktif_baslik_trgm` | 4-7 ms (tam tarama 20-23 ms) |
| 4. Satıcının ilanları | `Index Scan using ix_ilan_satici`; satıcı `ux_kullanici_eposta` ile bulunur | 0,04 ms |

Notlar:

- 1. sorguda index zaten `olusturma_tarihi DESC` sırasında olduğu için PostgreSQL ilk 24 satırı okuyup durur. Tablo
  büyüdükçe süre neredeyse değişmez.
- 3. sorguda planlayıcı bazen tam taramayı seçer: 50 bin satırlık tablo yalnızca 6 MB ve tamamen bellekte, tarama
  ucuz görünür. Betikteki *3b* adımı taramayı kapatıp trigram index'inin kullanılabildiğini gösterir. Çok yaygın bir
  kelimede (ör. "kitap", ilanların sekizde biri) tam tarama gerçekten daha hızlıdır; planlayıcı bunu istatistikten bilir.
- Uygulamanın gerçek arama sorgusu Drizzle ile üretilir (`src/server/depolar/ilan.ts` → `aramaKosulu`); koşullar bu
  index'lerin sütunlarıyla aynıdır.
