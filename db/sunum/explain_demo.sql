-- =====================================================================
--  KAMPÜS PAZARIM — Index'ler işe yarıyor mu? (EXPLAIN ANALYZE gösterimi)
--
--  Demo verisinde ~20 ilan var; bu kadar küçük tabloda PostgreSQL index yerine tüm tabloyu okur (doğrusu da bu).
--  Bu betik bir TRANSACTION içinde 50.000 ilan ve 2.000 kullanıcı ekler, sorguları ölçer, sonunda ROLLBACK
--  yapar: veritabanında iz kalmaz.
--
--  Çalıştırma:  npm run db:explain   (yalnızca YEREL veritabanında; pgAdmin Query Tool'da F5 ile de çalışır)
--  Sonuçların yorumu: docs/performans.md
-- =====================================================================

BEGIN;

-- Sahte kullanıcılar (geçerli biçimde bir bcrypt özeti: CHECK kısıtı düz şifreye izin vermez)
INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash)
SELECT 1 + (g % 4), 'Yük Testi ' || g, 'yuk' || g || '@ogr.siirt.edu.tr',
       '$2a$10$abcdefghijklmnopqrstuuabcdefghijklmnopqrstuvwxyz01234'
  FROM generate_series(1, 2000) AS g;

-- 50.000 ilan: %70 aktif, kalanı satıldı/kaldırıldı; kategoriler ve fiyatlar dağınık, tarihler son 1 yıl
INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, durum, olusturma_tarihi)
SELECT k.id,
       (SELECT id FROM kategori WHERE ust_kategori_id IS NOT NULL ORDER BY id OFFSET (g % 12) LIMIT 1),
       (ARRAY['Lineer cebir kitabı', 'Bilimsel hesap makinesi', 'Çalışma masası', 'Bisiklet', 'Kulaklık',
              'Laptop standı', 'Kimya laboratuvar önlüğü', 'Mini buzdolabı'])[1 + g % 8] || ' #' || g,
       'Yük testi ilanı', (10 + (g * 37) % 5000)::numeric, 'iyi',
       (ARRAY['aktif','aktif','aktif','aktif','aktif','aktif','aktif','satildi','satildi','kaldirildi'])[1 + g % 10],
       now() - make_interval(mins => (g * 11) % 525600)
  FROM generate_series(1, 50000) AS g
  JOIN LATERAL (SELECT id FROM kullanici WHERE eposta = 'yuk' || (1 + g % 2000) || '@ogr.siirt.edu.tr') k ON true;

ANALYZE kullanici;
ANALYZE ilan;

SELECT count(*) FILTER (WHERE durum = 'aktif') AS aktif_ilan, count(*) AS toplam_ilan FROM ilan;

-- === 1) Ana sayfa: en yeni 24 aktif ilan  → ix_ilan_aktif_yeni (kısmi index, sıralı okuma, sort yok)
EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)
SELECT id, baslik, fiyat FROM ilan WHERE durum = 'aktif' ORDER BY olusturma_tarihi DESC LIMIT 24;

-- === 2) Kategori + fiyat aralığı filtresi  → ix_ilan_aktif_kategori_fiyat
EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)
SELECT id, baslik, fiyat FROM ilan
 WHERE durum = 'aktif'
   AND kategori_id = (SELECT id FROM kategori WHERE ust_kategori_id IS NOT NULL ORDER BY id LIMIT 1)
   AND fiyat BETWEEN 100 AND 300;

-- === 3) Başlıkta nadir bir kelime (ILIKE %...%): planlayıcının seçimi
EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)
SELECT id, baslik FROM ilan WHERE durum = 'aktif' AND baslik ILIKE '%makinesi #4999%';

-- === 3b) Aynı sorgu, tam tablo taraması kapalıyken → ix_ilan_aktif_baslik_trgm (pg_trgm GIN)
SET LOCAL enable_seqscan = off;
EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)
SELECT id, baslik FROM ilan WHERE durum = 'aktif' AND baslik ILIKE '%makinesi #4999%';
SET LOCAL enable_seqscan = on;

-- === 4) Satıcının ilanları (profil sayfası)  → ix_ilan_satici
EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)
SELECT id, baslik FROM ilan WHERE satici_id = (SELECT id FROM kullanici WHERE lower(eposta) = 'yuk7@ogr.siirt.edu.tr');

-- === Karşılaştırma: aynı 2. sorgu index KAPALIYKEN (tüm tablo okunur)
SET LOCAL enable_indexscan = off;
SET LOCAL enable_bitmapscan = off;
EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)
SELECT id, baslik, fiyat FROM ilan
 WHERE durum = 'aktif'
   AND kategori_id = (SELECT id FROM kategori WHERE ust_kategori_id IS NOT NULL ORDER BY id LIMIT 1)
   AND fiyat BETWEEN 100 AND 300;

ROLLBACK;
