import path from "node:path";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// Birim + entegrasyon + API testleri (PROJE_PLANI.md §10).
// Entegrasyon testleri DATABASE_URL_TEST'teki ayrı veritabanını kullanır; tests/kurulum.ts her koşuda onu sıfırlar.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // .env.local dahil
  return {
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "src"),
        // "server-only" Next dışında içe aktarılınca hata fırlatır; testte boş modülle değiştiriyoruz
        "server-only": path.resolve(import.meta.dirname, "tests/bos-modul.ts"),
      },
    },
    test: {
      environment: "node",
      include: ["tests/**/*.test.ts"],
      // Görseller testte bellekte tutulur (Vercel Blob'a ya da diske yazılmaz)
      env: {
        ...env,
        DATABASE_URL: env.DATABASE_URL_TEST ?? process.env.DATABASE_URL_TEST ?? "",
        DEPOLAMA: "bellek",
        EPOSTA: "bellek",
      },
      globalSetup: ["tests/kurulum.ts"],
      fileParallelism: false, // tek test veritabanı: dosyalar sırayla çalışır
      testTimeout: 15_000,
    },
  };
});
