<p align="center"><img src="docs/marka/maskot.svg" width="120" alt="Bedesten maskotu: kep takmış, gülen fiyat etiketi"></p>

# Bedesten

**Kampüsün ikinci el çarşısı.** Üniversite öğrencileri için ikinci el pazaryeri. Öğrenciler ilan verir ve teklifle pazarlık yapar. Satıcı bir teklifi kabul edince diğer teklifler otomatik reddedilir, ilan rezerve olur ve taraflar kampüsteki bir buluşma noktasında teslimleşir. Teslimden sonra iki taraf birbirini puanlar.

Web Programlama ve Veritabanı Sistemleri dersi, Proje 15 ("Kampüs Pazarım" adıyla başladı) · Siirt Üniversitesi · [Marifet Labs](https://github.com/hazimablak)

**Canlı:** https://bedesten.marifetlabs.com (HTTPS · Vercel fra1 + Neon PostgreSQL 18, Frankfurt; eski `kampus-pazarim.vercel.app` buraya yönlenir)

**Teknoloji:** Next.js 15.5 · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL 18 · Drizzle ORM · Vitest · GitHub Actions · Vercel Blob · Resend

| | |
|---|---|
| ![Ana sayfa](docs/ekranlar/1-ana-sayfa.png) | ![İlan ve teklif](docs/ekranlar/2-ilan-detay.png) |
| Ana sayfa: arama, kampüs ve kategori filtresi, popüler ilanlar | İlan: galeri, teklif kutusu, satıcının puanı ve doğrulama rozeti |
| ![Teklifler](docs/ekranlar/3-teklifler.png) | ![Buluşma](docs/ekranlar/4-bulusma.png) |
| Gelen ve verilen teklifler | Kabulden sonra buluşma bilgisi, teslim ve iptal |
| ![Yönetim](docs/ekranlar/5-yonetim.png) | ![Trendler](docs/ekranlar/6-trendler.png) |
| Yönetim paneli: özet, şikâyet kuyruğu, kampüs istatistikleri | Trendler: en çok ilgi gören ilanlar ve kategoriler |

<p align="center">
  <img src="docs/ekranlar/7-mobil-ana.png" width="240" alt="Mobil ana sayfa">
  <img src="docs/ekranlar/8-mobil-ilan.png" width="240" alt="Mobil ilan sayfası">
</p>

## Öne çıkanlar

- **Güven:** kayıt herhangi bir e-postayla, adres kodla doğrulanır; ilan ve teklif için bu yeter. Okul adresini de doğrulayanın ilanında "Doğrulanmış öğrenci" rozeti görünür. Şifreler bcrypt ile özetlenir; veritabanı CHECK kısıtı düz şifreyi kabul etmez.
- **İş kuralları veritabanında:** ilan/teklif/işlem durum makinesi trigger'larla korunur. Teklif kabulü `teklif_kabul_et()` fonksiyonunda `FOR UPDATE` kilidiyle yapılır: aynı ilanda iki teklif aynı anda kabul edilemez.
- **Katmanlı mimari:** sayfa → server action / REST ucu → servis (yetki + kural) → depo (Drizzle) → PostgreSQL. Web formu ile API aynı servisi kullanır; ESLint katman kurallarını zorlar.
- **Güvenlik:** parametreli sorgular, XSS'e karşı React kaçışı ve CSP, CSRF için Origin kontrolü, giriş/kayıt/teklif hız sınırı, oturum token'ının yalnızca SHA-256 özeti saklanır.
- **Ekstra:** tekilleştirilmiş görüntülenme sayımı, en çok ilgi gören ilanlar ve üniversite bazında trend kategoriler.

## Belgeler

| Belge | İçerik |
|---|---|
| [`docs/teslim/`](docs/teslim/README.md) | **Final teslimi:** kısa rapor (PDF) ve veritabanının tek dosyalık SQL hâli |
| [`PROJE_PLANI.md`](PROJE_PLANI.md) | Kapsam, mimari, veritabanı, güvenlik, faz kararları, rubrik eşlemesi |
| [`docs/veritabani-tasarimi.md`](docs/veritabani-tasarimi.md) · [`docs/er-diyagrami.png`](docs/er-diyagrami.png) | 17 tablo, 3NF, veritabanı kuralları; ER diyagramı veritabanından üretilir (`npm run docs:er:png`) |
| [`docs/asama-1-2/`](docs/asama-1-2/README.md) | 5 Kasım teslimi (Aşama 1-2 raporu, PDF) ve o günden bu yana değişenler |
| [`docs/api/`](docs/api/README.md) | REST uçları, hata biçimi, Postman koleksiyonu (54 istek, 103 kontrol) |
| [`docs/orm-gecisi.md`](docs/orm-gecisi.md) | Ham SQL → Drizzle geçişi; `asama-3-ham-sql` ↔ `asama-5-api-orm` |
| [`docs/performans.md`](docs/performans.md) | Transaction, kilit ve index'ler; 50.000 ilanla `EXPLAIN ANALYZE` ölçümü |
| [`docs/SUNUM.md`](docs/SUNUM.md) | Final sunum akışı ve demo hazırlığı |
| [`db/sunum/demo_sorgular.sql`](db/sunum/demo_sorgular.sql) | pgAdmin'de gösterilecek JOIN, GROUP BY ve kural ihlali sorguları |

## Testler

| Katman | Nerede | Ne kontrol eder |
|---|---|---|
| Veritabanı kuralları | `db/testler/*.sql` → `npm run db:test` | Her CHECK, trigger ve unique kısıtı kırılmaya çalışılır |
| Birim | `tests/birim` | Doğrulama şemaları, hata çevirisi, para biçimi |
| Entegrasyon | `tests/entegrasyon` | Servisler gerçek test veritabanıyla: yetki, iş kuralı, eşzamanlı kabul, şema ↔ veritabanı eşliği |
| API | `tests/api` | REST uçları gerçek `Request` ile: 200/201/204 ve 400/401/403/404/409 |
| Postman | `docs/api` → `npm run api:postman` | Uçtan uca senaryo, 103 kontrol |

`npm test` toplam 159 testi çalıştırır. CI (GitHub Actions) her PR'da format, lint, tip, veritabanı kuralları, testler ve build adımlarını PostgreSQL 18 ile koşturur.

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
| `npm test` | Birim, entegrasyon ve API testleri (ayrı test veritabanında) |
| `npm run api:postman` | Postman koleksiyonunu komut satırından çalıştırır (yerel sunucu açıkken) |
| `npm run db:explain` | 50.000 ilanla index ölçümü (yerel, iz bırakmaz) |
| `npm run docs:er:png` | ER diyagramını veritabanından üretir |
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

Kayıtta her gün kullanılan adres (Gmail olabilir) kodla doğrulanır; ilan ve teklif için bu yeter. Okul e-postası
isteğe bağlı olarak **bir kez** kodla doğrulanır ve "Doğrulanmış öğrenci" rozeti verir; okul adresiyle kayıt olunduysa
tek kod ikisini birden doğrular.

1. resend.com'da hesap aç → **Domains → Add domain** → `marifetlabs.com`. Verdiği DNS kayıtlarını Vercel →
   **Domains → marifetlabs.com → DNS Records**'a ekle, Resend'de **Verify**.
2. Resend → **API Keys → Create** (izin: yalnızca gönderme) → Vercel'e `RESEND_API_KEY` olarak ekle (Secret).
3. Gerekirse `EPOSTA_GONDEREN` (varsayılan `Kampüs Pazarım <noreply@marifetlabs.com>`). **Redeploy**.

Yerelde `RESEND_API_KEY` boşsa kodlar `npm run dev` konsoluna yazılır; testlerde bellekte tutulur.
