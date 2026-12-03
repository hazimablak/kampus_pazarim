// db/sunum/explain_demo.sql'i yerel veritabanında çalıştırır ve planları yazdırır (psql gerekmez).
// Betik kendi içinde BEGIN … ROLLBACK yapar: eklenen yük testi verisi kalıcı olmaz.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const adres = process.env.DATABASE_URL;
if (!adres || /neon\.tech/.test(adres)) {
  console.error("Yalnızca yerel veritabanında çalıştır (DATABASE_URL yerel olmalı).");
  process.exit(1);
}
const db = new pg.Client({ connectionString: adres });
await db.connect();

let komut = "";
for (const satir of (await readFile(path.join(kok, "db/sunum/explain_demo.sql"), "utf8")).split("\n")) {
  if (satir.startsWith("-- === ")) {
    console.log("\n" + satir.slice(3));
    continue;
  }
  if (satir.startsWith("--")) continue;
  komut += satir + "\n";
  if (!satir.trimEnd().endsWith(";")) continue;
  const sonuc = await db.query(komut);
  if (/^\s*(EXPLAIN|SELECT)/i.test(komut)) for (const r of sonuc.rows) console.log(Object.values(r).join(" | "));
  komut = "";
}
await db.end();
