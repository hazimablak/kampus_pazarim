import "server-only";
import { and, desc, eq, gt, lte, ne, sql } from "drizzle-orm";
import { vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";
import type { Rol } from "@/server/auth/yetki";

// Oturum deposu: tarayıcıdaki rastgele token'ın yalnızca SHA-256 özeti tutulur (PROJE_PLANI.md §6.1).

/** `now() + n gün` — gün sayısı bağlı parametre olarak gider */
const gunSonra = (gun: number) => sql`now() + make_interval(days => ${gun})`;

export type GecerliOturum = {
  oturum_id: number;
  kullanici_id: number;
  rol: Rol;
  universite_id: number;
  ad_soyad: string;
  eposta: string;
  universite_adi: string;
  eposta_dogrulandi: boolean;
  ogrenci_dogrulandi: boolean;
  uzatilmali: boolean;
};

export async function oturumEkle(
  girdi: { kullaniciId: number; tokenOzeti: string; sureGun: number; kullaniciAraci: string | null },
  istemci: Istemci = vt(),
): Promise<void> {
  await istemci.insert(t.oturum).values({
    kullaniciId: girdi.kullaniciId,
    tokenHash: girdi.tokenOzeti,
    sonKullanma: gunSonra(girdi.sureGun),
    kullaniciAraci: girdi.kullaniciAraci?.slice(0, 200) ?? null,
  });
}

/** Süresi dolmamış ve kullanıcısı askıda olmayan oturum; yoksa null */
export async function gecerliOturum(tokenOzeti: string, uzatmaEsigiGun: number): Promise<GecerliOturum | null> {
  const k = t.kullanici;
  const [o] = await vt()
    .select({
      oturum_id: t.oturum.id,
      kullanici_id: k.id,
      rol: k.rol,
      universite_id: k.universiteId,
      ad_soyad: k.adSoyad,
      eposta: k.eposta,
      universite_adi: t.universite.ad,
      eposta_dogrulandi: sql<boolean>`${k.epostaDogrulamaTarihi} IS NOT NULL`,
      ogrenci_dogrulandi: sql<boolean>`${k.ogrenciDogrulamaTarihi} IS NOT NULL`,
      uzatilmali: sql<boolean>`${t.oturum.sonKullanma} < ${gunSonra(uzatmaEsigiGun)}`,
    })
    .from(t.oturum)
    .innerJoin(k, eq(k.id, t.oturum.kullaniciId))
    .innerJoin(t.universite, eq(t.universite.id, k.universiteId))
    .where(and(eq(t.oturum.tokenHash, tokenOzeti), gt(t.oturum.sonKullanma, sql`now()`), eq(k.aktifMi, true)));
  return o ?? null;
}

export async function oturumUzat(oturumId: number, sureGun: number): Promise<void> {
  await vt()
    .update(t.oturum)
    .set({ sonKullanma: gunSonra(sureGun) })
    .where(eq(t.oturum.id, oturumId));
}

export async function oturumSil(tokenOzeti: string): Promise<void> {
  await vt().delete(t.oturum).where(eq(t.oturum.tokenHash, tokenOzeti));
}

export async function kullanicininOturumlariniSil(kullaniciId: number, istemci: Istemci = vt()): Promise<number> {
  const silinen = await istemci
    .delete(t.oturum)
    .where(eq(t.oturum.kullaniciId, kullaniciId))
    .returning({ id: t.oturum.id });
  return silinen.length;
}

export async function suresiDolanlariSil(kullaniciId: number, istemci: Istemci = vt()): Promise<void> {
  await istemci
    .delete(t.oturum)
    .where(and(eq(t.oturum.kullaniciId, kullaniciId), lte(t.oturum.sonKullanma, sql`now()`)));
}

export type OturumOzeti = {
  id: number;
  olusturma_tarihi: Date;
  son_kullanma: Date;
  kullanici_araci: string | null;
  bu_cihaz: boolean;
};

export function kullanicininOturumlari(kullaniciId: number, buOturumOzeti: string): Promise<OturumOzeti[]> {
  const buCihaz = sql<boolean>`(${t.oturum.tokenHash} = ${buOturumOzeti})`;
  return vt()
    .select({
      id: t.oturum.id,
      olusturma_tarihi: t.oturum.olusturmaTarihi,
      son_kullanma: t.oturum.sonKullanma,
      kullanici_araci: t.oturum.kullaniciAraci,
      bu_cihaz: buCihaz,
    })
    .from(t.oturum)
    .where(and(eq(t.oturum.kullaniciId, kullaniciId), gt(t.oturum.sonKullanma, sql`now()`)))
    .orderBy(desc(buCihaz), desc(t.oturum.olusturmaTarihi));
}

/** Bu cihaz dışındaki oturumları kapatır (şifre değişince) */
export async function digerOturumlariSil(
  kullaniciId: number,
  buOturumOzeti: string,
  istemci: Istemci = vt(),
): Promise<number> {
  const s = await istemci
    .delete(t.oturum)
    .where(and(eq(t.oturum.kullaniciId, kullaniciId), ne(t.oturum.tokenHash, buOturumOzeti)))
    .returning({ id: t.oturum.id });
  return s.length;
}
