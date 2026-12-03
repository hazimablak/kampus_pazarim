import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import { vt } from "@/server/db";
import * as t from "@/server/db/sema";

// Sabit pencereli sayaç (PROJE_PLANI.md §6.2). Tek atomik sorgu: eşzamanlı isteklerde sayaç kaybolmaz, Redis gerekmez.

export type SayacDurumu = { sayac: number; kalan_saniye: number };

const h = t.hizSiniri;
const pencereBasi = (saniye: number) => sql`now() - make_interval(secs => ${saniye})`;
const kalanSaniye = (saniye: number) =>
  sql<number>`GREATEST(0, ceil(extract(epoch FROM ${h.pencereBaslangic} + make_interval(secs => ${saniye}) - now())))::int`.mapWith(
    Number,
  );

/** Sayacı bir artırır; pencere dolmuşsa yeni pencereyi 1'den başlatır */
export async function sayacArtir(anahtar: string, pencereSaniye: number): Promise<SayacDurumu> {
  const dolmus = sql`${h.pencereBaslangic} <= ${pencereBasi(pencereSaniye)}`;
  const [satir] = await vt()
    .insert(h)
    .values({ anahtar, pencereBaslangic: sql`now()`, sayac: 1 })
    .onConflictDoUpdate({
      target: h.anahtar,
      set: {
        sayac: sql`CASE WHEN ${dolmus} THEN 1 ELSE ${h.sayac} + 1 END`,
        pencereBaslangic: sql`CASE WHEN ${dolmus} THEN now() ELSE ${h.pencereBaslangic} END`,
      },
    })
    .returning({ sayac: h.sayac, kalan_saniye: kalanSaniye(pencereSaniye) });
  return satir!;
}

/** Sayacı artırmadan okur (pencere dolmuşsa 0) */
export async function sayacOku(anahtar: string, pencereSaniye: number): Promise<SayacDurumu> {
  const [satir] = await vt()
    .select({ sayac: h.sayac, kalan_saniye: kalanSaniye(pencereSaniye) })
    .from(h)
    .where(and(eq(h.anahtar, anahtar), gt(h.pencereBaslangic, pencereBasi(pencereSaniye))));
  return satir ?? { sayac: 0, kalan_saniye: 0 };
}

export async function sayacSifirla(anahtar: string): Promise<void> {
  await vt().delete(h).where(eq(h.anahtar, anahtar));
}
