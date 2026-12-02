import "server-only";
import { sorgu, tekSatir } from "@/server/db";

// Katalog deposu: referans veriler. Depolar sadece veri erişimi yapar (PROJE_PLANI.md §5.1).

export type Universite = { id: number; ad: string; sehir: string; eposta_alan_adi: string };

export function universiteler(): Promise<Universite[]> {
  return sorgu<Universite>(`SELECT id, ad, sehir, eposta_alan_adi FROM universite ORDER BY ad`);
}

export function universite(id: number): Promise<Universite | null> {
  return tekSatir<Universite>(`SELECT id, ad, sehir, eposta_alan_adi FROM universite WHERE id = $1`, [id]);
}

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
