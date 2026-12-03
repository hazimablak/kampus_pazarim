# Bedesten (ders projesi: Kampüs Pazarım) — Claude Code yönergesi

Çalışmaya başlamadan önce **`PROJE_PLANI.md`'yi oku.** Kapsam, mimari, veritabanı, API sözleşmesi, güvenlik, testler ve faz faz görevler oradadır; tek doğruluk kaynağı odur. Belgede olmayan bir karar gerekirse dur ve sor.

## Kısa özet

- Next.js 15.5 (App Router) + React 19.1 + TypeScript (strict) + Tailwind 4 + PostgreSQL 18. Sürümler `package.json`'da sabit.
- Katmanlar: sayfalar → ince adaptörler (`src/app/actions`, `src/app/api`) → `src/server/servisler` (iş kuralı + yetki) → `src/server/depolar` (veri) → PostgreSQL (kısıtlar, trigger'lar, durum makinesi fonksiyonları).
- **Aşama 5 (şimdi):** depolar Drizzle ORM kullanır (`src/server/db` → `vt()`, `transaction`, karmaşık raporlar için ``satirlar(sql`…`)``). Şema `src/server/db/sema.ts`; migration'larla eşliğini `tests/entegrasyon/sema.test.ts` denetler, migration eklerken şemayı da güncelle. `sql.raw`, string birleştirme ve `pg`'yi doğrudan kullanmak yasak (ESLint).
- Ham SQL hâli `asama-3-ham-sql` etiketinde durur (Aşama 3 kanıtı); geçiş `ORM geçişi 1/4 … 4/4` commit'leridir. Ayrıntı: `docs/orm-gecisi.md`.
- Hatalar: servisler `UygulamaHatasi` fırlatır; PostgreSQL hataları `pgHatasiCevir` ile çevrilir (`src/server/hatalar.ts`).
- Alan isimleri Türkçe ve ASCII (`ilan`, `teklif`, `bulusmaNoktasi`); arayüz metinleri tam Türkçe.

## Veritabanı

- Migration'lar `db/migrations/NNNN_ad.sql`, `scripts/db.mjs` ile uygulanır. **Uygulanmış bir migration dosyası değiştirilmez**; değişiklik yeni dosyayla yapılır.
- Her yeni kural için `db/testler/` altına kural testi eklenir.

## Her görevin sonunda

```
npm run format:check && npm run lint && npm run typecheck && npm run db:test && npm test && npm run build
```

## Git

- Her faz ayrı dalda (`faz-N-kisa-ad`), PR ile `main`'e. CI kırmızıyken birleştirme yok.
- Commit'ler **Hazım Ablak <ablakhazim1071@gmail.com>** adına ve **`Co-Authored-By` satırı olmadan** atılır: Vercel Hobby, hesap sahibi olmayan yazarın ya da ortak yazar satırı olan commit'in yayınını engelliyor.
- `.env.local` ve token'lar asla commit'lenmez.
