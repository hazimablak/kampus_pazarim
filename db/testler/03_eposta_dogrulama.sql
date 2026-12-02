-- =====================================================================
--  0003: giriş adresi serbest, okul adresi üniversiteye ait olmalı ve tek hesapta kullanılabilir
-- =====================================================================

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

DO $$
DECLARE
    siirt  INT := (SELECT id FROM universite WHERE eposta_alan_adi = 'siirt.edu.tr');
    hash   TEXT := (SELECT sifre_hash FROM kullanici LIMIT 1);
    yeni   INT;
BEGIN
    -- Gmail ile kayıt serbest
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash)
    VALUES (siirt, 'Gmail Kişi', 'gmailkisi@gmail.com', hash) RETURNING id INTO yeni;
    -- okul adresi doğru alan adıyla eklenebilir
    UPDATE kullanici SET ogrenci_eposta = 'gmailkisi@ogr.siirt.edu.tr', ogrenci_dogrulama_tarihi = now() WHERE id = yeni;
    -- aynı okul adresi ikinci hesapta kullanılamaz (büyük harfle de)
    PERFORM pg_temp.hata_bekle('aynı okul adresi iki hesapta', '23505', format(
        'INSERT INTO kullanici (universite_id, ad_soyad, eposta, ogrenci_eposta, sifre_hash) VALUES (%s, %L, %L, %L, %L)',
        siirt, 'İkinci Kişi', 'ikinci@gmail.com', 'GMAILKISI@ogr.siirt.edu.tr', hash));
    PERFORM pg_temp.hata_bekle('edu.tr olmayan okul adresi', '23514',
        format('UPDATE kullanici SET ogrenci_eposta = %L WHERE id = %s', 'x@gmail.com', yeni));
    PERFORM pg_temp.hata_bekle('okul adresi olmadan doğrulanmış öğrenci', '23514',
        format('UPDATE kullanici SET ogrenci_eposta = NULL WHERE id = %s', yeni));
    -- üniversite değişirse okul adresi yeni üniversiteye uymalı
    PERFORM pg_temp.hata_bekle('başka üniversiteye taşınma', '23514',
        format('UPDATE kullanici SET universite_id = (SELECT id FROM universite WHERE eposta_alan_adi = %L) WHERE id = %s',
               'batman.edu.tr', yeni));

    -- Doğrulama kodu kuralları
    PERFORM pg_temp.hata_bekle('bilinmeyen amaç', '23514', format(
        'INSERT INTO dogrulama_kodu (kullanici_id, amac, eposta, kod_hash, son_kullanma) VALUES (%s, %L, %L, %L, now() + interval %L)',
        yeni, 'reklam', 'a@b.c', repeat('a', 64), '15 minutes'));
    PERFORM pg_temp.hata_bekle('kodun kendisi saklanamaz', '23514', format(
        'INSERT INTO dogrulama_kodu (kullanici_id, amac, eposta, kod_hash, son_kullanma) VALUES (%s, %L, %L, %L, now() + interval %L)',
        yeni, 'eposta', 'a@b.c', '123456', '15 minutes'));
    PERFORM pg_temp.hata_bekle('süresi geçmişte', '23514', format(
        'INSERT INTO dogrulama_kodu (kullanici_id, amac, eposta, kod_hash, son_kullanma) VALUES (%s, %L, %L, %L, now() - interval %L)',
        yeni, 'eposta', 'a@b.c', repeat('a', 64), '1 minute'));
    -- kullanıcı silinince kodları da silinir
    INSERT INTO dogrulama_kodu (kullanici_id, amac, eposta, kod_hash, son_kullanma)
    VALUES (yeni, 'sifre', 'gmailkisi@gmail.com', repeat('b', 64), now() + interval '15 minutes');
    DELETE FROM kullanici WHERE id = yeni;
    ASSERT NOT EXISTS (SELECT 1 FROM dogrulama_kodu WHERE kod_hash = repeat('b', 64)), 'kodlar silinmeli';

    -- Demo hesapları doğrulanmış
    ASSERT NOT EXISTS (SELECT 1 FROM kullanici WHERE ogrenci_dogrulama_tarihi IS NULL), 'demo hesapları doğrulanmış olmalı';
END $$;
