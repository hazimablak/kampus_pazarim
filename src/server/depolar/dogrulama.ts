import "server-only";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";

// Tek kullanımlık doğrulama kodları. Kodun kendisi değil özeti tutulur.

export type KodAmaci = (typeof t.KOD_AMACLARI)[number];

export type KodSatiri = {
  id: number;
  eposta: string;
  kod_hash: string;
  deneme: number;
  gecerli: boolean; // süresi dolmamış ve kullanılmamış
};

const d = t.dogrulamaKodu;

export async function kodEkle(
  v: { kullaniciId: number; amac: KodAmaci; eposta: string; kodHash: string; dakika: number },
  istemci: Istemci = vt(),
): Promise<void> {
  // Aynı amaçla açık kalmış eski kodlar geçersizleşir: yalnızca en son gönderilen kod çalışır
  await istemci
    .update(d)
    .set({ kullanilmaTarihi: sql`now()` })
    .where(and(eq(d.kullaniciId, v.kullaniciId), eq(d.amac, v.amac), isNull(d.kullanilmaTarihi)));
  await istemci.insert(d).values({
    kullaniciId: v.kullaniciId,
    amac: v.amac,
    eposta: v.eposta,
    kodHash: v.kodHash,
    sonKullanma: sql`now() + make_interval(mins => ${v.dakika})`,
  });
}

/** Kullanıcının bu amaçtaki en son kodu (kilitli: aynı kod iki kez aynı anda kullanılamaz) */
export async function sonKod(kullaniciId: number, amac: KodAmaci, istemci: Istemci): Promise<KodSatiri | null> {
  const [k] = await istemci
    .select({
      id: d.id,
      eposta: d.eposta,
      kod_hash: d.kodHash,
      deneme: d.deneme,
      gecerli: sql<boolean>`(${d.kullanilmaTarihi} IS NULL AND ${d.sonKullanma} > now())`,
    })
    .from(d)
    .where(and(eq(d.kullaniciId, kullaniciId), eq(d.amac, amac)))
    .orderBy(desc(d.olusturmaTarihi), desc(d.id))
    .limit(1)
    .for("update");
  return k ?? null;
}

/** Bekleyen (geçerli) kodun gittiği adres: arayüz "kodu şu adrese gönderdik" diyebilsin */
export async function bekleyenKodAdresi(kullaniciId: number, amac: KodAmaci): Promise<string | null> {
  const [s] = await vt()
    .select({ eposta: d.eposta })
    .from(d)
    .where(
      and(eq(d.kullaniciId, kullaniciId), eq(d.amac, amac), isNull(d.kullanilmaTarihi), gt(d.sonKullanma, sql`now()`)),
    )
    .orderBy(desc(d.olusturmaTarihi))
    .limit(1);
  return s?.eposta ?? null;
}

export async function denemeArtir(id: number, istemci: Istemci): Promise<number> {
  const [s] = await istemci
    .update(d)
    .set({ deneme: sql`${d.deneme} + 1` })
    .where(eq(d.id, id))
    .returning({ deneme: d.deneme });
  return s?.deneme ?? 0;
}

export async function kodKullanildi(id: number, istemci: Istemci): Promise<void> {
  await istemci
    .update(d)
    .set({ kullanilmaTarihi: sql`now()` })
    .where(eq(d.id, id));
}
