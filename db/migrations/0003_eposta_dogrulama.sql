-- =====================================================================
--  0003 — E-posta doğrulama ve öğrenci doğrulaması
--
--  Sorun: kayıt yalnızca alan adına bakıyordu; başkasının okul adresiyle hesap açılabiliyordu.
--  Ayrıca öğrencilerin çoğu okul mailini günlük kullanmıyor.
--  Çözüm: iki ayrı adres, iki ayrı doğrulama.
--    kullanici.eposta          → giriş adresi (Gmail de olabilir); kodla doğrulanır
--    kullanici.ogrenci_eposta  → okul adresi; bir kez kodla doğrulanır, "doğrulanmış öğrenci" rozetini verir.
--                                İlan ve teklif için şart. Kayıtta okul adresi girildiyse ikisi aynıdır.
--  Okul adresinin üniversite alan adıyla bitme kuralı (K1) giriş adresinden öğrenci adresine taşınır.
-- =====================================================================

ALTER TABLE kullanici
    ADD COLUMN eposta_dogrulama_tarihi  TIMESTAMPTZ,
    ADD COLUMN ogrenci_eposta           VARCHAR(150),
    ADD COLUMN ogrenci_dogrulama_tarihi TIMESTAMPTZ;

ALTER TABLE kullanici
    ADD CONSTRAINT chk_kullanici_ogrenci_eposta
        CHECK (ogrenci_eposta IS NULL OR ogrenci_eposta ~ '^[^@\s]+@[^@\s]+\.edu\.tr$'),
    -- Doğrulanmış öğrenci olmak için doğrulanmış bir okul adresi gerekir
    ADD CONSTRAINT chk_kullanici_ogrenci_dogrulama
        CHECK (ogrenci_dogrulama_tarihi IS NULL OR ogrenci_eposta IS NOT NULL);

-- Bir okul adresi yalnızca bir hesabı doğrulayabilir (aynı okul mailiyle 10 hesap açılamasın)
CREATE UNIQUE INDEX ux_kullanici_ogrenci_eposta ON kullanici (lower(ogrenci_eposta)) WHERE ogrenci_eposta IS NOT NULL;

-- Mevcut hesaplar: kayıtta girilen adres zaten okul adresiydi → öğrenci adresi olarak da yazılır.
-- Hiçbiri kodla doğrulanmadığı için doğrulama tarihleri boş kalır (ilk ilan/teklifte doğrulanacak).
-- Silinmiş hesapların anonim adresleri bu alana taşınmaz.
UPDATE kullanici SET ogrenci_eposta = eposta WHERE silinme_tarihi IS NULL AND eposta ~ '\.edu\.tr$';

-- K1 (yeni yeri): okul adresi kullanıcının üniversitesinin alan adıyla (veya alt alan adıyla) bitmeli
DROP TRIGGER trg_kullanici_eposta_kontrol ON kullanici;

CREATE FUNCTION fn_kullanici_ogrenci_eposta_kontrol() RETURNS trigger AS $$
DECLARE
    v_alan        TEXT;
    v_eposta_alan TEXT := lower(split_part(NEW.ogrenci_eposta, '@', 2));
BEGIN
    IF NEW.ogrenci_eposta IS NULL THEN RETURN NEW; END IF;
    SELECT eposta_alan_adi INTO v_alan FROM universite WHERE id = NEW.universite_id;
    IF NOT (v_eposta_alan = v_alan OR v_eposta_alan LIKE '%.' || v_alan) THEN
        RAISE EXCEPTION 'Okul e-posta adresi üniversitenin alan adıyla (%) bitmeli', v_alan
              USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_kullanici_ogrenci_eposta_kontrol
    BEFORE INSERT OR UPDATE OF ogrenci_eposta, universite_id ON kullanici
    FOR EACH ROW EXECUTE FUNCTION fn_kullanici_ogrenci_eposta_kontrol();

DROP FUNCTION fn_kullanici_eposta_kontrol();

-- Tek kullanımlık doğrulama kodları. Kodun kendisi değil özeti (SHA-256) tutulur.
--   eposta     → giriş adresini doğrulama
--   ogrenci    → okul adresini doğrulama (kod hangi adrese gittiyse o adres doğrulanır)
--   sifre      → şifre sıfırlama
CREATE TABLE dogrulama_kodu (
    id                BIGSERIAL    PRIMARY KEY,
    kullanici_id      INT          NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    amac              VARCHAR(10)  NOT NULL,
    eposta            VARCHAR(150) NOT NULL,
    kod_hash          CHAR(64)     NOT NULL,
    deneme            SMALLINT     NOT NULL DEFAULT 0,
    olusturma_tarihi  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    son_kullanma      TIMESTAMPTZ  NOT NULL,
    kullanilma_tarihi TIMESTAMPTZ,
    CONSTRAINT chk_kod_amac   CHECK (amac IN ('eposta', 'ogrenci', 'sifre')),
    CONSTRAINT chk_kod_hash   CHECK (kod_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT chk_kod_deneme CHECK (deneme BETWEEN 0 AND 10),
    CONSTRAINT chk_kod_sure   CHECK (son_kullanma > olusturma_tarihi)
);
-- Kullanıcının belirli amaçtaki en son kodu hızlı bulunsun
CREATE INDEX ix_kod_kullanici_amac ON dogrulama_kodu (kullanici_id, amac, olusturma_tarihi DESC);
