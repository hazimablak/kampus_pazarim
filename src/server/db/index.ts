import "server-only";
import { Pool, type QueryResultRow } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { sql, type SQL } from "drizzle-orm";
import * as sema from "./sema";

// Veritabanı bağlantısı — Aşama 5: Drizzle ORM (node-postgres sürücüsü üzerinde).
// Depolar sorguları Drizzle sorgu oluşturucuyla ya da parametreli `sql` şablonuyla yazar; ikisinde de kullanıcı
// değeri SQL metnine eklenmez, bağlı parametre ($1, $2 …) olarak gider (SQL Injection koruması).

export type VeriTabani = NodePgDatabase<typeof sema>;
type Islem = Parameters<Parameters<VeriTabani["transaction"]>[0]>[0];
/** Depo fonksiyonlarının alabileceği bağlantı: havuz ya da açık bir transaction */
export type Istemci = VeriTabani | Islem;

const kuresel = globalThis as unknown as { kampusHavuz?: Pool; kampusVt?: VeriTabani };

/** Havuz ilk kullanımda kurulur: testler DATABASE_URL'i içe aktarmadan önce ayarlayabilsin. */
function havuz(): Pool {
  if (!kuresel.kampusHavuz) {
    const adres = process.env.DATABASE_URL;
    if (!adres) throw new Error("DATABASE_URL tanımlı değil (.env.local veya Vercel ortam değişkeni).");
    kuresel.kampusHavuz = new Pool({
      connectionString: adres,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
      max: 10,
    });
  }
  return kuresel.kampusHavuz;
}

/** Drizzle istemcisi (tek örnek) */
export function vt(): VeriTabani {
  kuresel.kampusVt ??= drizzle(havuz(), { schema: sema });
  return kuresel.kampusVt;
}

/**
 * Transaction: fn içindeki tüm sorgular tek işlemde çalışır. fn hata fırlatırsa ROLLBACK, yoksa COMMIT.
 * fn'e verilen istemci depo fonksiyonlarına son parametre olarak geçilir.
 */
export function transaction<T>(fn: (istemci: Islem) => Promise<T>): Promise<T> {
  return vt().transaction(fn);
}

/** `sql` şablonuyla yazılmış sorgunun satırları (karmaşık raporlama sorguları için) */
export async function satirlar<T extends QueryResultRow>(sorgu: SQL, istemci: Istemci = vt()): Promise<T[]> {
  const sonuc = await istemci.execute<T>(sorgu);
  return sonuc.rows as T[];
}

export async function ilkSatir<T extends QueryResultRow>(sorgu: SQL, istemci: Istemci = vt()): Promise<T | null> {
  return (await satirlar<T>(sorgu, istemci))[0] ?? null;
}

// ---------------------------------------------------------------------------------------------------------------
// GEÇİŞ KÖPRÜSÜ (Faz 4 sırasında; son depo da taşınınca silinir).
// Aşama 3'ün "$1, $2" yazımlı ham SQL'ini Drizzle istemcisi üzerinden çalıştırır: depolar birer birer taşınırken
// taşınmış ve taşınmamış depolar aynı transaction'ı paylaşabilsin. Değerler yine bağlı parametre olarak gider.
function hamSqlDen(metin: string, parametreler: unknown[]): SQL {
  const parcalar = metin.split(/\$(\d+)/);
  const sonuc = sql.empty();
  parcalar.forEach((p, i) => {
    // sql.param: dizi değerler de tek parametre kalsın ("= ANY($2::int[])"); Drizzle aksi halde diziyi listeye açar
    sonuc.append(i % 2 === 0 ? sql.raw(p) : sql`${sql.param(parametreler[Number(p) - 1])}`);
  });
  return sonuc;
}

export async function sorgu<T extends QueryResultRow>(
  metin: string,
  parametreler: unknown[] = [],
  istemci: Istemci = vt(),
): Promise<T[]> {
  return satirlar<T>(hamSqlDen(metin, parametreler), istemci);
}

export async function tekSatir<T extends QueryResultRow>(
  metin: string,
  parametreler: unknown[] = [],
  istemci: Istemci = vt(),
): Promise<T | null> {
  return (await sorgu<T>(metin, parametreler, istemci))[0] ?? null;
}
// ---------------------------------------------------------------------------------------------------------------

/** Testlerde ve kapanışta havuzu kapatmak için */
export async function havuzuKapat(): Promise<void> {
  await kuresel.kampusHavuz?.end();
  kuresel.kampusHavuz = undefined;
  kuresel.kampusVt = undefined;
}
