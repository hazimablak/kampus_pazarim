// Yerel PostgreSQL kümesini başlatır/durdurur (Windows servisi olmadan kurulan küme için).
//   npm run pg:baslat   |   npm run pg:durdur   |   npm run pg:durum
import { spawnSync } from "node:child_process";
import path from "node:path";

const { PG_BIN, PG_DATA } = process.env;
if (!PG_BIN || !PG_DATA) {
  console.error("PG_BIN ve PG_DATA .env.local içinde tanımlı olmalı.");
  process.exit(1);
}

const islem = { baslat: "start", durdur: "stop", durum: "status" }[process.argv[2]];
if (!islem) {
  console.error("Kullanım: node scripts/pg.mjs <baslat|durdur|durum>");
  process.exit(1);
}

const argumanlar = ["-D", PG_DATA];
if (islem === "start") argumanlar.push("-l", path.join(path.dirname(PG_DATA), "postgres.log"), "-w");
argumanlar.push(islem);

const sonuc = spawnSync(path.join(PG_BIN, "pg_ctl"), argumanlar, { stdio: "inherit" });
process.exit(sonuc.status ?? 1);
