// ER diyagramını veritabanının kendisinden üretir: docs/er-diyagrami.mmd (Mermaid, kaz ayağı gösterimi).
// Elle çizilen diyagram şemadan kopabilir; bu betik her zaman gerçek şemayı çizer.
//   npm run docs:er          → .mmd üretir
//   npm run docs:er:png      → .mmd + PNG (Mermaid CLI gerekir: npx -p @mermaid-js/mermaid-cli)
//
// Kardinalite kuralları (yabancı anahtar = "çok" tarafı):
//   FK NOT NULL → ||--o{ (her satırın tam bir hedefi var) · FK NULL olabilir → |o--o{
//   FK üzerinde UNIQUE → 1:1 (||--o| ya da |o--o|)
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const adres = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
if (!adres) {
  console.error("DATABASE_URL tanımlı değil (.env.local)");
  process.exit(1);
}

const db = new pg.Client({
  connectionString: adres,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
});
await db.connect();

const { rows: kolonlar } = await db.query(`
  SELECT c.table_name AS tablo, c.column_name AS kolon, c.data_type AS tur, c.ordinal_position AS sira,
         EXISTS (SELECT 1 FROM information_schema.table_constraints tc
                   JOIN information_schema.key_column_usage k USING (constraint_schema, constraint_name)
                  WHERE tc.constraint_type = 'PRIMARY KEY' AND k.table_name = c.table_name
                    AND k.column_name = c.column_name) AS pk
    FROM information_schema.columns c
    JOIN information_schema.tables t ON t.table_name = c.table_name AND t.table_schema = c.table_schema
   WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE' AND c.table_name <> 'sema_migration'
   ORDER BY c.table_name, c.ordinal_position`);

const { rows: fkler } = await db.query(`
  SELECT cl.relname AS tablo, a.attname AS kolon, h.relname AS hedef, a.attnotnull AS zorunlu,
         EXISTS (SELECT 1 FROM pg_constraint u
                  WHERE u.conrelid = co.conrelid AND u.contype IN ('u', 'p') AND u.conkey = co.conkey) AS tekil
    FROM pg_constraint co
    JOIN pg_class cl ON cl.oid = co.conrelid
    JOIN pg_class h ON h.oid = co.confrelid
    JOIN pg_attribute a ON a.attrelid = co.conrelid AND a.attnum = co.conkey[1]
    JOIN pg_namespace n ON n.oid = cl.relnamespace
   WHERE n.nspname = 'public' AND co.contype = 'f'
   ORDER BY cl.relname, a.attname`);
await db.end();

const KISA = {
  integer: "int",
  bigint: "bigint",
  smallint: "smallint",
  "character varying": "varchar",
  character: "char",
  boolean: "bool",
  numeric: "numeric",
  "timestamp with time zone": "timestamptz",
  uuid: "uuid",
  text: "text",
};
const fkKolon = new Set(fkler.map((f) => `${f.tablo}.${f.kolon}`));

const satirlar = ["%% Bu dosya scripts/er-diyagrami.mjs ile veritabanından üretildi; elle düzenleme.", "erDiagram"];
const tablolar = [...new Set(kolonlar.map((k) => k.tablo))];
for (const tablo of tablolar) {
  satirlar.push(`  ${tablo} {`);
  for (const k of kolonlar.filter((x) => x.tablo === tablo)) {
    const anahtar = [k.pk && "PK", fkKolon.has(`${tablo}.${k.kolon}`) && "FK"].filter(Boolean).join(",");
    satirlar.push(`    ${KISA[k.tur] ?? k.tur.replace(/\s+/g, "_")} ${k.kolon}${anahtar ? " " + anahtar : ""}`);
  }
  satirlar.push("  }");
}
for (const f of fkler) {
  const sol = f.zorunlu ? "||" : "|o";
  const sag = f.tekil ? "o|" : "o{";
  satirlar.push(`  ${f.hedef} ${sol}--${sag} ${f.tablo} : "${f.kolon}"`);
}

const hedef = path.join(kok, "docs", "er-diyagrami.mmd");
await writeFile(hedef, satirlar.join("\n") + "\n");
console.log(`${tablolar.length} tablo, ${fkler.length} ilişki → ${path.relative(kok, hedef)}`);
