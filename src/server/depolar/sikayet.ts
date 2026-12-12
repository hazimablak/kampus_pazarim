import "server-only";
import { and, asc, count, desc, eq, gt, inArray, isNull, ne, not, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";
import type { SikayetSebebi } from "@/lib/format";
import type { Rol } from "@/server/auth/yetki";

// Şikâyet deposu ve yönetim paneli özetleri.

export async function sikayetEkle(v: {
  sikayetEdenId: number;
  ilanId: number | null;
  sikayetEdilenId: number | null;
  sebep: SikayetSebebi;
  aciklama: string | null;
}): Promise<number> {
  const [s] = await vt().insert(t.sikayet).values(v).returning({ id: t.sikayet.id });
  return s!.id;
}

export type SikayetDurumu = (typeof t.SIKAYET_DURUMLARI)[number];

export type SikayetSatiri = {
  id: number;
  sebep: SikayetSebebi;
  aciklama: string | null;
  durum: SikayetDurumu;
  olusturma_tarihi: Date;
  sonuclanma_tarihi: Date | null;
  sikayet_eden_id: number;
  sikayet_eden_ad: string;
  ilan_id: number | null;
  ilan_baslik: string | null;
  ilan_durum: string | null;
  hedef_kullanici_id: number; // ilan şikâyetinde ilanın sahibi
  hedef_kullanici_ad: string;
  hedef_aktif: boolean;
  hedef_rol: Rol;
  inceleyen_ad: string | null;
  ayni_hedefe_acik: number; // aynı hedef için toplam açık şikâyet (önceliklendirme)
};

export function sikayetler(durum: "acik" | "kapali", limit = 100): Promise<SikayetSatiri[]> {
  // Dıştaki şikâyet "s" adıyla; alt sorgudaki sayım tablonun kendisi üzerinden (aynı hedefe açık şikâyetler)
  const s = alias(t.sikayet, "s");
  const x = t.sikayet;
  const eden = alias(t.kullanici, "eden");
  const hedef = alias(t.kullanici, "hedef");
  const inc = alias(t.kullanici, "inc");
  const il = alias(t.ilan, "il");
  return (
    vt()
      .select({
        id: s.id,
        sebep: s.sebep,
        aciklama: s.aciklama,
        durum: s.durum,
        olusturma_tarihi: s.olusturmaTarihi,
        sonuclanma_tarihi: s.sonuclanmaTarihi,
        sikayet_eden_id: s.sikayetEdenId,
        sikayet_eden_ad: eden.adSoyad,
        ilan_id: s.ilanId,
        ilan_baslik: il.baslik,
        ilan_durum: il.durum,
        hedef_kullanici_id: hedef.id,
        hedef_kullanici_ad: hedef.adSoyad,
        hedef_aktif: hedef.aktifMi,
        hedef_rol: hedef.rol,
        inceleyen_ad: inc.adSoyad,
        ayni_hedefe_acik: vt().$count(
          x,
          and(
            eq(x.durum, "acik"),
            sql`COALESCE(${x.ilanId}, 0) = COALESCE(${s.ilanId}, 0)`,
            sql`COALESCE(${x.sikayetEdilenId}, 0) = COALESCE(${s.sikayetEdilenId}, 0)`,
          ),
        ),
      })
      .from(s)
      .innerJoin(eden, eq(eden.id, s.sikayetEdenId))
      .leftJoin(il, eq(il.id, s.ilanId))
      .innerJoin(hedef, eq(hedef.id, sql`COALESCE(${s.sikayetEdilenId}, ${il.saticiId})`))
      .leftJoin(inc, eq(inc.id, s.inceleyenId))
      .where(durum === "acik" ? eq(s.durum, "acik") : ne(s.durum, "acik"))
      // Açıklar: en eski üstte (sıra bekleyen); kapalılar: en son sonuçlanan üstte
      .orderBy(durum === "acik" ? asc(s.olusturmaTarihi) : sql`${s.sonuclanmaTarihi} DESC NULLS LAST`)
      .limit(limit)
  );
}

export async function sikayetKilitle(
  id: number,
  istemci: Istemci,
): Promise<{ id: number; durum: string; ilan_id: number | null; hedef_kullanici_id: number } | null> {
  const [s] = await istemci
    .select({
      id: t.sikayet.id,
      durum: t.sikayet.durum,
      ilan_id: t.sikayet.ilanId,
      hedef_kullanici_id: sql<number>`COALESCE(${t.sikayet.sikayetEdilenId}, ${t.ilan.saticiId})`.mapWith(Number),
    })
    .from(t.sikayet)
    .leftJoin(t.ilan, eq(t.ilan.id, t.sikayet.ilanId))
    .where(eq(t.sikayet.id, id))
    .for("update", { of: t.sikayet });
  return s ?? null;
}

/** Aynı hedefe ait tüm açık şikâyetleri birlikte kapatır (aynı ilan 5 kez şikâyet edildiyse 5'i de) */
export async function hedefinSikayetleriniKapat(
  v: { ilanId: number | null; kullaniciId: number | null; sonuc: "islem_yapildi" | "reddedildi"; inceleyenId: number },
  istemci: Istemci,
): Promise<number> {
  if (v.ilanId === null && v.kullaniciId === null) return 0;
  const s = await istemci
    .update(t.sikayet)
    .set({ durum: v.sonuc, inceleyenId: v.inceleyenId, sonuclanmaTarihi: sql`now()` })
    .where(
      and(
        eq(t.sikayet.durum, "acik"),
        or(
          v.ilanId !== null ? eq(t.sikayet.ilanId, v.ilanId) : undefined,
          v.kullaniciId !== null ? eq(t.sikayet.sikayetEdilenId, v.kullaniciId) : undefined,
        ),
      ),
    )
    .returning({ id: t.sikayet.id });
  return s.length;
}

/** Tek bir şikâyeti kapatır */
export async function sikayetiKapat(
  id: number,
  sonuc: "islem_yapildi" | "reddedildi",
  inceleyenId: number,
  istemci: Istemci,
): Promise<void> {
  await istemci
    .update(t.sikayet)
    .set({ durum: sonuc, inceleyenId, sonuclanmaTarihi: sql`now()` })
    .where(and(eq(t.sikayet.id, id), eq(t.sikayet.durum, "acik")));
}

export type AdminOzeti = {
  aktif_kullanici: number;
  askidaki_kullanici: number;
  satistaki_ilan: number;
  rezerve_ilan: number;
  bekleyen_teklif: number;
  tamamlanan_satis: number;
  toplam_hacim: string;
  ortalama_satis: string | null;
  acik_sikayet: number;
  son7_yeni_kullanici: number;
  son7_yeni_ilan: number;
  /** Etiketli örnek içerik (0005-0006): yukarıdaki gerçek sayılara katılmaz, ayrı gösterilir */
  ornek_kullanici: number;
  ornek_ilan: number;
  ornek_satistaki_ilan: number;
  ornek_rezerve_ilan: number;
  ornek_bekleyen_teklif: number;
  ornek_satis: number;
  ornek_hacim: string;
};

const yediGunOnce = sql`now() - interval '7 days'`;
const ornekHesaplar = sql`(SELECT id FROM kullanici WHERE ornek_mi)`;
/** Satıcısı örnek hesap olan / olmayan ilan */
const gercekIlan = sql`${t.ilan.saticiId} NOT IN ${ornekHesaplar}`;
const ornekIlan = sql`${t.ilan.saticiId} IN ${ornekHesaplar}`;
const ornekIlanlar = sql`(SELECT id FROM ilan WHERE satici_id IN ${ornekHesaplar})`;

/** Yönetim paneli özeti: aggregate fonksiyonları (COUNT, SUM, AVG) gerçek amaçla — tek sorgu.
 *  Gerçek ve örnek içerik ayrı sayılır (örnek satış hacmi gerçek hacme karışmaz). */
export async function adminOzeti(): Promise<AdminOzeti> {
  const v = t.vIslemDetay;
  const k = t.kullanici;
  const tk = t.teklif;
  const ornekSatis = sql`${v.saticiId} IN ${ornekHesaplar}`;
  const [s] = await vt()
    .select({
      aktif_kullanici: vt().$count(k, and(eq(k.aktifMi, true), not(k.ornekMi))),
      askidaki_kullanici: vt().$count(k, and(not(k.aktifMi), isNull(k.silinmeTarihi))),
      satistaki_ilan: vt().$count(t.ilan, and(eq(t.ilan.durum, "aktif"), gercekIlan)),
      rezerve_ilan: vt().$count(t.ilan, and(eq(t.ilan.durum, "rezerve"), gercekIlan)),
      bekleyen_teklif: vt().$count(tk, and(eq(tk.durum, "beklemede"), sql`${tk.ilanId} NOT IN ${ornekIlanlar}`)),
      tamamlanan_satis: sql<number>`count(*) FILTER (WHERE NOT ${ornekSatis})`.mapWith(Number),
      toplam_hacim: sql<string>`COALESCE(sum(${v.satisFiyati}) FILTER (WHERE NOT ${ornekSatis}), 0)`,
      ortalama_satis: sql<string | null>`round(avg(${v.satisFiyati}) FILTER (WHERE NOT ${ornekSatis}), 2)`,
      acik_sikayet: vt().$count(t.sikayet, eq(t.sikayet.durum, "acik")),
      son7_yeni_kullanici: vt().$count(k, and(gt(k.olusturmaTarihi, yediGunOnce), not(k.ornekMi))),
      son7_yeni_ilan: vt().$count(t.ilan, and(gt(t.ilan.olusturmaTarihi, yediGunOnce), gercekIlan)),
      ornek_kullanici: vt().$count(k, eq(k.ornekMi, true)),
      ornek_ilan: vt().$count(t.ilan, ornekIlan),
      ornek_satistaki_ilan: vt().$count(t.ilan, and(eq(t.ilan.durum, "aktif"), ornekIlan)),
      ornek_rezerve_ilan: vt().$count(t.ilan, and(eq(t.ilan.durum, "rezerve"), ornekIlan)),
      ornek_bekleyen_teklif: vt().$count(tk, and(eq(tk.durum, "beklemede"), sql`${tk.ilanId} IN ${ornekIlanlar}`)),
      ornek_satis: sql<number>`count(*) FILTER (WHERE ${ornekSatis})`.mapWith(Number),
      ornek_hacim: sql<string>`COALESCE(sum(${v.satisFiyati}) FILTER (WHERE ${ornekSatis}), 0)`,
    })
    .from(v)
    .where(eq(v.islemDurum, "tamamlandi"));
  return s!;
}

export type UniversiteIstatistigi = {
  universite_adi: string;
  kullanici: number;
  aktif_ilan: number;
  tamamlanan_satis: number;
  hacim: string;
};

/** Üniversite bazında özet: her üniversite için kullanıcı, ilan ve satış sayıları (aggregate) */
export function universiteIstatistikleri(): Promise<UniversiteIstatistigi[]> {
  const u = t.universite;
  const k = t.kullanici;
  const v = t.vIslemDetay;
  // Tamamlanan satışlar satıcının üniversitesine göre gruplanır, üniversite listesine LEFT JOIN ile bağlanır
  const satis = vt()
    .select({
      universiteId: k.universiteId,
      sayi: count().as("sayi"),
      hacim: sql<string>`sum(${v.satisFiyati})`.as("hacim"),
    })
    .from(v)
    .innerJoin(k, eq(k.id, v.saticiId))
    .where(and(eq(v.islemDurum, "tamamlandi"), not(k.ornekMi)))
    .groupBy(k.universiteId)
    .as("satis");
  // Örnek hesaplar ve ilanları sayılmaz
  const universitedenSatici = vt()
    .select({ id: k.id })
    .from(k)
    .where(and(eq(k.universiteId, u.id), not(k.ornekMi)));
  const kullaniciSayisi = vt().$count(k, and(eq(k.universiteId, u.id), eq(k.aktifMi, true), not(k.ornekMi)));

  return vt()
    .select({
      universite_adi: u.ad,
      kullanici: kullaniciSayisi,
      aktif_ilan: vt().$count(t.ilan, and(eq(t.ilan.durum, "aktif"), inArray(t.ilan.saticiId, universitedenSatici))),
      tamamlanan_satis: sql<number>`COALESCE(${satis.sayi}, 0)`.mapWith(Number),
      hacim: sql<string>`COALESCE(${satis.hacim}, 0)::text`,
    })
    .from(u)
    .leftJoin(satis, eq(satis.universiteId, u.id))
    .orderBy(desc(kullaniciSayisi), asc(u.ad));
}
