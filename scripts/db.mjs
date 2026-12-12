// Veritabanı yönetim aracı.
//
//   node scripts/db.mjs migrate            → db/migrations/*.sql içindeki uygulanmamış dosyaları sırayla uygular
//   node scripts/db.mjs seed referans      → üniversite, kategori, buluşma noktası (canlıda da çalışır)
//   node scripts/db.mjs seed demo          → demo kullanıcılar, ilanlar, teklifler (yalnızca yerel/demo)
//   node scripts/db.mjs seed ornek         → etiketli örnek hesaplar ve ilanlar (canlıda da; teklif alamaz, kaldırılabilir)
//   node scripts/db.mjs reset              → şemayı siler, migrate + referans + demo (YALNIZCA yerel)
//   node scripts/db.mjs test               → test veritabanını sıfırlar ve db/testler/*.sql kural testlerini koşar
//   node scripts/db.mjs yonetici <eposta>  → kayıtlı bir kullanıcıyı yönetici yapar (canlıda ilk admin için)
//
//   --test bayrağı: DATABASE_URL_TEST üzerinde çalışır.
//
// Neden kendi aracımız: migration'lar düz SQL dosyalarıdır (trigger, fonksiyon, kısmi index dahil).
// Drizzle'a geçildiğinde drizzle-kit'in ürettiği SQL dosyaları da aynı klasöre düşer ve bu araçla uygulanır.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const testMi = argv.includes("--test");
const [komut, arguman] = argv.filter((a) => !a.startsWith("--"));

function baglantiAdresi(test) {
  const adres = test ? process.env.DATABASE_URL_TEST : (process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL);
  if (!adres) {
    console.error(`Ortam değişkeni eksik: ${test ? "DATABASE_URL_TEST" : "DATABASE_URL_DIRECT"} (.env.local)`);
    process.exit(1);
  }
  return adres;
}

async function baglan(test) {
  const istemci = new pg.Client({
    connectionString: baglantiAdresi(test),
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  });
  await istemci.connect();
  // NOTICE mesajlarını (ör. "tablo yok, atlanıyor") gizle
  await istemci.query("SET client_min_messages = warning");
  return istemci;
}

async function sqlDosyalari(klasor) {
  const tam = path.join(kok, klasor);
  const adlar = (await readdir(tam)).filter((a) => a.endsWith(".sql")).sort();
  return adlar.map((ad) => ({ ad, yol: path.join(tam, ad) }));
}

async function migrate(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS sema_migration (
    ad          VARCHAR(200) PRIMARY KEY,
    uygulanma   TIMESTAMPTZ  NOT NULL DEFAULT now()
  )`);
  const { rows } = await db.query("SELECT ad FROM sema_migration");
  const uygulanmis = new Set(rows.map((r) => r.ad));
  let sayi = 0;
  for (const { ad, yol } of await sqlDosyalari("db/migrations")) {
    if (uygulanmis.has(ad)) continue;
    const sql = await readFile(yol, "utf8");
    // Her migration kendi transaction'ında: yarısı uygulanmış şema kalmaz
    await db.query("BEGIN");
    try {
      await db.query(sql);
      await db.query("INSERT INTO sema_migration (ad) VALUES ($1)", [ad]);
      await db.query("COMMIT");
      console.log(`  ✓ ${ad}`);
      sayi++;
    } catch (e) {
      await db.query("ROLLBACK");
      throw new Error(`${ad} uygulanamadı: ${e.message}`);
    }
  }
  console.log(sayi ? `${sayi} migration uygulandı.` : "Şema güncel, uygulanacak migration yok.");
}

async function seed(db, tur) {
  if (!["referans", "demo", "ornek"].includes(tur))
    throw new Error('Seed türü "referans", "demo" veya "ornek" olmalı.');
  // "ornek": önce hesaplar ve ilanlar, sonra aralarındaki teklif/satış hareketleri (ikisi de tekrar çalıştırılabilir)
  const dosyalar = tur === "ornek" ? ["ornek", "ornek_hareket"] : [tur];
  for (const ad of dosyalar) {
    const sql = await readFile(path.join(kok, "db/seed", `${ad}.sql`), "utf8");
    await db.query("BEGIN");
    try {
      await db.query(sql);
      await db.query("COMMIT");
    } catch (e) {
      await db.query("ROLLBACK");
      throw new Error(`seed/${ad}.sql: ${e.message}`);
    }
    console.log(`  ✓ seed/${ad}.sql`);
  }
}

async function sifirla(db) {
  // Canlı (Neon) veritabanını yanlışlıkla silmeye karşı
  if (!["localhost", "127.0.0.1", "::1"].includes(db.host)) {
    throw new Error("reset yalnızca yerel veritabanında çalışır.");
  }
  await db.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  console.log("  ✓ şema silindi");
}

// Şifre hiçbir yerde yazılmaz/aktarılmaz: kişi önce sitede normal kayıt olur, sonra burada yalnızca rolü yükselir
async function yoneticiYap(db, eposta) {
  if (!eposta || !/^[^@\s]+@[^@\s]+$/.test(eposta)) throw new Error("Kullanım: yonetici <e-posta>");
  const { rows } = await db.query(
    `UPDATE kullanici SET rol = 'admin'
      WHERE lower(eposta) = lower($1) AND silinme_tarihi IS NULL AND aktif_mi
      RETURNING id, ad_soyad`,
    [eposta.trim()],
  );
  if (!rows.length) throw new Error("Bu e-postayla aktif bir hesap yok. Önce sitede kayıt ol.");
  console.log(`  ✓ ${rows[0].ad_soyad} (#${rows[0].id}) artık yönetici. Sitede sayfayı yenilemesi yeterli.`);
}

async function kuralTestleri(db) {
  let basarisiz = 0;
  for (const { ad, yol } of await sqlDosyalari("db/testler")) {
    const sql = await readFile(yol, "utf8");
    // Testler veriyi değiştirir; sonunda geri alınır, böylece birbirini etkilemez
    await db.query("BEGIN");
    try {
      await db.query(sql);
      console.log(`  ✓ ${ad}`);
    } catch (e) {
      basarisiz++;
      console.error(`  ✗ ${ad}\n    ${e.message}`);
    } finally {
      await db.query("ROLLBACK");
    }
  }
  if (basarisiz) throw new Error(`${basarisiz} test dosyası başarısız.`);
  console.log("Tüm veritabanı kural testleri geçti.");
}

const db = await baglan(testMi || komut === "test");
try {
  switch (komut) {
    case "migrate":
      await migrate(db);
      break;
    case "seed":
      await seed(db, arguman);
      break;
    case "reset":
      await sifirla(db);
      await migrate(db);
      await seed(db, "referans");
      await seed(db, "demo");
      break;
    case "yonetici":
      await yoneticiYap(db, arguman);
      break;
    case "test":
      await sifirla(db);
      await migrate(db);
      await seed(db, "referans");
      await seed(db, "demo");
      await kuralTestleri(db);
      break;
    default:
      console.error("Kullanım: node scripts/db.mjs <migrate|seed referans|seed demo|reset|test> [--test]");
      process.exitCode = 1;
  }
} catch (e) {
  console.error(`HATA: ${e.message}`);
  process.exitCode = 1;
} finally {
  await db.end();
}
