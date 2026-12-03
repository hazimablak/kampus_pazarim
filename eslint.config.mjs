import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  // Katman kuralları (PROJE_PLANI.md §5.1): sayfalar veriye yalnızca servisler üzerinden erişir,
  // SQL yalnızca depolarda ve Drizzle ile yazılır; ham sürücü (pg) yalnızca bağlantı modülünde.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/db/index.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "pg", message: "Veritabanına @/server/db (Drizzle) üzerinden eriş." }] },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.name='sql'][callee.property.name='raw']",
          message: "sql.raw SQL metnine değer gömer; parametreli sql`...` şablonu kullan.",
        },
        {
          selector: "CallExpression[callee.property.name='query']",
          message: "Ham sürücü sorgusu yasak; Drizzle sorgu oluşturucuyu kullan.",
        },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    ignores: ["src/app/api/saglik/route.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "pg", message: "Veritabanına @/server/db (Drizzle) üzerinden eriş." },
            { name: "drizzle-orm", message: "Sayfalar veritabanına doğrudan erişmez; servis kullan." },
          ],
          patterns: [
            {
              group: ["@/server/db", "@/server/db/*", "@/server/depolar/*"],
              allowTypeImports: true,
              message: "Sayfalar depoya doğrudan erişmez; @/server/servisler kullan (yetki orada).",
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];

export default eslintConfig;
