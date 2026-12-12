import "server-only";
import { and, asc, count, countDistinct, eq, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { ilkSatir, vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";

// Katalog deposu: referans veriler (üniversite, kategori, buluşma noktası).
// Depolar sadece veri erişimi yapar; yetki ve iş kuralı servistedir (PROJE_PLANI.md §5.1).
// Tablolar `t.` önekiyle: depo fonksiyonlarının adları (universite, kategori) tablo adlarıyla karışmasın.

export type Universite = { id: number; ad: string; sehir: string; eposta_alan_adi: string };

const UNIVERSITE_ALANLARI = {
  id: t.universite.id,
  ad: t.universite.ad,
  sehir: t.universite.sehir,
  eposta_alan_adi: t.universite.epostaAlanAdi,
};

export function universiteler(): Promise<Universite[]> {
  return vt().select(UNIVERSITE_ALANLARI).from(t.universite).orderBy(asc(t.universite.ad));
}

export async function universite(id: number): Promise<Universite | null> {
  const [u] = await vt().select(UNIVERSITE_ALANLARI).from(t.universite).where(eq(t.universite.id, id));
  return u ?? null;
}

export type UniversiteOzeti = Universite & { kullanici_sayisi: number; aktif_ilan_sayisi: number };

/** Admin listesi: silinip silinemeyeceğini göstermek için kullanıcı sayısıyla */
export function universiteOzetleri(): Promise<UniversiteOzeti[]> {
  return vt()
    .select({
      ...UNIVERSITE_ALANLARI,
      kullanici_sayisi: countDistinct(t.kullanici.id),
      aktif_ilan_sayisi: sql<number>`count(DISTINCT ${t.ilan.id}) FILTER (WHERE ${t.ilan.durum} = 'aktif')`.mapWith(
        Number,
      ),
    })
    .from(t.universite)
    .leftJoin(t.kullanici, and(eq(t.kullanici.universiteId, t.universite.id), isNull(t.kullanici.silinmeTarihi)))
    .leftJoin(t.ilan, eq(t.ilan.saticiId, t.kullanici.id))
    .groupBy(t.universite.id)
    .orderBy(asc(t.universite.ad));
}

export type UniversiteGirdisi = { ad: string; sehir: string; epostaAlanAdi: string };

export async function universiteEkle(v: UniversiteGirdisi): Promise<number> {
  const [u] = await vt().insert(t.universite).values(v).returning({ id: t.universite.id });
  return u!.id;
}

export async function universiteGuncelle(id: number, v: UniversiteGirdisi): Promise<boolean> {
  const s = await vt().update(t.universite).set(v).where(eq(t.universite.id, id)).returning({ id: t.universite.id });
  return s.length > 0;
}

export async function universiteSil(id: number): Promise<boolean> {
  const s = await vt().delete(t.universite).where(eq(t.universite.id, id)).returning({ id: t.universite.id });
  return s.length > 0;
}

/** Bu üniversitenin kullanıcısı var mı (alan adı değişirse okul e-postası kuralı bozulur) */
export async function universiteninKullanicisiVarMi(id: number): Promise<boolean> {
  const s = await vt()
    .select({ id: t.kullanici.id })
    .from(t.kullanici)
    .where(eq(t.kullanici.universiteId, id))
    .limit(1);
  return s.length > 0;
}

// ---------------------------------------------------------------- Kategori

export type Kategori = { id: number; ad: string; ust_kategori_id: number | null };
export type KategoriAgaci = Kategori & { altlar: (Kategori & { ilan_sayisi: number })[]; ilan_sayisi: number };

const KATEGORI_ALANLARI = { id: t.kategori.id, ad: t.kategori.ad, ust_kategori_id: t.kategori.ustKategoriId };
const ust = alias(t.kategori, "ust");

/** Ana kategori, ardından onun altları; ana kategoriler alfabetik */
export function kategoriler(): Promise<Kategori[]> {
  return vt()
    .select(KATEGORI_ALANLARI)
    .from(t.kategori)
    .leftJoin(ust, eq(ust.id, t.kategori.ustKategoriId))
    .orderBy(
      sql`COALESCE(${ust.ad}, ${t.kategori.ad})`,
      sql`${t.kategori.ustKategoriId} NULLS FIRST`,
      asc(t.kategori.ad),
    );
}

export async function kategori(id: number): Promise<(Kategori & { alt_sayisi: number; ust_ad: string | null }) | null> {
  const [k] = await vt()
    .select({
      ...KATEGORI_ALANLARI,
      ust_ad: ust.ad,
      // Aynı tablonun alt sorgusu: içerideki tabloya ayrı ad (alt) verilir, dıştaki kategori.id ile bağlanır
      alt_sayisi:
        sql<number>`(SELECT count(*) FROM kategori AS alt WHERE alt.ust_kategori_id = ${t.kategori.id})`.mapWith(
          Number,
        ),
    })
    .from(t.kategori)
    .leftJoin(ust, eq(ust.id, t.kategori.ustKategoriId))
    .where(eq(t.kategori.id, id));
  return k ?? null;
}

/** Ana kategoriler ve altları; admin paneli için ilan sayısıyla */
export async function kategoriAgaci(): Promise<KategoriAgaci[]> {
  const satirlar = await vt()
    .select({ ...KATEGORI_ALANLARI, ilan_sayisi: count(t.ilan.id) })
    .from(t.kategori)
    .leftJoin(t.ilan, eq(t.ilan.kategoriId, t.kategori.id))
    .groupBy(t.kategori.id)
    .orderBy(asc(t.kategori.ad));
  const analar = satirlar.filter((k) => k.ust_kategori_id === null);
  return analar.map((a) => ({ ...a, altlar: satirlar.filter((k) => k.ust_kategori_id === a.id) }));
}

export async function kategoriEkle(ad: string, ustKategoriId: number | null): Promise<number> {
  const [k] = await vt().insert(t.kategori).values({ ad, ustKategoriId }).returning({ id: t.kategori.id });
  return k!.id;
}

export async function kategoriGuncelle(id: number, ad: string): Promise<boolean> {
  const s = await vt().update(t.kategori).set({ ad }).where(eq(t.kategori.id, id)).returning({ id: t.kategori.id });
  return s.length > 0;
}

export async function kategoriSil(id: number): Promise<boolean> {
  const s = await vt().delete(t.kategori).where(eq(t.kategori.id, id)).returning({ id: t.kategori.id });
  return s.length > 0;
}

// ---------------------------------------------------------------- Buluşma noktası

export type BulusmaNoktasi = { id: number; universite_id: number; ad: string; aciklama: string | null };

const NOKTA_ALANLARI = {
  id: t.bulusmaNoktasi.id,
  universite_id: t.bulusmaNoktasi.universiteId,
  ad: t.bulusmaNoktasi.ad,
  aciklama: t.bulusmaNoktasi.aciklama,
};

export function bulusmaNoktalari(universiteId: number, istemci: Istemci = vt()): Promise<BulusmaNoktasi[]> {
  return istemci
    .select(NOKTA_ALANLARI)
    .from(t.bulusmaNoktasi)
    .where(eq(t.bulusmaNoktasi.universiteId, universiteId))
    .orderBy(asc(t.bulusmaNoktasi.ad));
}

export type BulusmaNoktasiOzeti = BulusmaNoktasi & { universite_adi: string; islem_sayisi: number };

export function tumBulusmaNoktalari(): Promise<BulusmaNoktasiOzeti[]> {
  return vt()
    .select({
      ...NOKTA_ALANLARI,
      universite_adi: t.universite.ad,
      islem_sayisi: vt().$count(t.islem, eq(t.islem.bulusmaNoktasiId, t.bulusmaNoktasi.id)),
    })
    .from(t.bulusmaNoktasi)
    .innerJoin(t.universite, eq(t.universite.id, t.bulusmaNoktasi.universiteId))
    .orderBy(asc(t.universite.ad), asc(t.bulusmaNoktasi.ad));
}

export type BulusmaNoktasiGirdisi = { universiteId: number; ad: string; aciklama: string | null };

export async function bulusmaNoktasiEkle(v: BulusmaNoktasiGirdisi): Promise<number> {
  const [n] = await vt().insert(t.bulusmaNoktasi).values(v).returning({ id: t.bulusmaNoktasi.id });
  return n!.id;
}

export async function bulusmaNoktasiGuncelle(id: number, ad: string, aciklama: string | null): Promise<boolean> {
  const s = await vt()
    .update(t.bulusmaNoktasi)
    .set({ ad, aciklama })
    .where(eq(t.bulusmaNoktasi.id, id))
    .returning({ id: t.bulusmaNoktasi.id });
  return s.length > 0;
}

export async function bulusmaNoktasiSil(id: number): Promise<boolean> {
  const s = await vt()
    .delete(t.bulusmaNoktasi)
    .where(eq(t.bulusmaNoktasi.id, id))
    .returning({ id: t.bulusmaNoktasi.id });
  return s.length > 0;
}

// ---------------------------------------------------------------- Özet

export type GenelSayilar = { universite: number; aktif_ilan: number; kullanici: number };

/** Ana sayfa ve sağlık kontrolü için küçük özet */
export async function genelSayilar(): Promise<GenelSayilar> {
  const [universite, aktif_ilan, kullanici] = await Promise.all([
    vt().$count(t.universite),
    vt().$count(t.ilan, eq(t.ilan.durum, "aktif")),
    vt().$count(t.kullanici, eq(t.kullanici.aktifMi, true)),
  ]);
  return { universite, aktif_ilan, kullanici };
}

/** Açılış şeridi: katılan öğrenci hesapları (yönetici hariç) ve satıştaki ilanlar */
export async function acilisSayilari(): Promise<{ ogrenci: number; ilan: number }> {
  const [ogrenci, ilan] = await Promise.all([
    vt().$count(
      t.kullanici,
      and(
        eq(t.kullanici.rol, "ogrenci"),
        eq(t.kullanici.aktifMi, true),
        isNull(t.kullanici.silinmeTarihi),
        eq(t.kullanici.ornekMi, false),
      ),
    ),
    // Örnek hesapların ilanları gerçek sayıya katılmaz
    vt().$count(
      t.ilan,
      and(eq(t.ilan.durum, "aktif"), sql`${t.ilan.saticiId} NOT IN (SELECT id FROM kullanici WHERE ornek_mi)`),
    ),
  ]);
  return { ogrenci, ilan };
}

/** Etiketli örnek içeriği (0005) siler: veritabanı fonksiyonu örnek ilanları ve hesapları tek seferde kaldırır */
export async function ornekIcerigiKaldir(): Promise<{ silinen_ilan: number; silinen_kullanici: number }> {
  const r = await ilkSatir<{ silinen_ilan: number; silinen_kullanici: number }>(
    sql`SELECT silinen_ilan, silinen_kullanici FROM fn_ornek_icerigi_kaldir()`,
  );
  return r ?? { silinen_ilan: 0, silinen_kullanici: 0 };
}
