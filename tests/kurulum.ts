import { execFileSync } from "node:child_process";
import path from "node:path";
import { loadEnv } from "vite";

// Test koşusunun başında test veritabanını sıfırdan kurar: şema + referans + demo verisi.
// scripts/db.mjs reset yalnızca localhost'ta çalışır; yanlışlıkla canlı veritabanına dokunamaz.
export default function setup() {
  const env = { ...process.env, ...loadEnv("test", process.cwd(), "") };
  if (!env.DATABASE_URL_TEST) {
    throw new Error("DATABASE_URL_TEST tanımlı değil. .env.example'a bak.");
  }
  execFileSync(process.execPath, [path.resolve("scripts/db.mjs"), "reset", "--test"], {
    env,
    stdio: "pipe",
  });
}
