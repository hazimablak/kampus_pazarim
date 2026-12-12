import {
  bigserial,
  boolean,
  char,
  check,
  foreignKey,
  index,
  integer,
  numeric,
  pgTable,
  pgView,
  primaryKey,
  serial,
  smallint,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
  bigint,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Drizzle şeması — veritabanının TypeScript karşılığı (Aşama 5: ORM).
//
// Tek doğruluk kaynağı db/migrations/*.sql'dir: trigger'lar, PL/pgSQL fonksiyonları ve görünümler orada.
// Bu dosya o şemayı birebir tanımlar ki sorgular tip güvenli yazılsın. Kısıt ve index adları migration'lardakiyle
// aynıdır (hata mesajları bu adlara bağlı: src/server/hatalar.ts). Şema ile veritabanının ayrışmadığını
// tests/entegrasyon/sema.test.ts denetler.
//
// Adlandırma: TypeScript'te camelCase alan, veritabanında snake_case kolon.

const zaman = (ad: string) => timestamp(ad, { withTimezone: true, mode: "date" });

export const ROLLER = ["ogrenci", "admin"] as const;
export const URUN_DURUMLARI = ["sifir", "az_kullanilmis", "iyi", "yipranmis"] as const;
export const ILAN_DURUMLARI = ["aktif", "rezerve", "satildi", "kaldirildi", "engellendi"] as const;
export const TEKLIF_DURUMLARI = ["beklemede", "kabul_edildi", "reddedildi", "geri_cekildi", "iptal"] as const;
export const ISLEM_DURUMLARI = ["bekliyor", "tamamlandi", "iptal"] as const;
export const SIKAYET_DURUMLARI = ["acik", "islem_yapildi", "reddedildi"] as const;
export const SIKAYET_SEBEPLERI = [
  "yaniltici",
  "yasakli_urun",
  "dolandiricilik",
  "taciz",
  "uygunsuz_icerik",
  "diger",
] as const;
export const BILDIRIM_TURLERI = [
  "yeni_teklif",
  "teklif_kabul",
  "teklif_red",
  "islem_iptal",
  "ilan_tekrar_satista",
  "islem_tamamlandi",
  "degerlendirme_hatirlatma",
  "ilan_kaldirildi",
] as const;
export const KOD_AMACLARI = ["eposta", "ogrenci", "sifre"] as const;

// ---------------------------------------------------------------- Referans

export const universite = pgTable(
  "universite",
  {
    id: serial("id").primaryKey(),
    ad: varchar("ad", { length: 150 }).notNull(),
    sehir: varchar("sehir", { length: 60 }).notNull(),
    epostaAlanAdi: varchar("eposta_alan_adi", { length: 100 }).notNull(),
  },
  (t) => [
    unique("uq_universite_ad").on(t.ad),
    unique("uq_universite_alan_adi").on(t.epostaAlanAdi),
    check("chk_universite_alan_adi", sql`${t.epostaAlanAdi} ~ '^[a-z0-9-]+(\\.[a-z0-9-]+)*\\.edu\\.tr$'`),
  ],
);

export const kategori = pgTable(
  "kategori",
  {
    id: serial("id").primaryKey(),
    ad: varchar("ad", { length: 60 }).notNull(),
    ustKategoriId: integer("ust_kategori_id"),
  },
  (t) => [
    foreignKey({ columns: [t.ustKategoriId], foreignColumns: [t.id], name: "kategori_ust_kategori_id_fkey" }).onDelete(
      "restrict",
    ),
    uniqueIndex("ux_kategori_ad").on(sql`COALESCE(${t.ustKategoriId}, 0)`, sql`lower(${t.ad})`),
    index("ix_kategori_ust").on(t.ustKategoriId),
    check("chk_kategori_ad", sql`length(trim(${t.ad})) >= 2`),
    check("chk_kategori_kendisi", sql`${t.ustKategoriId} IS NULL OR ${t.ustKategoriId} <> ${t.id}`),
  ],
);

export const bulusmaNoktasi = pgTable(
  "bulusma_noktasi",
  {
    id: serial("id").primaryKey(),
    universiteId: integer("universite_id")
      .notNull()
      .references(() => universite.id, { onDelete: "cascade" }),
    ad: varchar("ad", { length: 100 }).notNull(),
    aciklama: varchar("aciklama", { length: 255 }),
  },
  (t) => [unique("uq_bulusma_noktasi").on(t.ad, t.universiteId)],
);

// ---------------------------------------------------------------- Kullanıcı ve oturum

export const kullanici = pgTable(
  "kullanici",
  {
    id: serial("id").primaryKey(),
    universiteId: integer("universite_id")
      .notNull()
      .references(() => universite.id, { onDelete: "restrict" }),
    adSoyad: varchar("ad_soyad", { length: 100 }).notNull(),
    eposta: varchar("eposta", { length: 150 }).notNull(),
    sifreHash: varchar("sifre_hash", { length: 100 }).notNull(),
    rol: varchar("rol", { length: 20, enum: ROLLER }).notNull().default("ogrenci"),
    aktifMi: boolean("aktif_mi").notNull().default(true),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    silinmeTarihi: zaman("silinme_tarihi"),
    epostaDogrulamaTarihi: zaman("eposta_dogrulama_tarihi"),
    ogrenciEposta: varchar("ogrenci_eposta", { length: 150 }),
    ogrenciDogrulamaTarihi: zaman("ogrenci_dogrulama_tarihi"),
    /** Etiketli örnek hesap (0005): giriş yapamaz, ilanlarına teklif verilemez */
    ornekMi: boolean("ornek_mi").notNull().default(false),
  },
  (t) => [
    uniqueIndex("ux_kullanici_eposta").on(sql`lower(${t.eposta})`),
    uniqueIndex("ux_kullanici_ogrenci_eposta")
      .on(sql`lower(${t.ogrenciEposta})`)
      .where(sql`${t.ogrenciEposta} IS NOT NULL`),
    index("ix_kullanici_universite").on(t.universiteId),
    check("chk_kullanici_ad_soyad", sql`length(trim(${t.adSoyad})) BETWEEN 3 AND 100`),
    check("chk_kullanici_eposta", sql`${t.eposta} ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'`),
    check("chk_kullanici_hash", sql`${t.sifreHash} ~ '^\\$2[aby]\\$[0-9]{2}\\$.{53}$'`),
    check("chk_kullanici_rol", sql`${t.rol} IN ('ogrenci', 'admin')`),
    check("chk_kullanici_silinme", sql`${t.silinmeTarihi} IS NULL OR NOT ${t.aktifMi}`),
    check("chk_kullanici_ogrenci_eposta", sql`${t.ogrenciEposta} IS NULL OR ${t.ogrenciEposta} ~ '^[^@\\s]+@[^@\\s]+\\.edu\\.tr$'`),
    check("chk_kullanici_ogrenci_dogrulama", sql`${t.ogrenciDogrulamaTarihi} IS NULL OR ${t.ogrenciEposta} IS NOT NULL`),
    check("chk_kullanici_ornek_rol", sql`NOT ${t.ornekMi} OR ${t.rol} = 'ogrenci'`),
  ],
);

export const oturum = pgTable(
  "oturum",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    kullaniciId: integer("kullanici_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    sonKullanma: zaman("son_kullanma").notNull(),
    kullaniciAraci: varchar("kullanici_araci", { length: 200 }),
  },
  (t) => [
    unique("uq_oturum_token").on(t.tokenHash),
    index("ix_oturum_kullanici").on(t.kullaniciId),
    index("ix_oturum_son_kullanma").on(t.sonKullanma),
    check("chk_oturum_hash", sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
    check("chk_oturum_sure", sql`${t.sonKullanma} > ${t.olusturmaTarihi}`),
  ],
);

export const hizSiniri = pgTable(
  "hiz_siniri",
  {
    anahtar: varchar("anahtar", { length: 200 }).primaryKey(),
    pencereBaslangic: zaman("pencere_baslangic").notNull(),
    sayac: integer("sayac").notNull(),
  },
  (t) => [check("chk_hiz_siniri_sayac", sql`${t.sayac} >= 0`)],
);

export const dogrulamaKodu = pgTable(
  "dogrulama_kodu",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    kullaniciId: integer("kullanici_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    amac: varchar("amac", { length: 10, enum: KOD_AMACLARI }).notNull(),
    eposta: varchar("eposta", { length: 150 }).notNull(),
    kodHash: char("kod_hash", { length: 64 }).notNull(),
    deneme: smallint("deneme").notNull().default(0),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    sonKullanma: zaman("son_kullanma").notNull(),
    kullanilmaTarihi: zaman("kullanilma_tarihi"),
  },
  (t) => [
    index("ix_kod_kullanici_amac").on(t.kullaniciId, t.amac, t.olusturmaTarihi.desc()),
    check("chk_kod_amac", sql`${t.amac} IN ('eposta', 'ogrenci', 'sifre')`),
    check("chk_kod_hash", sql`${t.kodHash} ~ '^[0-9a-f]{64}$'`),
    check("chk_kod_deneme", sql`${t.deneme} BETWEEN 0 AND 10`),
    check("chk_kod_sure", sql`${t.sonKullanma} > ${t.olusturmaTarihi}`),
  ],
);

export const kullaniciEngel = pgTable(
  "kullanici_engel",
  {
    engelleyenId: integer("engelleyen_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    engellenenId: integer("engellenen_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: "kullanici_engel_pkey", columns: [t.engelleyenId, t.engellenenId] }),
    index("ix_engel_engellenen").on(t.engellenenId),
    check("chk_engel_kendisi", sql`${t.engelleyenId} <> ${t.engellenenId}`),
  ],
);

// ---------------------------------------------------------------- İlan

export const ilan = pgTable(
  "ilan",
  {
    id: serial("id").primaryKey(),
    saticiId: integer("satici_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    kategoriId: integer("kategori_id")
      .notNull()
      .references(() => kategori.id, { onDelete: "restrict" }),
    baslik: varchar("baslik", { length: 120 }).notNull(),
    aciklama: varchar("aciklama", { length: 3000 }).notNull().default(""),
    fiyat: numeric("fiyat", { precision: 10, scale: 2 }).notNull(), // metin: kayan nokta hatası olmasın
    urunDurumu: varchar("urun_durumu", { length: 20, enum: URUN_DURUMLARI }).notNull(),
    durum: varchar("durum", { length: 20, enum: ILAN_DURUMLARI }).notNull().default("aktif"),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    guncellemeTarihi: zaman("guncelleme_tarihi").notNull().defaultNow(),
  },
  (t) => [
    index("ix_ilan_satici").on(t.saticiId),
    index("ix_ilan_kategori").on(t.kategoriId),
    // Kısmi index'ler: aramalar yalnızca satıştaki ilanlarda yapılır
    index("ix_ilan_aktif_yeni").on(t.olusturmaTarihi.desc()).where(sql`${t.durum} = 'aktif'`),
    index("ix_ilan_aktif_kategori_fiyat").on(t.kategoriId, t.fiyat).where(sql`${t.durum} = 'aktif'`),
    index("ix_ilan_aktif_baslik_trgm").using("gin", t.baslik.op("gin_trgm_ops")).where(sql`${t.durum} = 'aktif'`),
    index("ix_ilan_aktif_aciklama_trgm").using("gin", t.aciklama.op("gin_trgm_ops")).where(sql`${t.durum} = 'aktif'`),
    check("chk_ilan_baslik", sql`length(trim(${t.baslik})) >= 3`),
    check("chk_ilan_fiyat", sql`${t.fiyat} BETWEEN 0 AND 10000000`),
    check("chk_ilan_urun_durumu", sql`${t.urunDurumu} IN ('sifir', 'az_kullanilmis', 'iyi', 'yipranmis')`),
    check("chk_ilan_durum", sql`${t.durum} IN ('aktif', 'rezerve', 'satildi', 'kaldirildi', 'engellendi')`),
  ],
);

export const ilanGorseli = pgTable(
  "ilan_gorseli",
  {
    id: serial("id").primaryKey(),
    ilanId: integer("ilan_id")
      .notNull()
      .references(() => ilan.id, { onDelete: "cascade" }),
    url: varchar("url", { length: 500 }).notNull(),
    sira: smallint("sira").notNull(),
  },
  (t) => [
    unique("uq_gorsel_sira").on(t.ilanId, t.sira),
    check("chk_gorsel_sira", sql`${t.sira} BETWEEN 1 AND 8`),
    check("chk_gorsel_url", sql`${t.url} ~ '^https://[^\\s"<>]+$' OR ${t.url} ~ '^/(yuklemeler|demo|ornek)/[A-Za-z0-9._-]+$'`),
  ],
);

export const ilanGoruntulenme = pgTable(
  "ilan_goruntulenme",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    ilanId: integer("ilan_id")
      .notNull()
      .references(() => ilan.id, { onDelete: "cascade" }),
    kullaniciId: integer("kullanici_id").references(() => kullanici.id, { onDelete: "set null" }),
    ziyaretciId: uuid("ziyaretci_id"),
    zaman: zaman("zaman").notNull().defaultNow(),
  },
  (t) => [
    index("ix_goruntulenme_zaman").on(t.zaman),
    index("ix_goruntulenme_ilan_kullanici").on(t.ilanId, t.kullaniciId, t.zaman),
    index("ix_goruntulenme_ilan_ziyaretci").on(t.ilanId, t.ziyaretciId, t.zaman),
  ],
);

export const favori = pgTable(
  "favori",
  {
    kullaniciId: integer("kullanici_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    ilanId: integer("ilan_id")
      .notNull()
      .references(() => ilan.id, { onDelete: "cascade" }),
    eklenmeTarihi: zaman("eklenme_tarihi").notNull().defaultNow(),
  },
  (t) => [primaryKey({ name: "favori_pkey", columns: [t.kullaniciId, t.ilanId] }), index("ix_favori_ilan").on(t.ilanId)],
);

// ---------------------------------------------------------------- Teklif → işlem → değerlendirme

export const teklif = pgTable(
  "teklif",
  {
    id: serial("id").primaryKey(),
    ilanId: integer("ilan_id")
      .notNull()
      .references(() => ilan.id, { onDelete: "cascade" }),
    aliciId: integer("alici_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    tutar: numeric("tutar", { precision: 10, scale: 2 }).notNull(),
    mesaj: varchar("mesaj", { length: 500 }),
    durum: varchar("durum", { length: 20, enum: TEKLIF_DURUMLARI }).notNull().default("beklemede"),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    guncellemeTarihi: zaman("guncelleme_tarihi").notNull().defaultNow(),
  },
  (t) => [
    index("ix_teklif_ilan").on(t.ilanId, t.durum),
    index("ix_teklif_alici").on(t.aliciId),
    // Bir alıcının bir ilanda tek bekleyen teklifi; bir ilanda tek kabul edilmiş teklif
    uniqueIndex("ux_teklif_tek_bekleyen").on(t.ilanId, t.aliciId).where(sql`${t.durum} = 'beklemede'`),
    uniqueIndex("ux_teklif_tek_kabul").on(t.ilanId).where(sql`${t.durum} = 'kabul_edildi'`),
    check("chk_teklif_tutar", sql`${t.tutar} > 0 AND ${t.tutar} <= 10000000`),
    check("chk_teklif_durum", sql`${t.durum} IN ('beklemede', 'kabul_edildi', 'reddedildi', 'geri_cekildi', 'iptal')`),
  ],
);

export const islem = pgTable(
  "islem",
  {
    id: serial("id").primaryKey(),
    teklifId: integer("teklif_id")
      .notNull()
      .references(() => teklif.id, { onDelete: "restrict" }),
    bulusmaNoktasiId: integer("bulusma_noktasi_id").references(() => bulusmaNoktasi.id, { onDelete: "set null" }),
    bulusmaZamani: zaman("bulusma_zamani").notNull(),
    durum: varchar("durum", { length: 20, enum: ISLEM_DURUMLARI }).notNull().default("bekliyor"),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    sonuclanmaTarihi: zaman("sonuclanma_tarihi"),
  },
  (t) => [
    unique("uq_islem_teklif").on(t.teklifId),
    index("ix_islem_bulusma_noktasi").on(t.bulusmaNoktasiId),
    check("chk_islem_durum", sql`${t.durum} IN ('bekliyor', 'tamamlandi', 'iptal')`),
    check("chk_islem_sonuclanma", sql`(${t.durum} = 'bekliyor') = (${t.sonuclanmaTarihi} IS NULL)`),
  ],
);

export const degerlendirme = pgTable(
  "degerlendirme",
  {
    id: serial("id").primaryKey(),
    islemId: integer("islem_id")
      .notNull()
      .references(() => islem.id, { onDelete: "cascade" }),
    degerlendirenId: integer("degerlendiren_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    puan: smallint("puan").notNull(),
    yorum: varchar("yorum", { length: 500 }),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
  },
  (t) => [
    unique("uq_degerlendirme_kisi").on(t.islemId, t.degerlendirenId),
    index("ix_degerlendirme_degerlendiren").on(t.degerlendirenId),
    check("chk_degerlendirme_puan", sql`${t.puan} BETWEEN 1 AND 5`),
  ],
);

// ---------------------------------------------------------------- Bildirim ve şikâyet

export const bildirim = pgTable(
  "bildirim",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    kullaniciId: integer("kullanici_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    tur: varchar("tur", { length: 30, enum: BILDIRIM_TURLERI }).notNull(),
    ilanId: integer("ilan_id").references(() => ilan.id, { onDelete: "cascade" }),
    teklifId: integer("teklif_id").references(() => teklif.id, { onDelete: "cascade" }),
    islemId: integer("islem_id").references(() => islem.id, { onDelete: "cascade" }),
    okunduTarihi: zaman("okundu_tarihi"),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
  },
  (t) => [
    index("ix_bildirim_kullanici_zaman").on(t.kullaniciId, t.olusturmaTarihi.desc()),
    index("ix_bildirim_okunmamis").on(t.kullaniciId).where(sql`${t.okunduTarihi} IS NULL`),
    check("chk_bildirim_hedef", sql`num_nonnulls(${t.ilanId}, ${t.teklifId}, ${t.islemId}) >= 1`),
    check(
      "chk_bildirim_tur",
      sql`${t.tur} IN ('yeni_teklif', 'teklif_kabul', 'teklif_red', 'islem_iptal', 'ilan_tekrar_satista',
                       'islem_tamamlandi', 'degerlendirme_hatirlatma', 'ilan_kaldirildi')`,
    ),
  ],
);

export const sikayet = pgTable(
  "sikayet",
  {
    id: serial("id").primaryKey(),
    sikayetEdenId: integer("sikayet_eden_id")
      .notNull()
      .references(() => kullanici.id, { onDelete: "cascade" }),
    ilanId: integer("ilan_id").references(() => ilan.id, { onDelete: "cascade" }),
    sikayetEdilenId: integer("sikayet_edilen_id").references(() => kullanici.id, { onDelete: "cascade" }),
    sebep: varchar("sebep", { length: 30, enum: SIKAYET_SEBEPLERI }).notNull(),
    aciklama: varchar("aciklama", { length: 500 }),
    durum: varchar("durum", { length: 20, enum: SIKAYET_DURUMLARI }).notNull().default("acik"),
    inceleyenId: integer("inceleyen_id").references(() => kullanici.id, { onDelete: "set null" }),
    olusturmaTarihi: zaman("olusturma_tarihi").notNull().defaultNow(),
    sonuclanmaTarihi: zaman("sonuclanma_tarihi"),
  },
  (t) => [
    // Aynı kişi aynı hedefi, önceki şikâyeti açıkken ikinci kez şikâyet edemez
    uniqueIndex("ux_sikayet_acik")
      .on(t.sikayetEdenId, sql`COALESCE(${t.ilanId}, 0)`, sql`COALESCE(${t.sikayetEdilenId}, 0)`)
      .where(sql`${t.durum} = 'acik'`),
    index("ix_sikayet_acik_kuyruk").on(t.olusturmaTarihi).where(sql`${t.durum} = 'acik'`),
    check("chk_sikayet_hedef", sql`num_nonnulls(${t.ilanId}, ${t.sikayetEdilenId}) = 1`),
    check(
      "chk_sikayet_sebep",
      sql`${t.sebep} IN ('yaniltici', 'yasakli_urun', 'dolandiricilik', 'taciz', 'uygunsuz_icerik', 'diger')`,
    ),
    check("chk_sikayet_durum", sql`${t.durum} IN ('acik', 'islem_yapildi', 'reddedildi')`),
    check("chk_sikayet_sonuclanma", sql`(${t.durum} = 'acik') = (${t.sonuclanmaTarihi} IS NULL)`),
  ],
);

// ---------------------------------------------------------------- Görünümler (migration'larda tanımlı; burada yalnızca okunur)

/** İşlemin türetilmiş bilgileri: ilan, satıcı, alıcı, fiyat (3NF: islem tablosuna yazılmaz) */
export const vIslemDetay = pgView("v_islem_detay", {
  islemId: integer("islem_id").notNull(),
  islemDurum: varchar("islem_durum", { length: 20, enum: ISLEM_DURUMLARI }).notNull(),
  teklifId: integer("teklif_id").notNull(),
  ilanId: integer("ilan_id").notNull(),
  baslik: varchar("baslik", { length: 120 }).notNull(),
  saticiId: integer("satici_id").notNull(),
  aliciId: integer("alici_id").notNull(),
  satisFiyati: numeric("satis_fiyati", { precision: 10, scale: 2 }).notNull(),
  bulusmaNoktasiId: integer("bulusma_noktasi_id"),
  bulusmaNoktasi: varchar("bulusma_noktasi", { length: 100 }),
  bulusmaZamani: zaman("bulusma_zamani").notNull(),
  olusturmaTarihi: zaman("olusturma_tarihi").notNull(),
  sonuclanmaTarihi: zaman("sonuclanma_tarihi"),
}).existing();

/** Değerlendirmenin kimi değerlendirdiği (türetilmiş) */
export const vDegerlendirmeDetay = pgView("v_degerlendirme_detay", {
  id: integer("id").notNull(),
  islemId: integer("islem_id").notNull(),
  degerlendirenId: integer("degerlendiren_id").notNull(),
  degerlendirilenId: integer("degerlendirilen_id").notNull(),
  puan: smallint("puan").notNull(),
  yorum: varchar("yorum", { length: 500 }),
  olusturmaTarihi: zaman("olusturma_tarihi").notNull(),
}).existing();

/** Kullanıcı puanı: hiç değerlendirmesi olmayan da satır alır (ortalama null) */
export const vKullaniciPuan = pgView("v_kullanici_puan", {
  kullaniciId: integer("kullanici_id").notNull(),
  degerlendirmeSayisi: bigint("degerlendirme_sayisi", { mode: "number" }).notNull(),
  ortalamaPuan: numeric("ortalama_puan"),
}).existing();
