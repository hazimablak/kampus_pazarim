-- =====================================================================
--  0002 migration'ının kuralları: engelleme, hesap silme kısıtı, görsel adresi
--  (yardımcılar her dosyada yeniden tanımlanır; dosyalar ayrı transaction'da koşar)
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

CREATE FUNCTION pg_temp.k(p_eposta TEXT) RETURNS INT AS $$ SELECT id FROM kullanici WHERE eposta = p_eposta $$ LANGUAGE sql;
CREATE FUNCTION pg_temp.i(p_baslik TEXT) RETURNS INT AS $$ SELECT id FROM ilan WHERE baslik LIKE p_baslik || '%' $$ LANGUAGE sql;

DO $$
DECLARE
    ayse   INT := pg_temp.k('ayse.yilmaz@ogr.siirt.edu.tr');
    mehmet INT := pg_temp.k('mehmet.demir@ogr.siirt.edu.tr');
    zeynep INT := pg_temp.k('zeynep.kaya@siirt.edu.tr');
    hesap  INT := pg_temp.i('Casio');   -- Ayşe'nin aktif ilanı
    lamba  INT := pg_temp.i('LED');     -- Mehmet'in aktif ilanı
BEGIN
    -- ---------- Engelleme ----------
    PERFORM pg_temp.hata_bekle('kendini engelleme', '23514',
        format('INSERT INTO kullanici_engel (engelleyen_id, engellenen_id) VALUES (%s, %s)', ayse, ayse));
    INSERT INTO kullanici_engel (engelleyen_id, engellenen_id) VALUES (ayse, zeynep);
    PERFORM pg_temp.hata_bekle('aynı kişiyi iki kez engelleme', '23505',
        format('INSERT INTO kullanici_engel (engelleyen_id, engellenen_id) VALUES (%s, %s)', ayse, zeynep));
    -- engellenen, engelleyenin ilanına teklif veremez (Zeynep → Ayşe'nin ilanı)
    UPDATE teklif SET durum = 'geri_cekildi' WHERE ilan_id = hesap AND alici_id = zeynep AND durum = 'beklemede';
    PERFORM pg_temp.hata_bekle('engellenen teklif veriyor', '23514',
        format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 100)', hesap, zeynep));
    -- engelleyen de engellediğinin ilanına teklif veremez (Ayşe → Zeynep'in ilanı)
    PERFORM pg_temp.hata_bekle('engelleyen teklif veriyor', '23514',
        format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 100)',
               (SELECT id FROM ilan WHERE satici_id = zeynep AND durum = 'aktif' LIMIT 1), ayse));
    -- engel yoksa teklif serbest (Ayşe → Mehmet'in lambası)
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (lamba, ayse, 120);
    -- engel kaldırılınca tekrar teklif verilebilir
    DELETE FROM kullanici_engel WHERE engelleyen_id = ayse AND engellenen_id = zeynep;
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (hesap, zeynep, 300);

    -- ---------- Hesap silme ----------
    PERFORM pg_temp.hata_bekle('silinmiş ama aktif hesap', '23514',
        format('UPDATE kullanici SET silinme_tarihi = now() WHERE id = %s', mehmet));
    UPDATE kullanici SET aktif_mi = false, silinme_tarihi = now() WHERE id = mehmet;
    PERFORM pg_temp.hata_bekle('silinmiş hesabı yeniden aktifleştirme', '23514',
        format('UPDATE kullanici SET aktif_mi = true WHERE id = %s', mehmet));

    -- ---------- Durum makinesi: kaldırılmış ilan engellenebilir, rezerve olan engellenemez ----------
    UPDATE ilan SET durum = 'engellendi' WHERE id = pg_temp.i('26 jant');
    PERFORM pg_temp.hata_bekle('rezerve ilanı engelleme', '23514',
        format('UPDATE ilan SET durum = %L WHERE id = %s', 'engellendi', pg_temp.i('Lenovo')));

    -- ---------- Görsel adresi ----------
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (hesap, '/yuklemeler/abc-123.webp', 6);
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (hesap, '/demo/ilan-1-1.webp', 7);
    PERFORM pg_temp.hata_bekle('başka yerel klasör', '23514',
        format('INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (%s, %L, 8)', hesap, '/api/gizli.webp'));
    PERFORM pg_temp.hata_bekle('klasör dışına çıkma', '23514',
        format('INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (%s, %L, 8)', hesap, '/yuklemeler/../x.webp'));
    PERFORM pg_temp.hata_bekle('javascript adresi', '23514',
        format('INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (%s, %L, 8)', hesap, 'javascript:alert(1)'));
END $$;
