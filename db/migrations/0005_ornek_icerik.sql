-- =====================================================================
--  0005 — Etiketli örnek içerik (açılış dönemi, 12 Aralık 2026)
--  Yeni açılan pazaryeri boş görünmesin diye "Örnek ilan / Örnek hesap" etiketiyle gösterilen içerik.
--  Kurallar (yanıltmasın diye veritabanında da korunur):
--    * örnek hesap yalnızca öğrenci rolünde olur ve oturum açamaz;
--    * örnek ilana teklif verilemez, örnek hesap teklif veremez (alım-satım, puan ve yorum oluşamaz);
--    * fn_ornek_icerigi_kaldir() hepsini tek seferde siler (yönetim panelindeki düğme bunu çağırır).
--  Gerçek kullanıcı sayılarına (açılış şeridi, yönetim raporları) örnek hesaplar katılmaz: uygulama katmanında.
-- =====================================================================

ALTER TABLE kullanici
    ADD COLUMN ornek_mi BOOLEAN NOT NULL DEFAULT false,
    ADD CONSTRAINT chk_kullanici_ornek_rol CHECK (NOT ornek_mi OR rol = 'ogrenci');

CREATE FUNCTION fn_ornek_teklif_engeli() RETURNS trigger AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM ilan i JOIN kullanici k ON k.id = i.satici_id WHERE i.id = NEW.ilan_id AND k.ornek_mi) THEN
        RAISE EXCEPTION 'Bu bir örnek ilan; teklif verilemez.' USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM kullanici WHERE id = NEW.alici_id AND ornek_mi) THEN
        RAISE EXCEPTION 'Örnek hesaplar teklif veremez.' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ornek_teklif_engeli
    BEFORE INSERT ON teklif
    FOR EACH ROW EXECUTE FUNCTION fn_ornek_teklif_engeli();

CREATE FUNCTION fn_ornek_oturum_engeli() RETURNS trigger AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM kullanici WHERE id = NEW.kullanici_id AND ornek_mi) THEN
        RAISE EXCEPTION 'Örnek hesaplarla giriş yapılamaz.' USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ornek_oturum_engeli
    BEFORE INSERT ON oturum
    FOR EACH ROW EXECUTE FUNCTION fn_ornek_oturum_engeli();

-- Örnek ilanları (görsel, favori, görüntülenme, bildirim, şikâyet kayıtları CASCADE ile) ve örnek hesapları siler
CREATE FUNCTION fn_ornek_icerigi_kaldir(OUT silinen_ilan INT, OUT silinen_kullanici INT) AS $$
BEGIN
    DELETE FROM ilan WHERE satici_id IN (SELECT id FROM kullanici WHERE ornek_mi);
    GET DIAGNOSTICS silinen_ilan = ROW_COUNT;
    DELETE FROM kullanici WHERE ornek_mi;
    GET DIAGNOSTICS silinen_kullanici = ROW_COUNT;
END;
$$ LANGUAGE plpgsql;

-- Örnek ilan görselleri sitenin kendi /ornek/ klasöründen gelir (çizim, köşesinde "Örnek görsel" yazar)
ALTER TABLE ilan_gorseli DROP CONSTRAINT chk_gorsel_url;
ALTER TABLE ilan_gorseli ADD CONSTRAINT chk_gorsel_url
    CHECK (url ~ '^https://[^\s"<>]+$' OR url ~ '^/(yuklemeler|demo|ornek)/[A-Za-z0-9._-]+$');
