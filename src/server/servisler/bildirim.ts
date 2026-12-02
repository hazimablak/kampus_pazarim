import "server-only";
import { aktorGerekli, type Aktor } from "@/server/auth/yetki";
import * as depo from "@/server/depolar/bildirim";

export type { BildirimSatiri, BildirimTuru } from "@/server/depolar/bildirim";

export async function bildirimlerim(aktor: Aktor): Promise<depo.BildirimSatiri[]> {
  return depo.bildirimler(aktorGerekli(aktor).id, 50);
}

export async function okunmamisSayisi(aktor: Aktor): Promise<number> {
  return aktor ? depo.okunmamisSayisi(aktor.id) : 0;
}

/** idler verilmezse tümü okundu sayılır. Başkasının bildirimi işaretlenemez (depoda kullanici_id koşulu). */
export async function okunduSay(aktor: Aktor, idler: number[] | null): Promise<number> {
  const a = aktorGerekli(aktor);
  const temiz = idler?.filter((i) => Number.isSafeInteger(i) && i > 0) ?? null;
  return depo.okunduIsaretle(a.id, temiz);
}
