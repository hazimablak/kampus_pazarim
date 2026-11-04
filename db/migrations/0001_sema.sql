-- =====================================================================
--  Kampüs Pazarım — PostgreSQL şeması (ilk migration)
--  Proje 15 · Web Programlama ve Veritabanı Sistemleri
--
--  15 tablo:
--   Referans  : universite, kategori, bulusma_noktasi
--   Kimlik    : kullanici, oturum, hiz_siniri
--   İlan      : ilan, ilan_gorseli, favori (N:N), ilan_goruntulenme
--   Süreç     : teklif, islem (1:1 teklif), degerlendirme
--   Destek    : bildirim, sikayet
--
--  İlke: değişmez kurallar (invariant) veritabanında da korunur.
--  Uygulama hata yapsa bile veri bozulmaz (PROJE_PLANI.md §5.1 kural 4).
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid(), seed'de bcrypt

-- =====================================================================
--  1) REFERANS TABLOLARI
-- =====================================================================

-- Her üniversite ayrı bir pazar; kayıt bu alan adıyla doğrulanır
CREATE TABLE universite (
    id              SERIAL       PRIMARY KEY,
    ad              VARCHAR(150) NOT NULL,
    sehir           VARCHAR(60)  NOT NULL,
    eposta_alan_adi VARCHAR(100) NOT NULL,              -- örn. siirt.edu.tr
    CONSTRAINT uq_universite_ad        UNIQUE (ad),
    CONSTRAINT uq_universite_alan_adi  UNIQUE (eposta_alan_adi),
    CONSTRAINT chk_universite_alan_adi CHECK (eposta_alan_adi ~ '^[a-z0-9-]+(\.[a-z0-9-]+)*\.edu\.tr$')
);

-- Kendine referanslı ağaç: Elektronik > Laptop
CREATE TABLE kategori (
    id              SERIAL      PRIMARY KEY,
    ad              VARCHAR(60) NOT NULL,
    ust_kategori_id INT         REFERENCES kategori(id) ON DELETE RESTRICT,
    CONSTRAINT chk_kategori_ad      CHECK (length(trim(ad)) >= 2),
    CONSTRAINT chk_kategori_kendisi CHECK (ust_kategori_id IS NULL OR ust_kategori_id <> id)
);
-- Aynı üst kategori altında aynı isim olmasın (ana kategoriler dahil)
CREATE UNIQUE INDEX ux_kategori_ad ON kategori (COALESCE(ust_kategori_id, 0), lower(ad));
CREATE INDEX ix_kategori_ust ON kategori (ust_kategori_id);

-- Kampüs içi güvenli teslim noktaları (admin tanımlar)
CREATE TABLE bulusma_noktasi (
    id            SERIAL       PRIMARY KEY,
    universite_id INT          NOT NULL REFERENCES universite(id) ON DELETE CASCADE,
    ad            VARCHAR(100) NOT NULL,
    aciklama      VARCHAR(255),
    CONSTRAINT uq_bulusma_noktasi UNIQUE (universite_id, ad)
);

-- =====================================================================
--  2) KİMLİK
-- =====================================================================

CREATE TABLE kullanici (
    id               SERIAL       PRIMARY KEY,
    universite_id    INT          NOT NULL REFERENCES universite(id) ON DELETE RESTRICT,
    ad_soyad         VARCHAR(100) NOT NULL,
    eposta           VARCHAR(150) NOT NULL,
    sifre_hash       VARCHAR(100) NOT NULL,             -- bcrypt; düz şifre ASLA tutulmaz
    rol              VARCHAR(20)  NOT NULL DEFAULT 'ogrenci',
    aktif_mi         BOOLEAN      NOT NULL DEFAULT TRUE, -- FALSE = askıya alınmış
    olusturma_tarihi TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_kullanici_ad_soyad CHECK (length(trim(ad_soyad)) BETWEEN 3 AND 100),
    CONSTRAINT chk_kullanici_rol      CHECK (rol IN ('ogrenci', 'admin')),
    CONSTRAINT chk_kullanici_eposta   CHECK (eposta ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    CONSTRAINT chk_kullanici_hash     CHECK (sifre_hash ~ '^\$2[aby]\$[0-9]{2}\$.{53}$')
);
-- E-posta büyük/küçük harf duyarsız tekil
CREATE UNIQUE INDEX ux_kullanici_eposta ON kullanici (lower(eposta));
CREATE INDEX ix_kullanici_universite ON kullanici (universite_id);

-- Veritabanı tabanlı oturum: çerezdeki token'ın yalnızca SHA-256'sı tutulur,
-- böylece DB sızsa bile oturum çalınamaz; satır silinince oturum anında biter.
CREATE TABLE oturum (
    id               BIGSERIAL    PRIMARY KEY,
    kullanici_id     INT          NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    token_hash       CHAR(64)     NOT NULL,
    olusturma_tarihi TIMESTAMPTZ  NOT NULL DEFAULT now(),
    son_kullanma     TIMESTAMPTZ  NOT NULL,
    kullanici_araci  VARCHAR(200),
    CONSTRAINT uq_oturum_token     UNIQUE (token_hash),
    CONSTRAINT chk_oturum_hash     CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT chk_oturum_sure     CHECK (son_kullanma > olusturma_tarihi)
);
CREATE INDEX ix_oturum_kullanici    ON oturum (kullanici_id);
CREATE INDEX ix_oturum_son_kullanma ON oturum (son_kullanma);

-- Sabit pencereli istek sayacı (kaba kuvvet / spam koruması). Redis gerekmez.
CREATE TABLE hiz_siniri (
    anahtar           VARCHAR(200) PRIMARY KEY,         -- örn. giris:ali@siirt.edu.tr, teklif:42
    pencere_baslangic TIMESTAMPTZ  NOT NULL,
    sayac             INT          NOT NULL,
    CONSTRAINT chk_hiz_siniri_sayac CHECK (sayac >= 0)
);

-- =====================================================================
--  3) İLAN
-- =====================================================================

--  Durum makinesi:
--    aktif → rezerve → satildi
--    aktif ↔ kaldirildi           (sahibi kaldırır / tekrar yayınlar)
--    rezerve → aktif              (buluşma iptal)
--    aktif → engellendi           (admin; son durum, çıkışı yok)
CREATE TABLE ilan (
    id                SERIAL        PRIMARY KEY,
    satici_id         INT           NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    kategori_id       INT           NOT NULL REFERENCES kategori(id)  ON DELETE RESTRICT,
    baslik            VARCHAR(120)  NOT NULL,
    aciklama          VARCHAR(3000) NOT NULL DEFAULT '',
    fiyat             NUMERIC(10,2) NOT NULL,
    urun_durumu       VARCHAR(20)   NOT NULL,
    durum             VARCHAR(20)   NOT NULL DEFAULT 'aktif',
    olusturma_tarihi  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT chk_ilan_baslik      CHECK (length(trim(baslik)) >= 3),
    CONSTRAINT chk_ilan_fiyat       CHECK (fiyat BETWEEN 0 AND 10000000),
    CONSTRAINT chk_ilan_urun_durumu CHECK (urun_durumu IN ('sifir', 'az_kullanilmis', 'iyi', 'yipranmis')),
    CONSTRAINT chk_ilan_durum       CHECK (durum IN ('aktif', 'rezerve', 'satildi', 'kaldirildi', 'engellendi'))
);
CREATE INDEX ix_ilan_satici   ON ilan (satici_id);
CREATE INDEX ix_ilan_kategori ON ilan (kategori_id);
-- Listeleme/arama yalnızca aktif ilanlara bakar → kısmi (partial) index'ler
CREATE INDEX ix_ilan_aktif_kategori_fiyat ON ilan (kategori_id, fiyat)          WHERE durum = 'aktif';
CREATE INDEX ix_ilan_aktif_yeni           ON ilan (olusturma_tarihi DESC)       WHERE durum = 'aktif';

-- Bir ilana 1-8 sıralı görsel (en az 1 kuralı servis katmanında, transaction içinde)
CREATE TABLE ilan_gorseli (
    id      SERIAL       PRIMARY KEY,
    ilan_id INT          NOT NULL REFERENCES ilan(id) ON DELETE CASCADE,
    url     VARCHAR(500) NOT NULL,
    sira    SMALLINT     NOT NULL,
    CONSTRAINT chk_gorsel_sira CHECK (sira BETWEEN 1 AND 8),
    CONSTRAINT chk_gorsel_url  CHECK (url ~ '^https://'),
    CONSTRAINT uq_gorsel_sira  UNIQUE (ilan_id, sira)
);

-- Kullanıcı N:N İlan (bileşik birincil anahtar)
CREATE TABLE favori (
    kullanici_id   INT         NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    ilan_id        INT         NOT NULL REFERENCES ilan(id)      ON DELETE CASCADE,
    eklenme_tarihi TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (kullanici_id, ilan_id)
);
CREATE INDEX ix_favori_ilan ON favori (ilan_id);

-- Görüntülenme logu (trend analizi). Tekilleştirme kuralı servis katmanında:
-- aynı kullanici_id / ziyaretci_id son 30 dk'da yazdıysa yeni satır yazılmaz.
CREATE TABLE ilan_goruntulenme (
    id           BIGSERIAL   PRIMARY KEY,
    ilan_id      INT         NOT NULL REFERENCES ilan(id)      ON DELETE CASCADE,
    kullanici_id INT                  REFERENCES kullanici(id) ON DELETE SET NULL,
    ziyaretci_id UUID,                                  -- giriş yapmamış ziyaretçinin çerez kimliği
    zaman        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_goruntulenme_zaman           ON ilan_goruntulenme (zaman);
CREATE INDEX ix_goruntulenme_ilan_kullanici  ON ilan_goruntulenme (ilan_id, kullanici_id, zaman);
CREATE INDEX ix_goruntulenme_ilan_ziyaretci  ON ilan_goruntulenme (ilan_id, ziyaretci_id, zaman);

-- =====================================================================
--  4) SÜREÇ: TEKLİF → İŞLEM → DEĞERLENDİRME
-- =====================================================================

--  beklemede → kabul_edildi | reddedildi | geri_cekildi
--  kabul_edildi → iptal       (buluşma gerçekleşmezse)
CREATE TABLE teklif (
    id                SERIAL        PRIMARY KEY,
    ilan_id           INT           NOT NULL REFERENCES ilan(id)      ON DELETE CASCADE,
    alici_id          INT           NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    tutar             NUMERIC(10,2) NOT NULL,
    mesaj             VARCHAR(500),
    durum             VARCHAR(20)   NOT NULL DEFAULT 'beklemede',
    olusturma_tarihi  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT chk_teklif_tutar CHECK (tutar > 0 AND tutar <= 10000000),
    CONSTRAINT chk_teklif_durum CHECK (durum IN ('beklemede', 'kabul_edildi', 'reddedildi', 'geri_cekildi', 'iptal'))
);
CREATE INDEX ix_teklif_ilan  ON teklif (ilan_id, durum);
CREATE INDEX ix_teklif_alici ON teklif (alici_id);
-- Bir alıcının aynı ilanda aynı anda yalnızca 1 bekleyen teklifi olabilir
CREATE UNIQUE INDEX ux_teklif_tek_bekleyen ON teklif (ilan_id, alici_id) WHERE durum = 'beklemede';
-- Bir ilanda en fazla 1 kabul edilmiş teklif → çifte satış veritabanı seviyesinde imkânsız
CREATE UNIQUE INDEX ux_teklif_tek_kabul    ON teklif (ilan_id)           WHERE durum = 'kabul_edildi';

--  bekliyor → tamamlandi | iptal
--  Alıcı, satıcı ve fiyat burada TEKRAR yazılmaz; teklif/ilan'dan türetilir (3NF) → v_islem_detay
CREATE TABLE islem (
    id                 SERIAL      PRIMARY KEY,
    teklif_id          INT         NOT NULL REFERENCES teklif(id) ON DELETE RESTRICT,
    bulusma_noktasi_id INT                  REFERENCES bulusma_noktasi(id) ON DELETE SET NULL,
    bulusma_zamani     TIMESTAMPTZ NOT NULL,
    durum              VARCHAR(20) NOT NULL DEFAULT 'bekliyor',
    olusturma_tarihi   TIMESTAMPTZ NOT NULL DEFAULT now(),
    sonuclanma_tarihi  TIMESTAMPTZ,
    CONSTRAINT uq_islem_teklif     UNIQUE (teklif_id),   -- 1:1
    CONSTRAINT chk_islem_durum     CHECK (durum IN ('bekliyor', 'tamamlandi', 'iptal')),
    CONSTRAINT chk_islem_sonuclanma CHECK ((durum = 'bekliyor') = (sonuclanma_tarihi IS NULL))
);
CREATE INDEX ix_islem_bulusma_noktasi ON islem (bulusma_noktasi_id);

-- Tamamlanan işlemde her taraf karşı tarafı bir kez puanlar.
-- Değerlendirilen kişi yazılmaz; işlemden türetilir (3NF) → v_degerlendirme_detay
CREATE TABLE degerlendirme (
    id               SERIAL      PRIMARY KEY,
    islem_id         INT         NOT NULL REFERENCES islem(id)     ON DELETE CASCADE,
    degerlendiren_id INT         NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    puan             SMALLINT    NOT NULL,
    yorum            VARCHAR(500),
    olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_degerlendirme_puan CHECK (puan BETWEEN 1 AND 5),
    CONSTRAINT uq_degerlendirme_kisi  UNIQUE (islem_id, degerlendiren_id)
);
CREATE INDEX ix_degerlendirme_degerlendiren ON degerlendirme (degerlendiren_id);

-- =====================================================================
--  5) DESTEK: BİLDİRİM, ŞİKÂYET
-- =====================================================================

-- Bildirim METNİ tutulmaz: tur + ilgili kayıttan arayüzde üretilir.
-- Böylece ilan başlığı değişince bildirim de güncel kalır (3NF).
CREATE TABLE bildirim (
    id               BIGSERIAL   PRIMARY KEY,
    kullanici_id     INT         NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    tur              VARCHAR(30) NOT NULL,
    ilan_id          INT         REFERENCES ilan(id)   ON DELETE CASCADE,
    teklif_id        INT         REFERENCES teklif(id) ON DELETE CASCADE,
    islem_id         INT         REFERENCES islem(id)  ON DELETE CASCADE,
    okundu_tarihi    TIMESTAMPTZ,                       -- NULL = okunmadı
    olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_bildirim_tur CHECK (tur IN (
        'yeni_teklif', 'teklif_kabul', 'teklif_red', 'islem_iptal', 'ilan_tekrar_satista',
        'islem_tamamlandi', 'degerlendirme_hatirlatma', 'ilan_kaldirildi')),
    CONSTRAINT chk_bildirim_hedef CHECK (num_nonnulls(ilan_id, teklif_id, islem_id) >= 1)
);
CREATE INDEX ix_bildirim_kullanici_zaman ON bildirim (kullanici_id, olusturma_tarihi DESC);
CREATE INDEX ix_bildirim_okunmamis       ON bildirim (kullanici_id) WHERE okundu_tarihi IS NULL;

-- İlan VEYA kullanıcı şikâyeti (tam olarak biri)
CREATE TABLE sikayet (
    id                SERIAL       PRIMARY KEY,
    sikayet_eden_id   INT          NOT NULL REFERENCES kullanici(id) ON DELETE CASCADE,
    ilan_id           INT          REFERENCES ilan(id)      ON DELETE CASCADE,
    sikayet_edilen_id INT          REFERENCES kullanici(id) ON DELETE CASCADE,
    sebep             VARCHAR(30)  NOT NULL,
    aciklama          VARCHAR(500),
    durum             VARCHAR(20)  NOT NULL DEFAULT 'acik',
    inceleyen_id      INT          REFERENCES kullanici(id) ON DELETE SET NULL,
    olusturma_tarihi  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    sonuclanma_tarihi TIMESTAMPTZ,
    CONSTRAINT chk_sikayet_hedef CHECK (num_nonnulls(ilan_id, sikayet_edilen_id) = 1),
    CONSTRAINT chk_sikayet_sebep CHECK (sebep IN (
        'yaniltici', 'yasakli_urun', 'dolandiricilik', 'taciz', 'uygunsuz_icerik', 'diger')),
    CONSTRAINT chk_sikayet_durum CHECK (durum IN ('acik', 'islem_yapildi', 'reddedildi')),
    CONSTRAINT chk_sikayet_sonuclanma CHECK ((durum = 'acik') = (sonuclanma_tarihi IS NULL))
);
-- Aynı kişi aynı hedefi, şikâyeti açıkken ikinci kez şikâyet edemez
CREATE UNIQUE INDEX ux_sikayet_acik ON sikayet (sikayet_eden_id, COALESCE(ilan_id, 0), COALESCE(sikayet_edilen_id, 0))
    WHERE durum = 'acik';
CREATE INDEX ix_sikayet_acik_kuyruk ON sikayet (olusturma_tarihi) WHERE durum = 'acik';

-- =====================================================================
--  6) İŞ KURALLARI (TRIGGER) — CHECK ile ifade edilemeyen, tablolar arası kurallar
--     Hepsi SQLSTATE 23514 (check_violation) fırlatır; uygulama bunu 409'a çevirir.
-- =====================================================================

-- K1: E-posta, kullanıcının üniversitesinin alan adıyla (veya alt alan adıyla) bitmeli
--     ali@siirt.edu.tr ✓   ali@ogr.siirt.edu.tr ✓   ali@gmail.com ✗
CREATE FUNCTION fn_kullanici_eposta_kontrol() RETURNS trigger AS $$
DECLARE
    v_alan  TEXT;
    v_eposta_alan TEXT := lower(split_part(NEW.eposta, '@', 2));
BEGIN
    SELECT eposta_alan_adi INTO v_alan FROM universite WHERE id = NEW.universite_id;
    IF NOT (v_eposta_alan = v_alan OR v_eposta_alan LIKE '%.' || v_alan) THEN
        RAISE EXCEPTION 'E-posta adresi üniversitenin alan adıyla (%) bitmeli', v_alan
              USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_kullanici_eposta_kontrol
    BEFORE INSERT OR UPDATE OF eposta, universite_id ON kullanici
    FOR EACH ROW EXECUTE FUNCTION fn_kullanici_eposta_kontrol();

-- K2: Teklif yalnızca AKTİF ilana verilir; satıcı kendi ilanına teklif veremez
CREATE FUNCTION fn_teklif_kontrol() RETURNS trigger AS $$
DECLARE
    v_satici INT;
    v_durum  VARCHAR(20);
BEGIN
    SELECT satici_id, durum INTO v_satici, v_durum FROM ilan WHERE id = NEW.ilan_id;
    IF v_durum <> 'aktif' THEN
        RAISE EXCEPTION 'Teklif verilemez: ilan durumu "%"', v_durum USING ERRCODE = 'check_violation';
    END IF;
    IF v_satici = NEW.alici_id THEN
        RAISE EXCEPTION 'Satıcı kendi ilanına teklif veremez' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_teklif_kontrol
    BEFORE INSERT ON teklif
    FOR EACH ROW EXECUTE FUNCTION fn_teklif_kontrol();

-- K3: İşlem yalnızca KABUL EDİLMİŞ tekliften oluşur; buluşma noktası satıcının kampüsünde olmalı
CREATE FUNCTION fn_islem_kontrol() RETURNS trigger AS $$
DECLARE
    v_teklif_durum VARCHAR(20);
    v_satici_uni   INT;
    v_nokta_uni    INT;
BEGIN
    SELECT t.durum, k.universite_id INTO v_teklif_durum, v_satici_uni
      FROM teklif t
      JOIN ilan il     ON il.id = t.ilan_id
      JOIN kullanici k ON k.id  = il.satici_id
     WHERE t.id = NEW.teklif_id;

    IF TG_OP = 'INSERT' AND v_teklif_durum <> 'kabul_edildi' THEN
        RAISE EXCEPTION 'İşlem yalnızca kabul edilmiş tekliften oluşturulabilir' USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.bulusma_noktasi_id IS NOT NULL THEN
        SELECT universite_id INTO v_nokta_uni FROM bulusma_noktasi WHERE id = NEW.bulusma_noktasi_id;
        IF v_nokta_uni <> v_satici_uni THEN
            RAISE EXCEPTION 'Buluşma noktası satıcının kampüsünde olmalı' USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_islem_kontrol
    BEFORE INSERT OR UPDATE OF bulusma_noktasi_id ON islem
    FOR EACH ROW EXECUTE FUNCTION fn_islem_kontrol();

-- K4: Değerlendirme yalnızca TAMAMLANMIŞ işlemde ve yalnızca işlemin TARAFLARINCA
CREATE FUNCTION fn_degerlendirme_kontrol() RETURNS trigger AS $$
DECLARE
    v_durum  VARCHAR(20);
    v_alici  INT;
    v_satici INT;
BEGIN
    SELECT i.durum, t.alici_id, il.satici_id INTO v_durum, v_alici, v_satici
      FROM islem i
      JOIN teklif t  ON t.id  = i.teklif_id
      JOIN ilan   il ON il.id = t.ilan_id
     WHERE i.id = NEW.islem_id;

    IF v_durum <> 'tamamlandi' THEN
        RAISE EXCEPTION 'Değerlendirme yalnızca tamamlanmış işlemde yapılabilir' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.degerlendiren_id NOT IN (v_alici, v_satici) THEN
        RAISE EXCEPTION 'Yalnızca işlemin tarafları değerlendirme yapabilir' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_degerlendirme_kontrol
    BEFORE INSERT ON degerlendirme
    FOR EACH ROW EXECUTE FUNCTION fn_degerlendirme_kontrol();

-- K5: Kişi kendini veya kendi ilanını şikâyet edemez
CREATE FUNCTION fn_sikayet_kontrol() RETURNS trigger AS $$
BEGIN
    IF NEW.sikayet_edilen_id = NEW.sikayet_eden_id
       OR EXISTS (SELECT 1 FROM ilan WHERE id = NEW.ilan_id AND satici_id = NEW.sikayet_eden_id) THEN
        RAISE EXCEPTION 'Kendini veya kendi ilanını şikâyet edemezsin' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sikayet_kontrol
    BEFORE INSERT ON sikayet
    FOR EACH ROW EXECUTE FUNCTION fn_sikayet_kontrol();

-- K6: DURUM MAKİNESİ — yalnızca izinli geçişler
CREATE FUNCTION fn_durum_gecis_kontrol() RETURNS trigger AS $$
DECLARE
    v_gecis  TEXT := OLD.durum || '>' || NEW.durum;
    v_izinli TEXT[];
BEGIN
    IF NEW.durum = OLD.durum THEN RETURN NEW; END IF;
    v_izinli := CASE TG_TABLE_NAME
        WHEN 'ilan'    THEN ARRAY['aktif>rezerve', 'aktif>kaldirildi', 'aktif>engellendi',
                                  'rezerve>satildi', 'rezerve>aktif', 'kaldirildi>aktif']
        WHEN 'teklif'  THEN ARRAY['beklemede>kabul_edildi', 'beklemede>reddedildi',
                                  'beklemede>geri_cekildi', 'kabul_edildi>iptal']
        WHEN 'islem'   THEN ARRAY['bekliyor>tamamlandi', 'bekliyor>iptal']
        WHEN 'sikayet' THEN ARRAY['acik>islem_yapildi', 'acik>reddedildi']
    END;
    IF NOT (v_gecis = ANY (v_izinli)) THEN
        RAISE EXCEPTION 'Geçersiz durum geçişi (%): % → %', TG_TABLE_NAME, OLD.durum, NEW.durum
              USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ilan_durum    BEFORE UPDATE OF durum ON ilan    FOR EACH ROW EXECUTE FUNCTION fn_durum_gecis_kontrol();
CREATE TRIGGER trg_teklif_durum  BEFORE UPDATE OF durum ON teklif  FOR EACH ROW EXECUTE FUNCTION fn_durum_gecis_kontrol();
CREATE TRIGGER trg_islem_durum   BEFORE UPDATE OF durum ON islem   FOR EACH ROW EXECUTE FUNCTION fn_durum_gecis_kontrol();
CREATE TRIGGER trg_sikayet_durum BEFORE UPDATE OF durum ON sikayet FOR EACH ROW EXECUTE FUNCTION fn_durum_gecis_kontrol();

-- guncelleme_tarihi otomatik
CREATE FUNCTION fn_guncelleme_tarihi() RETURNS trigger AS $$
BEGIN
    NEW.guncelleme_tarihi := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ilan_guncelleme   BEFORE UPDATE ON ilan   FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi();
CREATE TRIGGER trg_teklif_guncelleme BEFORE UPDATE ON teklif FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi();

-- =====================================================================
--  7) GÖRÜNÜMLER — türetilmiş bilgi tabloya yazılmaz, hesaplanır (3NF)
-- =====================================================================

CREATE VIEW v_islem_detay AS
SELECT i.id         AS islem_id,
       i.durum      AS islem_durum,
       i.teklif_id,
       il.id        AS ilan_id,
       il.baslik,
       il.satici_id,
       t.alici_id,
       t.tutar      AS satis_fiyati,
       i.bulusma_noktasi_id,
       bn.ad        AS bulusma_noktasi,
       i.bulusma_zamani,
       i.olusturma_tarihi,
       i.sonuclanma_tarihi
  FROM islem i
  JOIN teklif t ON t.id  = i.teklif_id
  JOIN ilan  il ON il.id = t.ilan_id
  LEFT JOIN bulusma_noktasi bn ON bn.id = i.bulusma_noktasi_id;

-- Her değerlendirmenin kimin hakkında olduğu (karşı taraf)
CREATE VIEW v_degerlendirme_detay AS
SELECT d.id,
       d.islem_id,
       d.degerlendiren_id,
       CASE WHEN d.degerlendiren_id = v.alici_id THEN v.satici_id ELSE v.alici_id END AS degerlendirilen_id,
       d.puan,
       d.yorum,
       d.olusturma_tarihi
  FROM degerlendirme d
  JOIN v_islem_detay v ON v.islem_id = d.islem_id;

-- Kullanıcı güven puanı: hakkında yapılan değerlendirmelerin ortalaması
CREATE VIEW v_kullanici_puan AS
SELECT k.id                              AS kullanici_id,
       COUNT(dd.id)                      AS degerlendirme_sayisi,
       ROUND(AVG(dd.puan)::numeric, 2)   AS ortalama_puan
  FROM kullanici k
  LEFT JOIN v_degerlendirme_detay dd ON dd.degerlendirilen_id = k.id
 GROUP BY k.id;

-- =====================================================================
--  8) DURUM MAKİNESİ FONKSİYONLARI — çok adımlı iş kuralı tek atomik işlemde.
--     Uygulama bunları parametreli çağırır; aynı mantık TypeScript'te tekrar yazılmaz.
--     Hata kodları: P0002 (bulunamadı→404), 42501 (yetki→403), 23514 (kural→409)
-- =====================================================================

-- T1: TEKLİF KABUL ET
--   İlan satırı FOR UPDATE ile kilitlenir: aynı ilanda iki eşzamanlı kabul isteğinden
--   ikincisi bekler, sonra ilanı "rezerve" görüp reddedilir. Çifte satış olmaz.
CREATE FUNCTION teklif_kabul_et(
    p_teklif_id          INT,
    p_satici_id          INT,
    p_bulusma_noktasi_id INT,
    p_bulusma_zamani     TIMESTAMPTZ
) RETURNS INT AS $$
DECLARE
    v_ilan_id      INT;
    v_satici_id    INT;
    v_ilan_durum   VARCHAR(20);
    v_teklif_durum VARCHAR(20);
    v_islem_id     INT;
BEGIN
    SELECT ilan_id INTO v_ilan_id FROM teklif WHERE id = p_teklif_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Teklif bulunamadı' USING ERRCODE = 'no_data_found';
    END IF;

    SELECT satici_id, durum INTO v_satici_id, v_ilan_durum FROM ilan WHERE id = v_ilan_id FOR UPDATE;

    IF v_satici_id <> p_satici_id THEN
        RAISE EXCEPTION 'Bu ilanın sahibi değilsin' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF v_ilan_durum <> 'aktif' THEN
        RAISE EXCEPTION 'İlan satışta değil (durum: %)', v_ilan_durum USING ERRCODE = 'check_violation';
    END IF;

    SELECT durum INTO v_teklif_durum FROM teklif WHERE id = p_teklif_id FOR UPDATE;
    IF v_teklif_durum <> 'beklemede' THEN
        RAISE EXCEPTION 'Teklif artık beklemede değil (durum: %)', v_teklif_durum USING ERRCODE = 'check_violation';
    END IF;
    IF p_bulusma_noktasi_id IS NULL OR p_bulusma_zamani IS NULL THEN
        RAISE EXCEPTION 'Buluşma noktası ve zamanı seçilmeli' USING ERRCODE = 'check_violation';
    END IF;
    IF p_bulusma_zamani <= now() THEN
        RAISE EXCEPTION 'Buluşma zamanı gelecekte olmalı' USING ERRCODE = 'check_violation';
    END IF;

    UPDATE teklif SET durum = 'kabul_edildi' WHERE id = p_teklif_id;
    UPDATE teklif SET durum = 'reddedildi'   WHERE ilan_id = v_ilan_id AND durum = 'beklemede';
    UPDATE ilan   SET durum = 'rezerve'      WHERE id = v_ilan_id;

    INSERT INTO islem (teklif_id, bulusma_noktasi_id, bulusma_zamani)
    VALUES (p_teklif_id, p_bulusma_noktasi_id, p_bulusma_zamani)
    RETURNING id INTO v_islem_id;

    RETURN v_islem_id;
END;
$$ LANGUAGE plpgsql;

-- Yardımcı: işlemi kilitle, tarafı ve "bekliyor" durumunu doğrula
CREATE FUNCTION fn_islem_kilitle(p_islem_id INT, p_kullanici_id INT) RETURNS v_islem_detay AS $$
DECLARE
    v v_islem_detay;
BEGIN
    PERFORM 1 FROM islem WHERE id = p_islem_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'İşlem bulunamadı' USING ERRCODE = 'no_data_found';
    END IF;
    SELECT * INTO v FROM v_islem_detay WHERE islem_id = p_islem_id;
    IF p_kullanici_id NOT IN (v.alici_id, v.satici_id) THEN
        RAISE EXCEPTION 'Bu işlemin tarafı değilsin' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF v.islem_durum <> 'bekliyor' THEN
        RAISE EXCEPTION 'İşlem zaten sonuçlanmış (durum: %)', v.islem_durum USING ERRCODE = 'check_violation';
    END IF;
    RETURN v;
END;
$$ LANGUAGE plpgsql;

-- T2: İŞLEMİ TAMAMLA — teslim edildi: işlem 'tamamlandi', ilan 'satildi'
CREATE FUNCTION islem_tamamla(p_islem_id INT, p_kullanici_id INT) RETURNS VOID AS $$
DECLARE
    v v_islem_detay := fn_islem_kilitle(p_islem_id, p_kullanici_id);
BEGIN
    UPDATE islem SET durum = 'tamamlandi', sonuclanma_tarihi = now() WHERE id = p_islem_id;
    UPDATE ilan  SET durum = 'satildi' WHERE id = v.ilan_id;
END;
$$ LANGUAGE plpgsql;

-- T3: İŞLEMİ İPTAL ET — buluşma olmadı: işlem 'iptal', teklif 'iptal', ilan tekrar 'aktif'
--     ("İlan tekrar satışta" bildirimleri servis katmanında, aynı transaction içinde üretilir.)
CREATE FUNCTION islem_iptal(p_islem_id INT, p_kullanici_id INT) RETURNS VOID AS $$
DECLARE
    v v_islem_detay := fn_islem_kilitle(p_islem_id, p_kullanici_id);
BEGIN
    UPDATE islem  SET durum = 'iptal', sonuclanma_tarihi = now() WHERE id = p_islem_id;
    UPDATE teklif SET durum = 'iptal'  WHERE id = v.teklif_id;
    UPDATE ilan   SET durum = 'aktif'  WHERE id = v.ilan_id;
END;
$$ LANGUAGE plpgsql;
