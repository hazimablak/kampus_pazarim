# Kampüs Pazarım

Üniversite öğrencileri için ikinci el pazaryeri. Öğrenciler ilan verir ve teklifle pazarlık yapar. Satıcı bir teklifi kabul edince diğer teklifler otomatik reddedilir, ilan rezerve olur ve taraflar kampüsteki bir buluşma noktasında teslimleşir. Teslimden sonra iki taraf birbirini puanlar.

Web Programlama ve Veritabanı Sistemleri dersi, Proje 15 · Siirt Üniversitesi

**Teknoloji:** Next.js 15.5 · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL 18 · Vitest · GitHub Actions · Vercel + Neon

> Ayrıntılı plan, mimari ve kabul ölçütleri: [`PROJE_PLANI.md`](PROJE_PLANI.md)

## Kurulum (Windows)

1. **Gerekenler:** Node.js 22+, PostgreSQL 18.
2. `.env.example`'ı `.env.local` olarak kopyala ve bağlantı adreslerini kendi kurulumuna göre düzenle.
3. Bu klasörde bir terminal aç:

   ```
   npm install
   npm run pg:baslat      # servissiz yerel PostgreSQL kümesini başlatır
   npm run db:reset       # şema + referans + demo verisi
   npm run dev            # http://localhost:3000
   ```

Demo kullanıcılarının şifresi: `Demo1234`.

## Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` / `npm start` | Production derleme ve çalıştırma |
| `npm run lint` / `npm run typecheck` / `npm run format` | Kod kalitesi |
| `npm test` | Birim ve entegrasyon testleri (ayrı test veritabanında) |
| `npm run db:migrate` | Uygulanmamış migration'ları uygular |
| `npm run db:seed:referans` / `db:seed:demo` | Seed verisi |
| `npm run db:reset` | Yerel veritabanını sıfırdan kurar (yalnızca localhost) |
| `npm run db:test` | Veritabanı kural testleri (her CHECK/trigger/kısıt kırılmaya çalışılır) |
| `npm run pg:baslat` / `pg:durdur` / `pg:durum` | Yerel PostgreSQL kümesi |

## Klasör yapısı

```
db/
  migrations/        Şema (tablolar, kısıtlar, trigger'lar, view'lar, durum makinesi fonksiyonları)
  seed/              referans.sql (canlıda da) · demo.sql (sadece yerel/demo)
  testler/           Veritabanı kural testleri
  sunum/             Sunum demo sorguları
scripts/             db.mjs (migration/seed/test aracı) · pg.mjs (yerel PostgreSQL)
src/
  app/               Sayfalar, server action'lar (actions/) ve REST uçları (api/)
  components/        Arayüz parçaları (ui.tsx, AksiyonFormu, IlanKarti, GorselYukleyici …)
  lib/format.ts      Fiyat/tarih biçimleri, durum etiketleri (istemci + sunucu)
  server/
    db/              Drizzle istemcisi (index.ts), şema (sema.ts), transaction
    depolar/         Veri erişimi (Drizzle ORM; ham SQL hâli `asama-3-ham-sql` etiketinde)
    servisler/       İş kuralı + yetki + transaction + bildirim üretimi
    dogrulama/       zod şemaları
    depolama.ts      Fotoğraf deposu (Vercel Blob / yerel klasör / test belleği)
    hatalar.ts       Tek hata modeli + PostgreSQL hata çevirisi
tests/
  birim/             Saf fonksiyonlar
  entegrasyon/       Gerçek test veritabanı üzerinde
```

## REST API

Web arayüzünün yaptığı her şey `/api` altındaki JSON uçlarıyla da yapılabilir; uçlar aynı servis katmanını
kullandığı için yetki ve iş kuralları aynıdır. Uç listesi, hata biçimi ve Postman koleksiyonu: [`docs/api/`](docs/api/README.md).

```bash
npm run api:postman   # yerel sunucu açıkken Postman koleksiyonunu komut satırından çalıştırır
```

## Sağlık kontrolü

`GET /api/saglik` → `{"durum":"ok","veritabani":"ok","postgresql":"18.3","tabloSayisi":21}`. Veritabanına
ulaşılamazsa `503` ve adres/şifre içermeyen bir `neden` cümlesi. `tabloSayisi` 0 ise migration henüz çalışmamıştır.

## Canlı veritabanı (Neon)

Bilgisayara bir şey kurmadan, GitHub üzerinden:

1. Neon'da projeyi oluştur (PostgreSQL 18, Frankfurt). **Connect** → pooling **kapalı** adresi kopyala.
2. GitHub → depo → **Settings → Secrets and variables → Actions → New repository secret** → ad: `DATABASE_URL_DIRECT`, değer: o adres.
3. GitHub → **Actions → Veritabanını güncelle → Run workflow**. Migration'lar ve referans verisi (üniversiteler, kategoriler, buluşma noktaları) yüklenir. Tekrar çalıştırmak güvenlidir; demo verisi canlıya hiçbir zaman yüklenmez.
4. Vercel → **Settings → Environment Variables**: `DATABASE_URL` (Neon pooling **açık** adres), `DATABASE_SSL` = `true`.
5. Kontrol: `https://<site>/api/saglik` → `"veritabani":"ok"`.


## Fotoğraflar (Vercel Blob)

1. Vercel → proje → **Storage → Create → Blob** (erişim: **Public**, bölge Frankfurt) → projeye bağla.
   `BLOB_READ_WRITE_TOKEN` ortam değişkeni kendiliğinden eklenir; ardından **Redeploy**.
2. Fotoğraflar tarayıcıda en fazla 1600 px'e küçültülüp WebP'ye çevrilir (konum/EXIF bilgisi silinir),
   `POST /api/yukleme` ile yüklenir. Sunucu dosya türünü ilk baytlardan doğrular; en fazla 4 MB.
3. Yerelde token yoksa fotoğraflar `public/yuklemeler/` klasörüne kaydedilir (git'e girmez).

## İletişim adresi

`NEXT_PUBLIC_ILETISIM_EPOSTA` ortam değişkeni gizlilik, kullanım koşulları ve hesap silme sayfalarında gösterilir
(Google Play bu sayfalarda bir iletişim yolu ister).

## E-posta (doğrulama kodu ve şifre sıfırlama)

Kayıtta her gün kullanılan adres (Gmail olabilir) kodla doğrulanır. İlan ve teklif için okul e-postası **bir kez**
kodla doğrulanır ("Doğrulanmış öğrenci"); okul adresiyle kayıt olunduysa tek kod ikisini birden doğrular.

1. resend.com'da hesap aç → **Domains → Add domain** → `marifetlabs.com`. Verdiği DNS kayıtlarını Vercel →
   **Domains → marifetlabs.com → DNS Records**'a ekle, Resend'de **Verify**.
2. Resend → **API Keys → Create** (izin: yalnızca gönderme) → Vercel'e `RESEND_API_KEY` olarak ekle (Secret).
3. Gerekirse `EPOSTA_GONDEREN` (varsayılan `Kampüs Pazarım <noreply@marifetlabs.com>`). **Redeploy**.

Yerelde `RESEND_API_KEY` boşsa kodlar `npm run dev` konsoluna yazılır; testlerde bellekte tutulur.
