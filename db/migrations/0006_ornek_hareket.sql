-- =====================================================================
--  0006 — Örnek içerikte hareket (12 Aralık 2026)
--  Örnek hesaplar BİRBİRLERİNİN örnek ilanlarına teklif verebilir; kabul, teslim ve değerlendirme de
--  yalnızca örnek hesaplar arasında olur. Gerçek ile örnek asla karışmaz:
--    * gerçek kullanıcı örnek ilana teklif veremez (cevap gelmeyecek bir teklifi beklemesin);
--    * örnek hesap gerçek ilana teklif veremez.
--  Kaldırma fonksiyonu artık örnek alım-satımları da siler (islem → teklif RESTRICT olduğu için önce).
-- =====================================================================

CREATE OR REPLACE FUNCTION fn_ornek_teklif_engeli() RETURNS trigger AS $$
DECLARE
    v_ilan_ornek  BOOLEAN;
    v_alici_ornek BOOLEAN;
BEGIN
    SELECT k.ornek_mi INTO v_ilan_ornek FROM ilan i JOIN kullanici k ON k.id = i.satici_id WHERE i.id = NEW.ilan_id;
    SELECT ornek_mi INTO v_alici_ornek FROM kullanici WHERE id = NEW.alici_id;
    IF v_ilan_ornek AND NOT v_alici_ornek THEN
        RAISE EXCEPTION 'Bu bir örnek ilan; teklif verilemez.' USING ERRCODE = 'check_violation';
    END IF;
    IF v_alici_ornek AND NOT v_ilan_ornek THEN
        RAISE EXCEPTION 'Örnek hesaplar gerçek ilanlara teklif veremez.' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_ornek_icerigi_kaldir(OUT silinen_ilan INT, OUT silinen_kullanici INT) AS $$
BEGIN
    DELETE FROM islem
     WHERE teklif_id IN (SELECT t.id FROM teklif t JOIN ilan i ON i.id = t.ilan_id
                          JOIN kullanici k ON k.id = i.satici_id WHERE k.ornek_mi);
    DELETE FROM ilan WHERE satici_id IN (SELECT id FROM kullanici WHERE ornek_mi);
    GET DIAGNOSTICS silinen_ilan = ROW_COUNT;
    DELETE FROM kullanici WHERE ornek_mi;
    GET DIAGNOSTICS silinen_kullanici = ROW_COUNT;
END;
$$ LANGUAGE plpgsql;
