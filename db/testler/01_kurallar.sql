-- =====================================================================
--  Veritabanı kural testleri — her değişmezi (invariant) kırmaya çalışır,
--  doğru SQLSTATE ile reddedildiğini doğrular. Demo verisi üzerinde çalışır,
--  sonunda ROLLBACK edilir (scripts/db.mjs test).
--
--  Kodlar: 23514 check_violation · 23505 unique_violation · 23001 restrict_violation (ON DELETE RESTRICT)
--          42501 insufficient_privilege · P0002 no_data_found
-- =====================================================================

-- Yardımcı: SQL'i çalıştır, beklenen hata kodu gelmezse testi düşür
CREATE FUNCTION pg_temp.hata_bekle(p_aciklama TEXT, p_kod TEXT, p_sql TEXT) RETURNS VOID AS $$
DECLARE
    v_geldi BOOLEAN := FALSE;
BEGIN
    BEGIN
        EXECUTE p_sql;
    EXCEPTION WHEN OTHERS THEN
        IF SQLSTATE = p_kod THEN
            v_geldi := TRUE;
        ELSE
            RAISE EXCEPTION '[%] beklenen %, gelen % (%)', p_aciklama, p_kod, SQLSTATE, SQLERRM;
        END IF;
    END;
    IF NOT v_geldi THEN
        RAISE EXCEPTION '[%] beklenen % hatası gelmedi, işlem kabul edildi', p_aciklama, p_kod;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION pg_temp.k(p_eposta TEXT) RETURNS INT AS $$ SELECT id FROM kullanici WHERE eposta = p_eposta $$ LANGUAGE sql;
CREATE FUNCTION pg_temp.i(p_baslik TEXT) RETURNS INT AS $$ SELECT id FROM ilan WHERE baslik LIKE p_baslik || '%' $$ LANGUAGE sql;

DO $$
DECLARE
    ayse   INT := pg_temp.k('ayse.yilmaz@ogr.siirt.edu.tr');
    mehmet INT := pg_temp.k('mehmet.demir@ogr.siirt.edu.tr');
    zeynep INT := pg_temp.k('zeynep.kaya@siirt.edu.tr');
    emre   INT := pg_temp.k('emre.sahin@ogr.batman.edu.tr');
    elif   INT := pg_temp.k('elif.arslan@dicle.edu.tr');
    siirt  INT := (SELECT id FROM universite WHERE eposta_alan_adi = 'siirt.edu.tr');
    hesap   INT := pg_temp.i('Casio');      -- aktif, 2 bekleyen teklif
    laptop  INT := pg_temp.i('Lenovo');     -- rezerve
    kitap   INT := pg_temp.i('Thomas');     -- satildi
    lamba   INT := pg_temp.i('LED');        -- aktif
    bisiklet INT := pg_temp.i('26 jant');   -- kaldirildi
    ps4     INT := pg_temp.i('PlayStation');-- aktif, Emre (Batman)
    siirt_nokta INT := (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt LIMIT 1);
    batman_nokta INT := (SELECT bn.id FROM bulusma_noktasi bn JOIN universite u ON u.id = bn.universite_id
                          WHERE u.eposta_alan_adi = 'batman.edu.tr' LIMIT 1);
    hash TEXT := (SELECT sifre_hash FROM kullanici WHERE id = ayse);
    kitap_islem INT := (SELECT islem_id FROM v_islem_detay WHERE ilan_id = kitap);
    laptop_islem INT := (SELECT islem_id FROM v_islem_detay WHERE ilan_id = laptop AND islem_durum = 'bekliyor');
    bekleyen INT := (SELECT id FROM teklif WHERE ilan_id = hesap AND alici_id = mehmet);
    t1 INT; t2 INT; yeni_islem INT;
BEGIN
    -- ---------- Kullanıcı ----------
    -- 0003'ten beri alan adı kuralı okul adresinde (ogrenci_eposta); giriş adresi Gmail olabilir
    PERFORM pg_temp.hata_bekle('okul adresi başka alan adı', '23514', format(
        'INSERT INTO kullanici (universite_id, ad_soyad, eposta, ogrenci_eposta, sifre_hash) VALUES (%s, %L, %L, %L, %L)',
        siirt, 'Test Kişi', 'test@gmail.com', 'test@batman.edu.tr', hash));
    PERFORM pg_temp.hata_bekle('okul adresi benzer ama yanlış alan adı', '23514', format(
        'INSERT INTO kullanici (universite_id, ad_soyad, eposta, ogrenci_eposta, sifre_hash) VALUES (%s, %L, %L, %L, %L)',
        siirt, 'Test Kişi', 'test@gmail.com', 'test@sahtesiirt.edu.tr', hash));
    PERFORM pg_temp.hata_bekle('düz metin şifre', '23514', format(
        'INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash) VALUES (%s, %L, %L, %L)',
        siirt, 'Test Kişi', 'test@siirt.edu.tr', 'Demo1234'));
    PERFORM pg_temp.hata_bekle('aynı e-posta farklı harf büyüklüğü', '23505', format(
        'INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash) VALUES (%s, %L, %L, %L)',
        siirt, 'Test Kişi', 'AYSE.YILMAZ@ogr.siirt.edu.tr', hash));
    PERFORM pg_temp.hata_bekle('geçersiz rol', '23514', format(
        'INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, rol) VALUES (%s, %L, %L, %L, %L)',
        siirt, 'Test Kişi', 'test2@siirt.edu.tr', hash, 'superadmin'));
    -- alt alan adı geçerli olmalı (hata beklenmez)
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, ogrenci_eposta, sifre_hash)
    VALUES (siirt, 'Alt Alan', 'alt@ogr.siirt.edu.tr', 'alt@ogr.siirt.edu.tr', hash);
    PERFORM pg_temp.hata_bekle('üniversite alan adı .edu.tr değil', '23514',
        $q$INSERT INTO universite (ad, sehir, eposta_alan_adi) VALUES ('Sahte', 'X', 'gmail.com')$q$);
    PERFORM pg_temp.hata_bekle('kullanıcısı olan üniversite silinemez', '23001',
        format('DELETE FROM universite WHERE id = %s', siirt));

    -- ---------- İlan ----------
    PERFORM pg_temp.hata_bekle('negatif fiyat', '23514', format('UPDATE ilan SET fiyat = -1 WHERE id = %s', hesap));
    PERFORM pg_temp.hata_bekle('çok kısa başlık', '23514', format('UPDATE ilan SET baslik = %L WHERE id = %s', '  a ', hesap));
    PERFORM pg_temp.hata_bekle('satildi → aktif geçişi', '23514', format('UPDATE ilan SET durum = %L WHERE id = %s', 'aktif', kitap));
    PERFORM pg_temp.hata_bekle('kaldirildi → rezerve geçişi', '23514', format('UPDATE ilan SET durum = %L WHERE id = %s', 'rezerve', bisiklet));
    PERFORM pg_temp.hata_bekle('9. görsel', '23514', format('INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (%s, %L, 9)', hesap, 'https://x.y/z.jpg'));
    PERFORM pg_temp.hata_bekle('http görsel', '23514', format('INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (%s, %L, 5)', hesap, 'http://x.y/z.jpg'));
    PERFORM pg_temp.hata_bekle('aynı sırada iki görsel', '23505', format('INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (%s, %L, 1)', hesap, 'https://x.y/z.jpg'));
    PERFORM pg_temp.hata_bekle('ilanı olan kategori silinemez', '23001',
        format('DELETE FROM kategori WHERE id = (SELECT kategori_id FROM ilan WHERE id = %s)', hesap));
    -- engellendi son durumdur
    UPDATE ilan SET durum = 'engellendi' WHERE id = lamba;
    PERFORM pg_temp.hata_bekle('engellendi → aktif geçişi', '23514', format('UPDATE ilan SET durum = %L WHERE id = %s', 'aktif', lamba));

    -- ---------- Teklif ----------
    PERFORM pg_temp.hata_bekle('kendi ilanına teklif', '23514', format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 100)', hesap, ayse));
    PERFORM pg_temp.hata_bekle('rezerve ilana teklif', '23514', format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 100)', laptop, elif));
    PERFORM pg_temp.hata_bekle('kaldırılmış ilana teklif', '23514', format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 100)', bisiklet, elif));
    PERFORM pg_temp.hata_bekle('ikinci bekleyen teklif', '23505', format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 410)', hesap, mehmet));
    PERFORM pg_temp.hata_bekle('sıfır tutar', '23514', format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 0)', hesap, elif));
    PERFORM pg_temp.hata_bekle('reddedilmiş teklifi kabul etme', '23514',
        format('UPDATE teklif SET durum = %L WHERE ilan_id = %s AND durum = %L', 'kabul_edildi', laptop, 'reddedildi'));

    -- Aynı ilanda iki kabul: kısmi unique index çifte satışı engeller (trigger'ı atlayarak doğrudan dene)
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (ps4, ayse, 6000) RETURNING id INTO t1;
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (ps4, elif, 6100) RETURNING id INTO t2;
    UPDATE teklif SET durum = 'kabul_edildi' WHERE id = t1;
    PERFORM pg_temp.hata_bekle('aynı ilanda ikinci kabul', '23505', format('UPDATE teklif SET durum = %L WHERE id = %s', 'kabul_edildi', t2));
    UPDATE teklif SET durum = 'iptal' WHERE id = t1;

    -- ---------- teklif_kabul_et fonksiyonu ----------
    PERFORM pg_temp.hata_bekle('olmayan teklif', 'P0002', format('SELECT teklif_kabul_et(-1, %s, %s, now() + interval %L)', ayse, siirt_nokta, '1 day'));
    PERFORM pg_temp.hata_bekle('başkası kabul ediyor', '42501', format('SELECT teklif_kabul_et(%s, %s, %s, now() + interval %L)', bekleyen, mehmet, siirt_nokta, '1 day'));
    PERFORM pg_temp.hata_bekle('geçmiş buluşma zamanı', '23514', format('SELECT teklif_kabul_et(%s, %s, %s, now() - interval %L)', bekleyen, ayse, siirt_nokta, '1 hour'));
    PERFORM pg_temp.hata_bekle('buluşma noktası eksik', '23514', format('SELECT teklif_kabul_et(%s, %s, NULL, now() + interval %L)', bekleyen, ayse, '1 day'));
    PERFORM pg_temp.hata_bekle('başka kampüsün buluşma noktası', '23514', format('SELECT teklif_kabul_et(%s, %s, %s, now() + interval %L)', bekleyen, ayse, batman_nokta, '1 day'));

    -- Başarılı kabul: diğer bekleyen teklif reddedilir, ilan rezerve olur
    yeni_islem := teklif_kabul_et(bekleyen, ayse, siirt_nokta, now() + interval '1 day');
    ASSERT (SELECT durum FROM ilan WHERE id = hesap) = 'rezerve', 'kabul sonrası ilan rezerve olmalı';
    ASSERT (SELECT durum FROM teklif WHERE id = bekleyen) = 'kabul_edildi', 'teklif kabul_edildi olmalı';
    ASSERT NOT EXISTS (SELECT 1 FROM teklif WHERE ilan_id = hesap AND durum = 'beklemede'), 'bekleyen teklif kalmamalı';
    ASSERT (SELECT count(*) FROM teklif WHERE ilan_id = hesap AND durum = 'reddedildi') = 1, 'diğer teklif reddedilmeli';
    PERFORM pg_temp.hata_bekle('rezerve ilanda ikinci kabul', '23514',
        format('SELECT teklif_kabul_et(%s, %s, %s, now() + interval %L)',
               (SELECT id FROM teklif WHERE ilan_id = hesap AND durum = 'reddedildi'), ayse, siirt_nokta, '1 day'));

    -- ---------- İşlem ----------
    PERFORM pg_temp.hata_bekle('taraf olmayan tamamlıyor', '42501', format('SELECT islem_tamamla(%s, %s)', yeni_islem, elif));
    PERFORM pg_temp.hata_bekle('taraf olmayan iptal ediyor', '42501', format('SELECT islem_iptal(%s, %s)', yeni_islem, elif));
    PERFORM pg_temp.hata_bekle('tamamlanmış işlemi iptal', '23514', format('SELECT islem_iptal(%s, %s)', kitap_islem, ayse));
    PERFORM pg_temp.hata_bekle('olmayan işlem', 'P0002', format('SELECT islem_tamamla(-1, %s)', ayse));
    PERFORM pg_temp.hata_bekle('bekleyen olmayan tekliften işlem', '23514',
        format('INSERT INTO islem (teklif_id, bulusma_zamani) VALUES (%s, now())', (SELECT id FROM teklif WHERE ilan_id = hesap AND durum = 'reddedildi')));
    PERFORM pg_temp.hata_bekle('aynı tekliften ikinci işlem', '23505',
        format('INSERT INTO islem (teklif_id, bulusma_zamani) VALUES (%s, now())', bekleyen));
    PERFORM pg_temp.hata_bekle('işlem noktasını başka kampüse taşıma', '23514',
        format('UPDATE islem SET bulusma_noktasi_id = %s WHERE id = %s', batman_nokta, yeni_islem));

    -- İptal: ilan tekrar aktif, teklif iptal
    PERFORM islem_iptal(yeni_islem, mehmet);
    ASSERT (SELECT durum FROM ilan WHERE id = hesap) = 'aktif', 'iptal sonrası ilan aktif olmalı';
    ASSERT (SELECT durum FROM teklif WHERE id = bekleyen) = 'iptal', 'iptal sonrası teklif iptal olmalı';
    ASSERT (SELECT sonuclanma_tarihi IS NOT NULL FROM islem WHERE id = yeni_islem), 'sonuçlanma tarihi yazılmalı';

    -- ---------- Değerlendirme ----------
    PERFORM pg_temp.hata_bekle('bekleyen işlemde değerlendirme', '23514',
        format('INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan) VALUES (%s, %s, 5)', laptop_islem, ayse));
    PERFORM pg_temp.hata_bekle('iptal edilmiş işlemde değerlendirme', '23514',
        format('INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan) VALUES (%s, %s, 1)', yeni_islem, mehmet));
    PERFORM pg_temp.hata_bekle('üçüncü kişi değerlendiriyor', '23514',
        format('INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan) VALUES (%s, %s, 1)', kitap_islem, elif));
    PERFORM pg_temp.hata_bekle('ikinci kez değerlendirme', '23505',
        format('INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan) VALUES (%s, %s, 4)', kitap_islem, ayse));
    PERFORM pg_temp.hata_bekle('puan 6', '23514',
        format('UPDATE degerlendirme SET puan = 6 WHERE islem_id = %s', kitap_islem));

    -- ---------- Şikâyet ----------
    PERFORM pg_temp.hata_bekle('kendi ilanını şikâyet', '23514',
        format('INSERT INTO sikayet (sikayet_eden_id, ilan_id, sebep) VALUES (%s, %s, %L)', emre, ps4, 'diger'));
    PERFORM pg_temp.hata_bekle('kendini şikâyet', '23514',
        format('INSERT INTO sikayet (sikayet_eden_id, sikayet_edilen_id, sebep) VALUES (%s, %s, %L)', emre, emre, 'diger'));
    PERFORM pg_temp.hata_bekle('iki hedefli şikâyet', '23514',
        format('INSERT INTO sikayet (sikayet_eden_id, ilan_id, sikayet_edilen_id, sebep) VALUES (%s, %s, %s, %L)', ayse, ps4, emre, 'diger'));
    PERFORM pg_temp.hata_bekle('hedefsiz şikâyet', '23514',
        format('INSERT INTO sikayet (sikayet_eden_id, sebep) VALUES (%s, %L)', ayse, 'diger'));
    PERFORM pg_temp.hata_bekle('aynı hedefe ikinci açık şikâyet', '23505',
        format('INSERT INTO sikayet (sikayet_eden_id, ilan_id, sebep) VALUES (%s, %s, %L)', elif, ps4, 'dolandiricilik'));
    PERFORM pg_temp.hata_bekle('kapatılmış şikâyette tarih yok', '23514',
        format('UPDATE sikayet SET durum = %L WHERE ilan_id = %s', 'reddedildi', ps4));
    UPDATE sikayet SET durum = 'reddedildi', sonuclanma_tarihi = now() WHERE ilan_id = ps4;
    -- kapandıktan sonra aynı kişi tekrar şikâyet edebilir
    INSERT INTO sikayet (sikayet_eden_id, ilan_id, sebep) VALUES (elif, ps4, 'dolandiricilik');
    PERFORM pg_temp.hata_bekle('kapanmış şikâyeti yeniden açma', '23514',
        format('UPDATE sikayet SET durum = %L, sonuclanma_tarihi = NULL WHERE ilan_id = %s AND durum = %L', 'acik', ps4, 'reddedildi'));

    -- ---------- Oturum, bildirim, hız sınırı ----------
    PERFORM pg_temp.hata_bekle('oturum: hash biçimi', '23514',
        format('INSERT INTO oturum (kullanici_id, token_hash, son_kullanma) VALUES (%s, %L, now() + interval %L)', ayse, 'kisa', '1 day'));
    PERFORM pg_temp.hata_bekle('oturum: geçmiş son kullanma', '23514',
        format('INSERT INTO oturum (kullanici_id, token_hash, son_kullanma) VALUES (%s, %L, now() - interval %L)', ayse, repeat('a', 64), '1 day'));
    PERFORM pg_temp.hata_bekle('bildirim: hedefsiz', '23514',
        format('INSERT INTO bildirim (kullanici_id, tur) VALUES (%s, %L)', ayse, 'yeni_teklif'));
    PERFORM pg_temp.hata_bekle('bildirim: bilinmeyen tür', '23514',
        format('INSERT INTO bildirim (kullanici_id, tur, ilan_id) VALUES (%s, %L, %s)', ayse, 'reklam', hesap));
    PERFORM pg_temp.hata_bekle('hız sınırı: negatif sayaç', '23514',
        $q$INSERT INTO hiz_siniri (anahtar, pencere_baslangic, sayac) VALUES ('x', now(), -1)$q$);
    -- kullanıcı silinince oturumu da silinir
    INSERT INTO oturum (kullanici_id, token_hash, son_kullanma)
    VALUES (pg_temp.k('alt@ogr.siirt.edu.tr'), repeat('b', 64), now() + interval '30 days');
    DELETE FROM kullanici WHERE eposta = 'alt@ogr.siirt.edu.tr';
    ASSERT NOT EXISTS (SELECT 1 FROM oturum WHERE token_hash = repeat('b', 64)), 'kullanıcı silinince oturum silinmeli';

    -- ---------- Görünümler ----------
    ASSERT (SELECT ortalama_puan FROM v_kullanici_puan WHERE kullanici_id = mehmet) = 5.00, 'Mehmet puanı 5.00 olmalı';
    ASSERT (SELECT degerlendirme_sayisi FROM v_kullanici_puan WHERE kullanici_id = ayse) = 1, 'Ayşe hakkında 1 değerlendirme olmalı';
    ASSERT (SELECT degerlendirme_sayisi FROM v_kullanici_puan WHERE kullanici_id = elif) = 0, 'Elif hakkında değerlendirme olmamalı';
    ASSERT (SELECT degerlendirilen_id FROM v_degerlendirme_detay WHERE islem_id = kitap_islem AND degerlendiren_id = ayse) = mehmet,
           'Ayşe''nin değerlendirmesi Mehmet hakkında olmalı';
END $$;
