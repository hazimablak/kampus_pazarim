-- =====================================================================
--  0002 — Google Play için kullanıcı güvenliği + arama index'i
--   1) Kullanıcı engelleme (kullanici_engel) ve teklif engeli trigger'ı
--   2) Hesap silme: kişisel veri anonimleştirilir, işlem geçmişi korunur
--   3) Görsel adresi: kendi dosya depomuz (yerel geliştirmede /yuklemeler, demo verisinde /demo)
--   4) Metin araması için trigram index (ILIKE '%...%' sıralı taramaya düşmesin)
-- =====================================================================

-- 1) ENGELLEME -----------------------------------------------------------
-- Engelleyen, engellenenin ilanlarını görmez; ikisi arasında teklif verilemez (iki yönde).
CREATE TABLE kullanici_engel (
    engelleyen_id    INT         NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    engellenen_id    INT         NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (engelleyen_id, engellenen_id),
    CONSTRAINT chk_engel_kendisi CHECK (engelleyen_id <> engellenen_id)
);
CREATE INDEX ix_engel_engellenen ON kullanici_engel (engellenen_id);

-- K7: Aralarında engel olan iki kullanıcı birbirinin ilanına teklif veremez
CREATE FUNCTION fn_teklif_engel_kontrol() RETURNS trigger AS $$
DECLARE
    v_satici INT;
BEGIN
    SELECT satici_id INTO v_satici FROM ilan WHERE id = NEW.ilan_id;
    IF EXISTS (SELECT 1 FROM kullanici_engel
                WHERE (engelleyen_id = v_satici AND engellenen_id = NEW.alici_id)
                   OR (engelleyen_id = NEW.alici_id AND engellenen_id = v_satici)) THEN
        RAISE EXCEPTION 'Bu kullanıcıyla aranızda engel olduğu için teklif verilemez.' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_teklif_engel_kontrol
    BEFORE INSERT ON teklif
    FOR EACH ROW EXECUTE FUNCTION fn_teklif_engel_kontrol();

-- 2) HESAP SİLME ---------------------------------------------------------
-- Silinen hesap satırı kalır (işlem ve değerlendirme geçmişi bozulmasın) ama ad, e-posta ve
-- şifre anonimleştirilir; hesap kalıcı olarak pasiftir. Askıya alınmış hesaptan bu kolonla ayrılır.
ALTER TABLE kullanici ADD COLUMN silinme_tarihi TIMESTAMPTZ;
ALTER TABLE kullanici ADD CONSTRAINT chk_kullanici_silinme CHECK (silinme_tarihi IS NULL OR NOT aktif_mi);

-- 3) GÖRSEL ADRESİ -------------------------------------------------------
-- Canlıda yalnızca https (Vercel Blob; alan adı servis katmanında ayrıca doğrulanır).
-- Yerel geliştirme ve demo verisi kendi sunucumuzdaki sabit klasörlerden gelir.
ALTER TABLE ilan_gorseli DROP CONSTRAINT chk_gorsel_url;
ALTER TABLE ilan_gorseli ADD CONSTRAINT chk_gorsel_url
    CHECK (url ~ '^https://[^\s"<>]+$' OR url ~ '^/(yuklemeler|demo)/[A-Za-z0-9._-]+$');

-- 4) ARAMA ---------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX ix_ilan_aktif_baslik_trgm   ON ilan USING gin (baslik gin_trgm_ops)   WHERE durum = 'aktif';
CREATE INDEX ix_ilan_aktif_aciklama_trgm ON ilan USING gin (aciklama gin_trgm_ops) WHERE durum = 'aktif';
