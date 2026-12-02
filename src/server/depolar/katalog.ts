import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";

// Katalog deposu: referans veriler (üniversite, kategori, buluşma noktası).
// Depolar sadece veri erişimi yapar; yetki ve iş kuralı servistedir (PROJE_PLANI.md §5.1).

export type Universite = { id: number; ad: string; sehir: string; eposta_alan_adi: string };

export function universiteler(): Promise<Universite[]> {
  return sorgu<Universite>(`SELECT id, ad, sehir, eposta_alan_adi FROM universite ORDER BY ad`);
}

export function universite(id: number): Promise<Universite | null> {
  return tekSatir<Universite>(`SELECT id, ad, sehir, eposta_alan_adi FROM universite WHERE id = $1`, [id]);
}

export type UniversiteOzeti = Universite & { kullanici_sayisi: number; aktif_ilan_sayisi: number };

/** Admin listesi: silinip silinemeyeceğini göstermek için kullanıcı sayısıyla */
export function universiteOzetleri(): Promise<UniversiteOzeti[]> {
  return sorgu<UniversiteOzeti>(
    `SELECT u.id, u.ad, u.sehir, u.eposta_alan_adi,
            count(DISTINCT k.id)::int AS kullanici_sayisi,
            count(DISTINCT il.id) FILTER (WHERE il.durum = 'aktif')::int AS aktif_ilan_sayisi
       FROM universite u
       LEFT JOIN kullanici k ON k.universite_id = u.id AND k.silinme_tarihi IS NULL
       LEFT JOIN ilan il ON il.satici_id = k.id
      GROUP BY u.id
      ORDER BY u.ad`,
  );
}

export type UniversiteGirdisi = { ad: string; sehir: string; epostaAlanAdi: string };

export async function universiteEkle(v: UniversiteGirdisi): Promise<number> {
  const s = await tekSatir<{ id: number }>(
    `INSERT INTO universite (ad, sehir, eposta_alan_adi) VALUES ($1, $2, $3) RETURNING id`,
    [v.ad, v.sehir, v.epostaAlanAdi],
  );
  return s!.id;
}

export async function universiteGuncelle(id: number, v: UniversiteGirdisi): Promise<boolean> {
  const s = await sorgu(`UPDATE universite SET ad = $2, sehir = $3, eposta_alan_adi = $4 WHERE id = $1 RETURNING id`, [
    id,
    v.ad,
    v.sehir,
    v.epostaAlanAdi,
  ]);
  return s.length > 0;
}

export async function universiteSil(id: number): Promise<boolean> {
  return (await sorgu(`DELETE FROM universite WHERE id = $1 RETURNING id`, [id])).length > 0;
}

/** Bu alan adına ait kullanıcı var mı (alan adı değişirse e-posta kuralı bozulur) */
export async function universiteninKullanicisiVarMi(id: number): Promise<boolean> {
  return !!(await tekSatir(`SELECT 1 FROM kullanici WHERE universite_id = $1 LIMIT 1`, [id]));
}

// ---------------------------------------------------------------- Kategori

export type Kategori = { id: number; ad: string; ust_kategori_id: number | null };
export type KategoriAgaci = Kategori & { altlar: (Kategori & { ilan_sayisi: number })[]; ilan_sayisi: number };

export function kategoriler(): Promise<Kategori[]> {
  return sorgu<Kategori>(
    `SELECT k.id, k.ad, k.ust_kategori_id
       FROM kategori k
       LEFT JOIN kategori ust ON ust.id = k.ust_kategori_id
      ORDER BY COALESCE(ust.ad, k.ad), k.ust_kategori_id NULLS FIRST, k.ad`,
  );
}

export function kategori(id: number): Promise<(Kategori & { alt_sayisi: number; ust_ad: string | null }) | null> {
  return tekSatir(
    `SELECT k.id, k.ad, k.ust_kategori_id, ust.ad AS ust_ad,
            (SELECT count(*)::int FROM kategori a WHERE a.ust_kategori_id = k.id) AS alt_sayisi
       FROM kategori k
       LEFT JOIN kategori ust ON ust.id = k.ust_kategori_id
      WHERE k.id = $1`,
    [id],
  );
}

/** Ana kategoriler ve altları; admin paneli için ilan sayısıyla */
export async function kategoriAgaci(): Promise<KategoriAgaci[]> {
  const satirlar = await sorgu<Kategori & { ilan_sayisi: number }>(
    `SELECT k.id, k.ad, k.ust_kategori_id, count(il.id)::int AS ilan_sayisi
       FROM kategori k
       LEFT JOIN ilan il ON il.kategori_id = k.id
      GROUP BY k.id
      ORDER BY k.ad`,
  );
  const analar = satirlar.filter((k) => k.ust_kategori_id === null);
  return analar.map((a) => ({ ...a, altlar: satirlar.filter((k) => k.ust_kategori_id === a.id) }));
}

export async function kategoriEkle(ad: string, ustKategoriId: number | null): Promise<number> {
  const s = await tekSatir<{ id: number }>(`INSERT INTO kategori (ad, ust_kategori_id) VALUES ($1, $2) RETURNING id`, [
    ad,
    ustKategoriId,
  ]);
  return s!.id;
}

export async function kategoriGuncelle(id: number, ad: string): Promise<boolean> {
  return (await sorgu(`UPDATE kategori SET ad = $2 WHERE id = $1 RETURNING id`, [id, ad])).length > 0;
}

export async function kategoriSil(id: number): Promise<boolean> {
  return (await sorgu(`DELETE FROM kategori WHERE id = $1 RETURNING id`, [id])).length > 0;
}

// ---------------------------------------------------------------- Buluşma noktası

export type BulusmaNoktasi = { id: number; universite_id: number; ad: string; aciklama: string | null };

export function bulusmaNoktalari(universiteId: number, istemci?: Istemci): Promise<BulusmaNoktasi[]> {
  return sorgu<BulusmaNoktasi>(
    `SELECT id, universite_id, ad, aciklama FROM bulusma_noktasi WHERE universite_id = $1 ORDER BY ad`,
    [universiteId],
    istemci,
  );
}

export type BulusmaNoktasiOzeti = BulusmaNoktasi & { universite_adi: string; islem_sayisi: number };

export function tumBulusmaNoktalari(): Promise<BulusmaNoktasiOzeti[]> {
  return sorgu<BulusmaNoktasiOzeti>(
    `SELECT bn.id, bn.universite_id, bn.ad, bn.aciklama, u.ad AS universite_adi,
            (SELECT count(*)::int FROM islem i WHERE i.bulusma_noktasi_id = bn.id) AS islem_sayisi
       FROM bulusma_noktasi bn
       JOIN universite u ON u.id = bn.universite_id
      ORDER BY u.ad, bn.ad`,
  );
}

export type BulusmaNoktasiGirdisi = { universiteId: number; ad: string; aciklama: string | null };

export async function bulusmaNoktasiEkle(v: BulusmaNoktasiGirdisi): Promise<number> {
  const s = await tekSatir<{ id: number }>(
    `INSERT INTO bulusma_noktasi (universite_id, ad, aciklama) VALUES ($1, $2, $3) RETURNING id`,
    [v.universiteId, v.ad, v.aciklama],
  );
  return s!.id;
}

export async function bulusmaNoktasiGuncelle(id: number, ad: string, aciklama: string | null): Promise<boolean> {
  return (
    (await sorgu(`UPDATE bulusma_noktasi SET ad = $2, aciklama = $3 WHERE id = $1 RETURNING id`, [id, ad, aciklama]))
      .length > 0
  );
}

export async function bulusmaNoktasiSil(id: number): Promise<boolean> {
  return (await sorgu(`DELETE FROM bulusma_noktasi WHERE id = $1 RETURNING id`, [id])).length > 0;
}

// ---------------------------------------------------------------- Özet

export type GenelSayilar = { universite: number; aktif_ilan: number; kullanici: number };

/** Ana sayfa ve sağlık kontrolü için küçük özet */
export async function genelSayilar(): Promise<GenelSayilar> {
  const satir = await tekSatir<GenelSayilar>(
    `SELECT (SELECT count(*)::int FROM universite)                AS universite,
            (SELECT count(*)::int FROM ilan WHERE durum = 'aktif') AS aktif_ilan,
            (SELECT count(*)::int FROM kullanici WHERE aktif_mi)   AS kullanici`,
  );
  return satir ?? { universite: 0, aktif_ilan: 0, kullanici: 0 };
}
