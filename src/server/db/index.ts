import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

// Veritabanı bağlantısı — Aşama 3: parametreli ham SQL.
// Kullanıcıdan gelen hiçbir değer SQL metnine eklenmez; hepsi $1, $2 … parametresi olarak gider (SQL Injection koruması).
// Aşama 5'te depolar Drizzle'a taşındığında bu dosya Drizzle istemcisini de dışa açacak; servisler değişmeyecek.

export type Istemci = Pick<PoolClient, "query">;

const kuresel = globalThis as unknown as { kampusHavuz?: Pool };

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

/** Çok satır döndüren sorgu */
export async function sorgu<T extends QueryResultRow>(
  metin: string,
  parametreler: unknown[] = [],
  istemci: Istemci = havuz(),
): Promise<T[]> {
  const sonuc = await istemci.query<T>(metin, parametreler);
  return sonuc.rows;
}

/** Tek satır ya da null döndüren sorgu */
export async function tekSatir<T extends QueryResultRow>(
  metin: string,
  parametreler: unknown[] = [],
  istemci: Istemci = havuz(),
): Promise<T | null> {
  const satirlar = await sorgu<T>(metin, parametreler, istemci);
  return satirlar[0] ?? null;
}

/**
 * Transaction: fn içindeki tüm sorgular tek işlemde çalışır.
 * fn hata fırlatırsa ROLLBACK, yoksa COMMIT. fn'e verilen istemci sorgu/tekSatir'a üçüncü parametre olarak geçilir.
 */
export async function transaction<T>(fn: (istemci: PoolClient) => Promise<T>): Promise<T> {
  const istemci = await havuz().connect();
  try {
    await istemci.query("BEGIN");
    const sonuc = await fn(istemci);
    await istemci.query("COMMIT");
    return sonuc;
  } catch (hata) {
    await istemci.query("ROLLBACK");
    throw hata;
  } finally {
    istemci.release();
  }
}

/** Testlerde ve kapanışta havuzu kapatmak için */
export async function havuzuKapat(): Promise<void> {
  await kuresel.kampusHavuz?.end();
  kuresel.kampusHavuz = undefined;
}
