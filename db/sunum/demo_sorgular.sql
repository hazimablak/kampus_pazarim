-- =====================================================================
--  KAMPÜS PAZARIM — Veritabanı sunum sorguları
--
--  Nasıl kullanılır (pgAdmin 4):
--    1. Sunumdan önce terminalde:  npm run pg:baslat   ve   npm run db:reset
--       (veriyi temiz demo haline getirir; id'ler her seferinde aynı olur)
--    2. pgAdmin → kampus_pazarim → sağ tık → Query Tool → bu dosyayı aç
--    3. Göstereceğin sorguyu FAREYLE SEÇ ve F5'e bas (yalnızca seçili kısım çalışır)
--
--  Demo id'leri (db:reset sonrası):
--    Kullanıcı: 1 Admin · 2 Ayşe · 3 Mehmet · 4 Zeynep (Siirt) · 5 Emre (Batman) · 6 Elif (Dicle)
--    İlan: 1 hesap makinesi (aktif) · 2 laptop (rezerve) · 3 kitap (satıldı) · 9 AirPods (iptal → tekrar aktif)
-- =====================================================================


-- =====================================================================
--  BÖLÜM 1 — YAPI: 15 tablo, ilişkiler
-- =====================================================================

-- 1.1 Tablolar ve satır sayıları
SELECT relname AS tablo, n_live_tup AS satir_sayisi
  FROM pg_stat_user_tables
 WHERE relname <> 'sema_migration'
 ORDER BY relname;

-- 1.2 Yabancı anahtarlar: hangi tablo hangisine bağlı, silinince ne olur
SELECT tc.table_name   AS tablo,
       kcu.column_name AS kolon,
       ccu.table_name  AS bagli_oldugu_tablo,
       rc.delete_rule  AS silinince
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu       ON kcu.constraint_name = tc.constraint_name
  JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
  JOIN information_schema.referential_constraints rc  ON rc.constraint_name  = tc.constraint_name
 WHERE tc.constraint_type = 'FOREIGN KEY'
 ORDER BY tc.table_name, kcu.column_name;

-- 1.3 N:N ilişki — favori tablosu (Kullanıcı ↔ İlan), bileşik birincil anahtar
SELECT k.ad_soyad, il.baslik, f.eklenme_tarihi
  FROM favori f
  JOIN kullanici k ON k.id  = f.kullanici_id
  JOIN ilan il     ON il.id = f.ilan_id
 ORDER BY k.ad_soyad;

-- 1.4 Kendine referanslı ağaç — kategori > alt kategori
SELECT ust.ad AS ana_kategori, string_agg(alt.ad, ', ' ORDER BY alt.ad) AS alt_kategoriler
  FROM kategori ust
  LEFT JOIN kategori alt ON alt.ust_kategori_id = ust.id
 WHERE ust.ust_kategori_id IS NULL
 GROUP BY ust.ad
 ORDER BY ust.ad;


-- =====================================================================
--  BÖLÜM 2 — JOIN SORGULARI (uygulamadaki gerçek ekranlar)
-- =====================================================================

-- 2.1 Ana sayfa: Siirt kampüsündeki aktif ilanlar, satıcı, kategori ve ilk görsel ile
SELECT il.id, il.baslik, il.fiyat, il.urun_durumu,
       ust.ad || ' > ' || kat.ad AS kategori,
       k.ad_soyad AS satici,
       g.url      AS kapak_gorseli
  FROM ilan il
  JOIN kullanici k   ON k.id   = il.satici_id
  JOIN universite u  ON u.id   = k.universite_id
  JOIN kategori kat  ON kat.id = il.kategori_id
  LEFT JOIN kategori ust ON ust.id = kat.ust_kategori_id
  LEFT JOIN ilan_gorseli g ON g.ilan_id = il.id AND g.sira = 1
 WHERE il.durum = 'aktif'
   AND u.eposta_alan_adi = 'siirt.edu.tr'
   AND k.aktif_mi
 ORDER BY il.olusturma_tarihi DESC;

-- 2.2 Filtreli arama: "Elektronik" ana kategorisi (alt kategoriler dahil), 1000-10000 TL arası
SELECT il.baslik, kat.ad AS kategori, il.fiyat, il.durum
  FROM ilan il
  JOIN kategori kat ON kat.id = il.kategori_id
 WHERE (kat.id = (SELECT id FROM kategori WHERE ad = 'Elektronik')
        OR kat.ust_kategori_id = (SELECT id FROM kategori WHERE ad = 'Elektronik'))
   AND il.fiyat BETWEEN 1000 AND 10000
 ORDER BY il.fiyat;

-- 2.3 Satıcının gördüğü ekran: ilan 1'e gelen teklifler
SELECT t.id AS teklif_id, k.ad_soyad AS alici, t.tutar, t.mesaj, t.durum, t.olusturma_tarihi
  FROM teklif t
  JOIN kullanici k ON k.id = t.alici_id
 WHERE t.ilan_id = 1
 ORDER BY t.tutar DESC;

-- 2.4 Tüm işlemler: alıcı, satıcı, fiyat ve buluşma yeri (v_islem_detay görünümü)
SELECT v.islem_id, v.baslik, s.ad_soyad AS satici, a.ad_soyad AS alici,
       v.satis_fiyati, v.bulusma_noktasi, v.bulusma_zamani, v.islem_durum
  FROM v_islem_detay v
  JOIN kullanici s ON s.id = v.satici_id
  JOIN kullanici a ON a.id = v.alici_id
 ORDER BY v.islem_id;


-- =====================================================================
--  BÖLÜM 3 — GROUP BY + AGGREGATE (istatistik ve ekstra puan)
-- =====================================================================

-- 3.1 En çok ilgi gören aktif ilanlar (son 7 gün, tekil ziyaretçi; eşitlikte favori sayısı)
SELECT il.baslik,
       COUNT(DISTINCT COALESCE(g.kullanici_id::text, g.ziyaretci_id::text)) AS tekil_goruntulenme,
       (SELECT COUNT(*) FROM favori f WHERE f.ilan_id = il.id)              AS favori_sayisi
  FROM ilan il
  JOIN ilan_goruntulenme g ON g.ilan_id = il.id AND g.zaman > now() - interval '7 days'
 WHERE il.durum = 'aktif'
 GROUP BY il.id, il.baslik
 ORDER BY tekil_goruntulenme DESC, favori_sayisi DESC
 LIMIT 10;

-- 3.2 ÜNİVERSİTE BAZINDA TREND ANA KATEGORİLER (son 7 gün görüntülenme)
SELECT u.ad                              AS universite,
       COALESCE(ust.ad, kat.ad)          AS ana_kategori,
       COUNT(*)                          AS goruntulenme,
       COUNT(DISTINCT il.id)             AS ilan_sayisi
  FROM ilan_goruntulenme g
  JOIN ilan il      ON il.id  = g.ilan_id
  JOIN kullanici k  ON k.id   = il.satici_id
  JOIN universite u ON u.id   = k.universite_id
  JOIN kategori kat ON kat.id = il.kategori_id
  LEFT JOIN kategori ust ON ust.id = kat.ust_kategori_id
 WHERE g.zaman > now() - interval '7 days'
 GROUP BY u.ad, COALESCE(ust.ad, kat.ad)
 ORDER BY u.ad, goruntulenme DESC;

-- 3.3 Admin özet paneli
SELECT (SELECT COUNT(*) FROM kullanici WHERE aktif_mi)                       AS aktif_kullanici,
       (SELECT COUNT(*) FROM ilan WHERE durum = 'aktif')                     AS satistaki_ilan,
       (SELECT COUNT(*) FROM teklif WHERE durum = 'beklemede')               AS bekleyen_teklif,
       (SELECT COUNT(*) FROM islem WHERE durum = 'tamamlandi')               AS tamamlanan_satis,
       (SELECT COALESCE(SUM(satis_fiyati), 0) FROM v_islem_detay
         WHERE islem_durum = 'tamamlandi')                                   AS toplam_hacim_tl,
       (SELECT COUNT(*) FROM sikayet WHERE durum = 'acik')                   AS acik_sikayet;

-- 3.4 Kategori bazında ilan sayısı ve ortalama / en düşük / en yüksek fiyat
SELECT COALESCE(ust.ad, kat.ad)    AS ana_kategori,
       COUNT(*)                    AS ilan_sayisi,
       ROUND(AVG(il.fiyat), 2)     AS ortalama_fiyat,
       MIN(il.fiyat)               AS en_dusuk,
       MAX(il.fiyat)               AS en_yuksek
  FROM ilan il
  JOIN kategori kat ON kat.id = il.kategori_id
  LEFT JOIN kategori ust ON ust.id = kat.ust_kategori_id
 GROUP BY COALESCE(ust.ad, kat.ad)
 HAVING COUNT(*) >= 1
 ORDER BY ilan_sayisi DESC;

-- 3.5 Güven puanı: kullanıcı hakkında yapılan değerlendirmelerin ortalaması (v_kullanici_puan)
SELECT k.ad_soyad, p.degerlendirme_sayisi, p.ortalama_puan
  FROM v_kullanici_puan p
  JOIN kullanici k ON k.id = p.kullanici_id
 ORDER BY p.ortalama_puan DESC NULLS LAST;


-- =====================================================================
--  BÖLÜM 4 — VERİTABANI KURALLARI (her biri HATA vermeli — tek tek çalıştır)
--  "Uygulama hata yapsa bile veri bozulmaz": kurallar veritabanının içinde.
-- =====================================================================

-- 4.1 Üniversite dışı e-posta ile kayıt → TRIGGER reddeder
INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash)
VALUES (1, 'Sahte Kişi', 'sahte@gmail.com', (SELECT sifre_hash FROM kullanici WHERE id = 2));

-- 4.2 Şifreyi düz metin kaydetmeye çalış → CHECK reddeder (yalnızca bcrypt hash kabul)
INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash)
VALUES (1, 'Test Kişi', 'test@siirt.edu.tr', '123456');

-- 4.3 Aynı e-posta, büyük harfle → UNIQUE (lower(eposta)) reddeder
INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash)
VALUES (1, 'Kopya', 'AYSE.YILMAZ@ogr.siirt.edu.tr', (SELECT sifre_hash FROM kullanici WHERE id = 2));

-- 4.4 Ayşe kendi ilanına teklif veriyor → TRIGGER reddeder
INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (1, 2, 100);

-- 4.5 Rezerve (teklifi kabul edilmiş) ilana teklif → TRIGGER reddeder
INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (2, 6, 9200);

-- 4.6 Mehmet aynı ilana ikinci bekleyen teklif → KISMİ UNIQUE INDEX reddeder
INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (1, 3, 420);

-- 4.7 Satılmış ilanı tekrar "aktif" yapmak → DURUM MAKİNESİ reddeder
UPDATE ilan SET durum = 'aktif' WHERE id = 3;

-- 4.8 İşleme katılmamış Elif değerlendirme yazıyor → TRIGGER reddeder
INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan) VALUES (2, 6, 1);

-- 4.9 Henüz teslim edilmemiş işlemde değerlendirme → TRIGGER reddeder
INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan) VALUES (1, 4, 5);

-- 4.10 Negatif fiyat ve 6 yıldızlı puan → CHECK reddeder
UPDATE ilan SET fiyat = -50 WHERE id = 1;
UPDATE degerlendirme SET puan = 6 WHERE id = 1;

-- 4.11 Kullanıcısı olan üniversiteyi silmek → FOREIGN KEY (RESTRICT) reddeder
DELETE FROM universite WHERE id = 1;

-- 4.12 Satıcı, Batman kampüsündeki bir buluşma noktasını seçiyor → TRIGGER reddeder
SELECT teklif_kabul_et(1, 2,
       (SELECT bn.id FROM bulusma_noktasi bn JOIN universite u ON u.id = bn.universite_id
         WHERE u.eposta_alan_adi = 'batman.edu.tr' LIMIT 1),
       now() + interval '1 day');

-- 4.13 Başkasının ilanındaki teklifi kabul etmek (Mehmet, Ayşe'nin ilanı) → yetki hatası
SELECT teklif_kabul_et(1, 3, 1, now() + interval '1 day');


-- =====================================================================
--  BÖLÜM 5 — TRANSACTION: teklif kabulü tek atomik işlem
--  Bu bloğu BEGIN'den ROLLBACK'e kadar HEP BİRLİKTE seç ve çalıştır.
--  Sonunda ROLLBACK olduğu için demo verisi değişmez.
-- =====================================================================

BEGIN;

-- Önce: ilan 1 aktif, iki bekleyen teklif var
SELECT 'ÖNCE' AS an, il.durum AS ilan_durumu, t.id AS teklif, t.durum AS teklif_durumu
  FROM ilan il JOIN teklif t ON t.ilan_id = il.id WHERE il.id = 1;

-- Ayşe, Mehmet'in 400 TL teklifini kütüphane önünde yarın 14:00 için kabul ediyor
SELECT teklif_kabul_et(1, 2,
       (SELECT id FROM bulusma_noktasi WHERE universite_id = 1 AND ad = 'İhsan Süreyya Sırma Kütüphanesi önü'),
       date_trunc('day', now()) + interval '1 day 14 hours') AS olusan_islem_id;

-- Sonra: tek çağrı → teklif kabul, DİĞER teklif otomatik reddedildi, ilan rezerve, işlem oluştu
SELECT 'SONRA' AS an, il.durum AS ilan_durumu, t.id AS teklif, t.durum AS teklif_durumu
  FROM ilan il JOIN teklif t ON t.ilan_id = il.id WHERE il.id = 1;

ROLLBACK;


-- =====================================================================
--  BÖLÜM 6 — GÜVENLİK
-- =====================================================================

-- 6.1 Şifreler bcrypt hash olarak saklanır (düz şifre veritabanında yok)
SELECT ad_soyad, eposta, sifre_hash FROM kullanici ORDER BY id;

-- 6.2 SQL Injection denemesi: uygulama parametreli sorgu kullanır.
--     Saldırgan arama kutusuna  ' OR 1=1 --  yazsa bile bu bir METİN olarak aranır → 0 sonuç.
PREPARE ilan_ara(text) AS
    SELECT id, baslik FROM ilan WHERE baslik ILIKE '%' || $1 || '%';
EXECUTE ilan_ara('hesap');            -- normal arama: 1 sonuç
EXECUTE ilan_ara(''' OR 1=1 --');     -- saldırı: 0 sonuç
DEALLOCATE ilan_ara;


-- =====================================================================
--  BÖLÜM 7 — INDEX'LER
-- =====================================================================

-- 7.1 Tüm index'ler (kısmi olanlarda WHERE koşulu görünür)
SELECT tablename AS tablo, indexname AS index_adi, indexdef AS tanim
  FROM pg_indexes
 WHERE schemaname = 'public'
 ORDER BY tablename, indexname;

-- 7.2 Sorgu planı: aktif ilan listesi kısmi index'i kullanıyor
--     (Demo verisi küçük olduğu için PostgreSQL normalde tabloyu baştan okur;
--      index kullanımını göstermek için sıralı taramayı geçici kapatıyoruz.)
SET enable_seqscan = off;
EXPLAIN SELECT id, baslik FROM ilan WHERE durum = 'aktif' ORDER BY olusturma_tarihi DESC;
RESET enable_seqscan;
