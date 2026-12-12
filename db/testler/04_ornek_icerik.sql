-- =====================================================================
--  0005-0006: örnek hesap giriş yapamaz; gerçek ile örnek arasında teklif olmaz, örnekler arasında olur;
--  kaldırma fonksiyonu örnek alım-satımlar dahil hepsini siler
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
    siirt   INT := (SELECT id FROM universite WHERE eposta_alan_adi = 'siirt.edu.tr');
    hash    TEXT := (SELECT sifre_hash FROM kullanici LIMIT 1);
    gercek  INT := (SELECT id FROM kullanici WHERE rol = 'ogrenci' AND NOT ornek_mi LIMIT 1);
    ornek   INT;
    ornek2  INT;
    t       INT;
    isl     INT;
    o_ilan  INT;
    g_ilan  INT := (SELECT id FROM ilan WHERE durum = 'aktif' LIMIT 1); -- demo verisindeki gerçek (örnek olmayan) ilan
    sonuc   RECORD;
BEGIN
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, eposta_dogrulama_tarihi)
    VALUES (siirt, 'Örnek Satıcı', 'ornek-test@ornek.invalid', hash, true, now()) RETURNING id INTO ornek;
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu)
    VALUES (ornek, (SELECT id FROM kategori WHERE ad = 'Laptop'), 'Örnek laptop', 'Örnek açıklama metni.', 100, 'iyi')
    RETURNING id INTO o_ilan;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (o_ilan, '/ornek/laptop.webp', 1);
    INSERT INTO favori (kullanici_id, ilan_id) VALUES (gercek, o_ilan);

    -- örnek hesap yönetici olamaz
    PERFORM pg_temp.hata_bekle('örnek yönetici', '23514', format('UPDATE kullanici SET rol = %L WHERE id = %s', 'admin', ornek));
    -- örnek hesap oturum açamaz
    PERFORM pg_temp.hata_bekle('örnek hesap oturumu', '42501', format(
        'INSERT INTO oturum (kullanici_id, token_hash, son_kullanma) VALUES (%s, %L, now() + interval %L)',
        ornek, repeat('c', 64), '1 day'));
    -- örnek ilana teklif verilemez; örnek hesap teklif veremez
    PERFORM pg_temp.hata_bekle('örnek ilana teklif', '23514',
        format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 90)', o_ilan, gercek));
    PERFORM pg_temp.hata_bekle('örnek hesabın teklifi', '23514',
        format('INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (%s, %s, 90)', g_ilan, ornek));

    -- örnekler arasında: teklif → kabul → teslim → karşılıklı değerlendirme olabilir
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi)
    VALUES (siirt, 'Örnek Alıcı', 'ornek-test-2@ornek.invalid', hash, true) RETURNING id INTO ornek2;
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (o_ilan, ornek2, 90) RETURNING id INTO t;
    isl := teklif_kabul_et(t, ornek, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt LIMIT 1),
                           now() + interval '1 hour');
    PERFORM islem_tamamla(isl, ornek2);
    INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum) VALUES (isl, ornek2, 5, 'Sorunsuz.');
    ASSERT (SELECT durum FROM ilan WHERE id = o_ilan) = 'satildi', 'örnek ilan satıldı olmalı';

    -- kaldırma: örnek ilan, görseli, favorisi, alım-satımı ve örnek hesaplar gider; gerçek veri kalır
    SELECT * INTO sonuc FROM fn_ornek_icerigi_kaldir();
    ASSERT sonuc.silinen_ilan >= 1 AND sonuc.silinen_kullanici >= 1, 'örnek ilan ve hesap silinmeli';
    ASSERT NOT EXISTS (SELECT 1 FROM kullanici WHERE ornek_mi), 'örnek hesap kalmamalı';
    ASSERT NOT EXISTS (SELECT 1 FROM ilan_gorseli WHERE ilan_id = o_ilan), 'görsel silinmeli';
    ASSERT NOT EXISTS (SELECT 1 FROM favori WHERE ilan_id = o_ilan), 'favori silinmeli';
    ASSERT NOT EXISTS (SELECT 1 FROM islem WHERE id = isl), 'örnek alım-satım silinmeli';
    ASSERT EXISTS (SELECT 1 FROM ilan WHERE id = g_ilan), 'gerçek ilan kalmalı';
END $$;
