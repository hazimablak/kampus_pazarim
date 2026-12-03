import { afterAll, describe, expect, it } from "vitest";
import { getTableConfig, getViewConfig, PgTable } from "drizzle-orm/pg-core";
import { is, sql } from "drizzle-orm";
import { havuzuKapat, satirlar } from "@/server/db";
import * as sema from "@/server/db/sema";

// Drizzle şeması ile migration'ların kurduğu veritabanı aynı mı? Biri değişip diğeri unutulursa bu test düşer.
// (Migration'lar tek doğruluk kaynağı; sema.ts onların TypeScript karşılığı.)

afterAll(havuzuKapat);

type Kolon = { tablo: string; kolon: string; bos_olabilir: boolean; tur: string };
type Kisit = { tablo: string; ad: string };

const tablolar: PgTable[] = (Object.values(sema) as unknown[]).filter(
  (d): d is PgTable => typeof d === "object" && d !== null && is(d, PgTable),
);

// information_schema türü → Drizzle'ın kolon türü
const TUR: Record<string, string> = {
  integer: "PgInteger",
  bigint: "PgBigSerial53",
  smallint: "PgSmallInt",
  "character varying": "PgVarchar",
  character: "PgChar",
  boolean: "PgBoolean",
  numeric: "PgNumeric",
  "timestamp with time zone": "PgTimestamp",
  uuid: "PgUUID",
};

describe("Drizzle şeması = veritabanı", () => {
  it("tablo listesi aynı (migration kayıt tablosu hariç)", async () => {
    const db = await satirlar<{ ad: string }>(
      sql`SELECT table_name AS ad FROM information_schema.tables
           WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> 'sema_migration'
           ORDER BY 1`,
    );
    expect(tablolar.map((t) => getTableConfig(t).name).sort()).toEqual(db.map((r) => r.ad));
  });

  it("her kolonun adı, boş olabilirliği ve türü aynı", async () => {
    const db = await satirlar<Kolon>(
      sql`SELECT table_name AS tablo, column_name AS kolon, is_nullable = 'YES' AS bos_olabilir, data_type AS tur
            FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name <> 'sema_migration'`,
    );
    const beklenen = db
      .filter((k) => tablolar.some((t) => getTableConfig(t).name === k.tablo))
      .map((k) => `${k.tablo}.${k.kolon} ${k.bos_olabilir ? "null" : "not null"} ${TUR[k.tur] ?? k.tur}`)
      .sort();
    const sema_ = tablolar
      .flatMap((t) => {
        const c = getTableConfig(t);
        return c.columns.map((k) => {
          // serial/bigserial kolonlar Drizzle'da kendi adıyla görünür; veritabanında integer/bigint'tir
          const tur = k.columnType.replace(/^PgSerial$/, "PgInteger").replace(/^PgBigSerial53$/, "PgBigSerial53");
          return `${c.name}.${k.name} ${k.notNull ? "not null" : "null"} ${tur}`;
        });
      })
      .sort();
    expect(sema_).toEqual(beklenen);
  });

  it("adlandırılmış CHECK ve UNIQUE kısıtları aynı (hata mesajları bu adlara bağlı)", async () => {
    const db = await satirlar<Kisit>(
      sql`SELECT cl.relname AS tablo, co.conname AS ad
            FROM pg_constraint co JOIN pg_class cl ON cl.oid = co.conrelid
            JOIN pg_namespace n ON n.oid = cl.relnamespace
           WHERE n.nspname = 'public' AND co.contype IN ('c', 'u') AND cl.relname <> 'sema_migration'
             AND co.conname NOT LIKE '%_not_null'`,
    );
    const sema_ = tablolar.flatMap((t) => {
      const c = getTableConfig(t);
      return [...c.checks.map((k) => k.name), ...c.uniqueConstraints.map((k) => k.getName())].map(
        (ad) => `${c.name}.${ad}`,
      );
    });
    expect(sema_.sort()).toEqual(db.map((k) => `${k.tablo}.${k.ad}`).sort());
  });

  it("yabancı anahtarlar aynı: kolon → hedef tablo ve silme kuralı", async () => {
    const KURAL: Record<string, string> = {
      a: "no action",
      r: "restrict",
      c: "cascade",
      n: "set null",
      d: "set default",
    };
    const db = await satirlar<{ tablo: string; kolon: string; hedef: string; kural: string }>(
      sql`SELECT cl.relname AS tablo, a.attname AS kolon, hcl.relname AS hedef, co.confdeltype AS kural
            FROM pg_constraint co
            JOIN pg_class cl ON cl.oid = co.conrelid
            JOIN pg_class hcl ON hcl.oid = co.confrelid
            JOIN pg_attribute a ON a.attrelid = co.conrelid AND a.attnum = co.conkey[1]
            JOIN pg_namespace n ON n.oid = cl.relnamespace
           WHERE n.nspname = 'public' AND co.contype = 'f'`,
    );
    const sema_ = tablolar.flatMap((t) => {
      const c = getTableConfig(t);
      return c.foreignKeys.map((fk) => {
        const r = fk.reference();
        return `${c.name}.${r.columns[0]!.name} -> ${getTableConfig(r.foreignTable).name} ${fk.onDelete ?? "no action"}`;
      });
    });
    expect(sema_.sort()).toEqual(db.map((k) => `${k.tablo}.${k.kolon} -> ${k.hedef} ${KURAL[k.kural]}`).sort());
  });

  it("adlandırılmış index'ler aynı (kısmi ve ifade index'leri dahil)", async () => {
    const db = await satirlar<{ ad: string }>(
      sql`SELECT indexname AS ad FROM pg_indexes
           WHERE schemaname = 'public' AND indexname LIKE ANY (ARRAY['ix\\_%', 'ux\\_%'])`,
    );
    const sema_ = tablolar.flatMap((t) => getTableConfig(t).indexes.map((i) => i.config.name));
    expect(sema_.sort()).toEqual(db.map((r) => r.ad).sort());
  });

  it("görünümler veritabanında var ve kolonları aynı", async () => {
    for (const g of [sema.vIslemDetay, sema.vDegerlendirmeDetay, sema.vKullaniciPuan]) {
      const c = getViewConfig(g);
      const db = await satirlar<{ kolon: string }>(
        sql`SELECT column_name AS kolon FROM information_schema.columns WHERE table_name = ${c.name}`,
      );
      expect(
        Object.values(c.selectedFields)
          .map((k) => (k as { name: string }).name)
          .sort(),
      ).toEqual(db.map((r) => r.kolon).sort());
    }
  });
});
