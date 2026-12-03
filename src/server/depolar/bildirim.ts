import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";

// Bildirim metni tabloda tutulmaz (3NF): tür + ilgili kayıttan okunurken üretilir.

export type BildirimTuru = (typeof t.BILDIRIM_TURLERI)[number];

export type YeniBildirim = {
  kullaniciId: number;
  tur: BildirimTuru;
  ilanId?: number | null;
  teklifId?: number | null;
  islemId?: number | null;
};

const b = t.bildirim;

/** Birden çok bildirimi tek sorguda yazar (çağıran transaction'ın içinde) */
export async function bildirimleriEkle(liste: YeniBildirim[], istemci: Istemci): Promise<void> {
  if (!liste.length) return;
  await istemci.insert(b).values(
    liste.map((x) => ({
      kullaniciId: x.kullaniciId,
      tur: x.tur,
      ilanId: x.ilanId ?? null,
      teklifId: x.teklifId ?? null,
      islemId: x.islemId ?? null,
    })),
  );
}

export type BildirimSatiri = {
  id: number;
  tur: BildirimTuru;
  okundu: boolean;
  olusturma_tarihi: Date;
  ilan_id: number | null;
  ilan_baslik: string | null;
  teklif_tutar: string | null;
  islem_id: number | null;
  karsi_taraf: string | null; // teklifi veren ya da işlemin diğer tarafı
};

export function bildirimler(kullaniciId: number, limit: number): Promise<BildirimSatiri[]> {
  const teklif = t.teklif;
  const v = t.vIslemDetay;
  const alici = alias(t.kullanici, "alici");
  const karsi = alias(t.kullanici, "karsi");
  const i2 = alias(t.islem, "i2"); // bildirimde işlem yoksa teklifin işlemi
  const il = alias(t.ilan, "il");
  const islemId = sql<number | null>`COALESCE(${b.islemId}, ${i2.id})`;
  const ilanId = sql<number | null>`COALESCE(${b.ilanId}, ${teklif.ilanId}, ${v.ilanId})`;

  return vt()
    .select({
      id: b.id,
      tur: b.tur,
      okundu: sql<boolean>`${b.okunduTarihi} IS NOT NULL`,
      olusturma_tarihi: b.olusturmaTarihi,
      ilan_id: ilanId,
      ilan_baslik: il.baslik,
      teklif_tutar: sql<string | null>`COALESCE(${teklif.tutar}, ${v.satisFiyati})`,
      islem_id: islemId,
      karsi_taraf: sql<string | null>`CASE WHEN ${b.tur} = 'yeni_teklif' THEN ${alici.adSoyad}
                                           WHEN ${v.islemId} IS NOT NULL THEN ${karsi.adSoyad} END`,
    })
    .from(b)
    .leftJoin(teklif, eq(teklif.id, b.teklifId))
    .leftJoin(alici, eq(alici.id, teklif.aliciId))
    .leftJoin(i2, and(eq(i2.teklifId, b.teklifId), isNull(b.islemId)))
    .leftJoin(v, eq(v.islemId, islemId))
    .leftJoin(
      karsi,
      sql`${karsi.id} = CASE WHEN ${v.aliciId} = ${b.kullaniciId} THEN ${v.saticiId} ELSE ${v.aliciId} END`,
    )
    .leftJoin(il, eq(il.id, ilanId))
    .where(eq(b.kullaniciId, kullaniciId))
    .orderBy(desc(b.olusturmaTarihi), desc(b.id))
    .limit(limit);
}

export function okunmamisSayisi(kullaniciId: number): Promise<number> {
  return vt().$count(b, and(eq(b.kullaniciId, kullaniciId), isNull(b.okunduTarihi)));
}

/** idler null ise tümü; yalnızca kullanıcının kendi bildirimleri işaretlenir */
export async function okunduIsaretle(kullaniciId: number, idler: number[] | null): Promise<number> {
  if (idler && idler.length === 0) return 0;
  const s = await vt()
    .update(b)
    .set({ okunduTarihi: sql`now()` })
    .where(and(eq(b.kullaniciId, kullaniciId), isNull(b.okunduTarihi), idler ? inArray(b.id, idler) : undefined))
    .returning({ id: b.id });
  return s.length;
}
