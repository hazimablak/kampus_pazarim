# Kampüs Pazaryeri — Proje Planı ve Teknik Şartname

> **Bu belge projenin tek doğruluk kaynağıdır.** Ne yapılacağı, nasıl yapılacağı, hangi sırayla yapılacağı ve "bitti" sayılma ölçütleri burada yazılıdır. Kodlamaya başlamadan önce baştan sona okunmalıdır. Belgede yazmayan bir karar gerekirse önce bu belge güncellenir, sonra kod yazılır.

**Ders:** Web Programlama ve Veritabanı Sistemleri — Proje 15 (İkinci El Kampüs Pazaryeri)
**Zorunlu teknoloji (hoca):** Next.js + PostgreSQL + Tailwind CSS
**Sahibi:** 230304032 · Siirt Üniversitesi
**Belge sürümü:** 1.0 · 3 Kasım 2026

---

## İçindekiler

1. [Hedef](#1-hedef)
2. [Mevcut durum](#2-mevcut-durum)
3. [Kapsam: şimdi, sonra, asla](#3-kapsam-şimdi-sonra-asla)
4. [Teknoloji yığını](#4-teknoloji-yığını)
5. [Mimari](#5-mimari)
6. [Veritabanı](#6-veritabanı)
7. [Özellikler ve kabul ölçütleri (v1.0)](#7-özellikler-ve-kabul-ölçütleri-v10)
8. [REST API sözleşmesi](#8-rest-api-sözleşmesi)
9. [Güvenlik](#9-güvenlik)
10. [Test stratejisi](#10-test-stratejisi)
11. [Deployment](#11-deployment)
12. [Uygulama planı: fazlar ve görevler](#12-uygulama-planı-fazlar-ve-görevler)
13. [Hoca gereksinimleri izlenebilirlik matrisi](#13-hoca-gereksinimleri-izlenebilirlik-matrisi)
14. [Sonraki sürümler (yol haritası)](#14-sonraki-sürümler-yol-haritası)
15. [Kod standartları ve çalışma kuralları](#15-kod-standartları-ve-çalışma-kuralları)
16. [Final sunum senaryosu](#16-final-sunum-senaryosu)
17. [Ekler](#17-ekler)

---

## 1. Hedef

**Birinci hedef:** Dönem projesinden **100/100** almak. Hocanın rubriğindeki her madde (6 aşama, 10 ortak asgari şart, proje 15'in tüm özellikleri ve ekstra puan) **bu sürümde (v1.0)** eksiksiz yapılacak. "Sonra yaparız" denilen hiçbir rubrik maddesi yoktur.

**İkinci hedef:** v1.0'ı, gerçek öğrencilerin kullanabileceği bir ürünün **sağlam temeli** olarak kurmak. Ders bittikten sonra ürünü büyütürken baştan yazmak gerekmeyecek: teknik borç bırakılmayacak.

**Ürün cümlesi:** *Kampüsünde al, sat, pazarlık yap. Teklifini ver; satıcı kabul edince ürün senin için ayrılır, kampüste belirlenen noktada buluşursunuz. Kargo yok, belirsizlik yok.*

### 1.1 Çözdüğümüz problem

Rakip ve alternatif analizinden (UniPazar, Ünipazarı, KampüsX, KampüsRaf, WhatsApp/Telegram grupları, Letgo/Sahibinden, Dolap/Gardrops):

| Kanal | Asıl sorun |
|---|---|
| WhatsApp / Telegram grupları | İlanlar akışta kaybolur, arama ve kategori yok. "Hâlâ satılık mı?" belirsiz. Gruba dışarıdan girilir, dolandırıcılık riski var. |
| Letgo / Sahibinden | Kampüs odaklı değil. Tanımadığın biriyle buluşmak güvensiz. |
| Dolap / Gardrops | Kargo ve komisyon, düşük fiyatlı öğrenci eşyasında ürün fiyatını geçebiliyor. Yan yurttaki öğrenciyle bile kargo gerekir. |
| Kitap odaklı nişler (KampüsRaf) | Sadece dönem başı/sonu kullanılır, yıl içinde ölü. |
| Kampüs uygulamaları (UniPazar, Ünipazarı, KampüsX) | "İlan ver, mesajlaş, kendi aranızda anlaşın" modeli. Pazarlık ve satış durumu yapılandırılmamış. Ünipazarı dört uygulamayı birleştirmeye çalışıyor (pazar, etkinlik, işletme, kulüp), odak dağınık. |

### 1.2 Farkımız (rakiplerde olmayan çekirdek)

1. **Yapılandırılmış teklif → işlem akışı.** Teklif kabul edilince diğer teklifler otomatik reddedilir ve ilan otomatik "rezerve" olur. Çifte satış veritabanı seviyesinde imkânsızdır.
2. **Kampüs içi tanımlı buluşma noktaları.** Kargo yok, "nerede buluşalım" pazarlığı yok, güvenli ve kalabalık noktalar.
3. **Güven puanı yalnızca gerçek işlemden doğar.** Değerlendirme sadece tamamlanmış işlemin iki tarafınca yapılabilir; sahte yorum olamaz.
4. **Satış düşerse ilan kaybolmaz.** Buluşma iptal olursa ilan tekrar satışa açılır ve daha önce teklif veren herkese bildirim gider.
5. **Sadece doğrulanmış öğrenciler.** Kayıt, üniversitenin e-posta uzantısıyla yapılır.

---

## 2. Mevcut durum

> **4 Kasım 2026 kararı: proje sıfırdan, bu klasörde (`Desktop\Software\kampus_pazarim`) yeniden kuruluyor.**
> Eski depo (`Documents\kampus-pazaryeri`) yalnızca başvuru içindir; koddan bir şey taşınmaz, fikirler taşınır.
> "Dondurulmuş v1 şeması" kısıtı kalktı: v1 ve v2 tabloları tek ilk migration'da (`db/migrations/0001_sema.sql`) kuruldu.
> Bu belgedeki "mevcut kod", "v1/v2", "Faz 0" ve eski etiket (`94ff6e0`, `97b4c86`) ifadeleri bu karara göre okunur;
> ilgili bölümler faz geldikçe güncellenir.

Depo: `Desktop\Software\kampus_pazarim` (git, `main` dalı)

| Bileşen | Durum | Not |
|---|---|---|
| Yerel PostgreSQL 18 | ✅ Bitti | Servissiz küme `C:\Users\Pc\.pgdata\18`; `npm run pg:baslat` ile açılır. DB'ler: `kampus_pazarim`, `kampus_pazarim_test`. Collation `C.UTF-8` (builtin) — Türkçe yerel ayarda `lower('I') = 'ı'` olur ve e-posta tekilliğini bozardı |
| Şema (`db/migrations/0001_sema.sql`) | ✅ Bitti | 15 tablo, 8 trigger fonksiyonu, 3 view, 3 durum makinesi fonksiyonu (+1 yardımcı) |
| Migration/seed aracı (`scripts/db.mjs`) | ✅ Bitti | `db:migrate`, `db:seed:referans`, `db:seed:demo`, `db:reset`, `db:test`; `sema_migration` tablosuyla takip |
| Seed (`db/seed/referans.sql`, `demo.sql`) | ✅ Bitti | 6 üniversite, 30 kategori, 18 buluşma noktası; demo: 6 kullanıcı (şifre `Demo1234`), 9 ilan, tüm durum dalları |
| DB kural testleri (`db/testler/01_kurallar.sql`) | ✅ Bitti | Her CHECK/UNIQUE/trigger/fonksiyon kuralı kırılmaya çalışılır, doğru SQLSTATE beklenir |
| Kapsam belgesi, ER diyagramı (`docs/`) | ❌ Yok | Şemadan üretilecek |
| Next.js iskeleti, sunucu temeli, testler, CI | ✅ Bitti (Faz 1, 2 Aralık 2026) | Next.js 15.5.29 + React 19.1.10 (güvenlik yamalı), Tailwind 4, ham SQL katmanı (`src/server/db`), hata modeli, `/api/saglik`, Vitest, GitHub Actions (`postgres:18`) |
| Kimlik, pazaryeri, doğrulama, deployment | ✅ Bitti (Faz 2–3b) | Vercel + Neon 18 + Blob + Resend canlıda |
| ORM geçişi (Drizzle) | ✅ Bitti (Faz 4, 3 Aralık 2026) | `docs/orm-gecisi.md`; `asama-3-ham-sql` etiketi ham SQL hâlini saklar |
| REST API, Postman, API testleri | ✅ Bitti (Faz 5, 3 Aralık 2026) | 53 uç dosyası, `docs/api/` (54 istek / 103 kontrol), `tests/api/` |
| Yayın kalitesi, belgeler, sunum | ✅ Bitti (Faz 6, 3 Aralık 2026) | `docs/SUNUM.md`, `docs/performans.md`, `docs/veritabani-tasarimi.md`, ER v2; `v1.0` etiketi sunumdan önce |

### 2.1 Eski koddaki teknik borçlar (yeni kodda baştan doğru yapılacak)

| # | Borç | Kapatıldığı faz |
|---|---|---|
| B1 | Server action'lar ve API kendi doğrulama/yetki kodunu yazıyor; iş kuralı tek yerde değil | Faz 2 (servis katmanı) |
| B2 | JWT oturum iptal edilemiyor (çalınan token 7 gün geçerli) | Faz 3 (DB oturumu) |
| B3 | Görseller dışarıdan URL; izleme pikseli/kırık bağlantı riski | Faz 4 (Vercel Blob yükleme) |
| B4 | Listeleme `LIMIT 60`, sayfalama yok | Faz 4 |
| B5 | Görüntülenme her sayfa yenilemede yazılıyor (şişiriliyor) | Faz 3-4 (tekilleştirme) |
| B6 | Admin üniversite ekleyemiyor/düzenleyemiyor | Faz 4 |
| B7 | Hiç otomatik test yok | Faz 1 ve sürekli |
| B8 | Hız sınırı yok (giriş deneme saldırısı) | Faz 3 |
| B9 | Teklif gelince/kabul edilince kullanıcının haberi olmuyor | Faz 4 (bildirimler) |

### 2.2 Windows kurulum notu

Windows'ta `git status` tüm dosyaları "değişmiş" gösteriyor. İçerik aynı, sadece dosya izni (mode) farkı var. Bir kez çalıştır:

```
git config core.fileMode false
```

---

## 3. Kapsam: şimdi, sonra, asla

### 3.1 ŞİMDİ — v1.0 (ders teslimi + ürün temeli)

Hocanın istediği **her şey** ve ürünün çalışabilmesi için **zorunlu** olanlar:

| Alan | v1.0'da olacak |
|---|---|
| Kimlik | Üniversite e-postasıyla kayıt, giriş, çıkış, **DB tabanlı oturum**, "tüm cihazlardan çık", hız sınırı |
| Roller | Misafir, öğrenci, admin. Her birinin ekranları ve yetkileri ayrı |
| İlan | Oluştur, düzenle, sil, yayından kaldır, tekrar yayınla. **1-8 görsel yükleme** (dosya), kategori (ana > alt), ürün durumu |
| Arama | Metin, kategori, fiyat aralığı, üniversite filtresi, sıralama, **sayfalama** |
| Favori | Ekle/çıkar, favorilerim |
| Teklif | Ver, geri çek, reddet, kabul et (buluşma noktası + zaman seçerek) |
| İşlem | Rezerve → teslim edildi / iptal. İptalde ilan tekrar satışa açılır ve eski teklif verenlere bildirim gider |
| Değerlendirme | Tamamlanan işlemde iki taraf birbirini 1-5 puan + yorumla değerlendirir |
| Profil | Herkese açık kullanıcı profili: puan, yorumlar, aktif ilanlar |
| Bildirim | Uygulama içi bildirim (zil): yeni teklif, kabul, ret, iptal, ilan tekrar satışta, değerlendirme hatırlatma |
| Şikâyet | İlan veya kullanıcı şikâyeti; admin şikâyet kuyruğu |
| İstatistik | Görüntülenme takibi (tekilleştirilmiş), "en çok ilgi gören", "üniversite bazında trend kategoriler" (**ekstra puan**) |
| Admin | Üniversite, kategori ve buluşma noktası CRUD; kullanıcı askıya alma; ilan kaldırma; şikâyet yönetimi; özet panel |
| API | Tüm işlevler için REST uçları, doğru HTTP metodu ve durum kodları, Postman koleksiyonu |
| ORM | Ham SQL'den Drizzle ORM'e geçiş (geçiş commit geçmişinde görünür) |
| Kalite | Birim, entegrasyon, API ve uçtan uca testler; GitHub Actions CI |
| Yayın | Vercel + Neon PostgreSQL + Vercel Blob; HTTPS; production seed; admin oluşturma scripti |
| Google Play | PWA → Trusted Web Activity ile Play'de yayın. Play'in kullanıcı içerikli uygulamalardan istedikleri **v1.0'a alındı** (2 Aralık 2026): uygulama içinden **ve** web'den hesap silme, kullanıcı engelleme, şikâyet (zaten vardı), gizlilik politikası sayfası, veri güvenliği formu |

### 3.2 SONRA — v1.1 ve sonrası (bkz. [Bölüm 14](#14-sonraki-sürümler-yol-haritası))

Kısaca: e-posta doğrulama kodu ve şifre sıfırlama, KVKK sayfaları ve hesap silme, işlem içi mesajlaşma, engelleme, takas/bağış ("Askıda Eşya"), kayıtlı aramalar ve ilan alarmı, ders koduna göre kitap eşleştirme, PWA ve push bildirim, gelişmiş arama, dönem sonu "yurt boşaltma" modu, öne çıkarma (gelir).

### 3.3 ASLA (bilinçli olarak yapılmayacak)

| Yapılmayacak | Neden |
|---|---|
| Uygulama içinde para tutma / "param güvende" (escrow) | Lisanslı ödeme kuruluşu ve e-ticaret mevzuatı gerektirir. Model yüz yüze teslim + elden ödeme. |
| Kargo entegrasyonu | Ürünün farkı kargosuz kampüs içi teslim. |
| Etkinlik, kulüp, işletme sayfaları (Ünipazarı modeli) | Odak dağılır. Tek kişilik ekip için "kampüste en güvenilir alım-satım" kazanılabilir oyun. |
| Native iOS/Android uygulaması | PWA yeterli (v1.2); ayrı kod tabanı bakım yükü getirir. |
| Gıda satışı (ev yapımı/yöresel yiyecek) | Gıda güvenliği ve yasal sorumluluk. Ambalajlı yöresel ürün fikri v2'de hukuki görüşle yeniden değerlendirilir. |

---

## 4. Teknoloji yığını

| Katman | Seçim | Gerekçe |
|---|---|---|
| Framework | **Next.js 15.5** (App Router), React 19 | Hocanın şartı. Server Components + Server Actions + Route Handlers tek projede |
| Dil | **TypeScript**, `strict: true` | Tip güvenliği; `any` yasak |
| Stil | **Tailwind CSS 4** | Hocanın şartı |
| Veritabanı | **PostgreSQL 18** (yerelde, CI'da ve canlıda Neon — Frankfurt) | Hocanın şartı. **Üç ortamda da aynı ana sürüm:** hata kodları sürüme göre değişiyor (ör. `ON DELETE RESTRICT` ihlali 16'da 23503, 18'de 23001) |
| Sürücü | `pg` (node-postgres) | Hem ham SQL (Aşama 3) hem Drizzle bunun üzerinde çalışır |
| ORM | **Drizzle ORM** + `drizzle-kit` | SQL'e yakın, kısmi index/CHECK destekler, transaction ve `FOR UPDATE` var, mevcut şemayı içe aktarabilir (`pull`). Prisma trigger ve kısmi index'te zayıf |
| Doğrulama | **zod 4** | Aynı şema hem form hem API'de |
| Şifre | **bcryptjs** (10 tur) | Saf JS, Windows'ta derleme sorunu yok |
| Oturum | Veritabanı tablosu (`oturum`) + httpOnly çerez | İptal edilebilir (bkz. 9.2) |
| Dosya | **Vercel Blob** (istemciden doğrudan yükleme) | Sunucusuz fonksiyonun 4.5 MB gövde sınırına takılmaz |
| Test | **Vitest** (birim + entegrasyon + API), **Playwright** (uçtan uca) | |
| API dokümanı | Postman koleksiyonu (`docs/api/kampus-pazaryeri.postman_collection.json`) | Rubrik "Postman veya otomatik test" diyor; ikisi de yapılacak |
| Kod biçimi | ESLint (mevcut) + **Prettier** | |
| CI | **GitHub Actions** (PostgreSQL servis konteyneriyle) | Her push'ta lint, tip, test, build |
| Barındırma | **Vercel** (Hobby, fonksiyon bölgesi `fra1`) | Next.js'in doğal ortamı, otomatik HTTPS |

Yeni eklenen paketler kurulum anındaki güncel kararlı sürümle eklenir ve `package-lock.json` ile sabitlenir. Next.js ve React mevcut sürümlerinde kalır.

---

## 5. Mimari

### 5.1 Katmanlar

```
┌──────────────────────────────────────────────────────────────┐
│  SUNUM          app/(site)/**/page.tsx   (Server Components) │
│                 components/**            (UI)                 │
├──────────────────────────────────────────────────────────────┤
│  ADAPTÖRLER     app/actions/*.ts   (Server Actions → formlar) │
│  (ince)         app/api/**/route.ts (REST → Postman, testler) │
├──────────────────────────────────────────────────────────────┤
│  SERVİSLER      server/servisler/*.ts                         │
│                 iş kuralı + yetki + transaction + bildirim    │
├──────────────────────────────────────────────────────────────┤
│  DEPOLAR        server/depolar/*.ts   (Drizzle sorguları)     │
├──────────────────────────────────────────────────────────────┤
│  VERİTABANI     PostgreSQL: kısıtlar, trigger'lar, view'lar,  │
│                 durum makinesi fonksiyonları                   │
└──────────────────────────────────────────────────────────────┘
```

**Kurallar (pazarlıksız):**

1. **Adaptörler iş kuralı içermez.** Bir server action veya route handler şunu yapar: girdiyi al, `aktor` (oturumdaki kullanıcı) bilgisini al, ilgili servis fonksiyonunu çağır, sonucu formata çevir. 15 satırı geçiyorsa yanlış yerdedir.
2. **Yetki kontrolü servistedir.** Middleware sadece "giriş yapmış mı" bakar ve yönlendirir. "Bu ilanın sahibi mi", "admin mi" gibi kontroller servis fonksiyonunun ilk satırlarındadır. Server action ve API aynı servisi çağırdığı için yetki iki yerde ayrı ayrı yazılmaz.
3. **Depolar sadece veri erişimi yapar.** Yetki, bildirim, iş kuralı yok. Sahiplik koşulu yine de `WHERE` içinde olur (`satici_id = $aktor`); savunmanın ikinci katmanıdır.
4. **Veritabanı son savunma hattıdır.** Değişmezler (invariant) veritabanında da korunur: CHECK, UNIQUE, kısmi index, trigger ile durum geçişi. Uygulama hata yapsa bile veri bozulmaz.
5. **Durum makinesi işlemlerinin tek uygulaması veritabanı fonksiyonlarıdır.** `teklif_kabul_et`, `islem_tamamla`, `islem_iptal` PL/pgSQL fonksiyonları kalır. Servis bunları Drizzle `sql` şablonuyla (parametreli) çağırır ve ardından bildirimleri üretir. Aynı mantık TypeScript'te ikinci kez yazılmaz.
6. **Çok tablolu yazmalar uygulama transaction'ı kullanır** (`db.transaction`): ilan + görseller, ilan kaldırma + teklifleri reddetme, bildirim üretimi.

### 5.2 Hata modeli

Tüm katmanlar tek bir hata sınıfı kullanır:

```ts
// server/hatalar.ts
export type HataKodu =
  | "DOGRULAMA"      // 400
  | "OTURUM_YOK"     // 401
  | "YETKI_YOK"      // 403
  | "BULUNAMADI"     // 404
  | "CAKISMA"        // 409 — iş kuralı/durum ihlali, tekrar eden kayıt
  | "HIZ_SINIRI"     // 429
  | "SUNUCU";        // 500

export class UygulamaHatasi extends Error {
  constructor(public kod: HataKodu, mesaj: string, public alanlar?: Record<string, string>) { super(mesaj); }
}
```

- `pgHatasiCevir(e)`: PostgreSQL hatasını `UygulamaHatasi`'na çevirir. 23505, 23503 ve 23001 (`ON DELETE RESTRICT` ihlali) → `CAKISMA`; 23514 → constraint adı varsa `DOGRULAMA`, yoksa (trigger) `CAKISMA`; 42501 → `YETKI_YOK`; P0002 → `BULUNAMADI`; diğerleri → `SUNUCU` (loglanır, kullanıcıya genel mesaj).
- Constraint adı → Türkçe mesaj eşlemesi mevcut `src/lib/hata.ts`'den taşınır.
- **Server action** `UygulamaHatasi`'nı `{ hata: mesaj }` olarak döndürür.
- **API** `{ "hata": { "kod": "...", "mesaj": "...", "alanlar": {...} } }` gövdesi ve koda karşılık gelen HTTP durumunu döndürür.

### 5.3 Hedef klasör yapısı

```
kampus-pazaryeri/
├─ PROJE_PLANI.md                 ← bu belge
├─ CLAUDE.md                      ← Claude Code için kısa yönerge (bu belgeye işaret eder)
├─ README.md                      ← kurulum ve kullanım
├─ db/
│  ├─ migrations/                 ← 0001_sema, 0002_engel_hesap_silme, 0003_eposta_dogrulama (uygulananlar değişmez)
│  ├─ seed/
│  │  ├─ referans.sql             ← üniversiteler, kategoriler, buluşma noktaları (canlıda da çalışır)
│  │  └─ demo.sql                 ← demo kullanıcılar, ilanlar, teklifler (sadece yerel/demo)
│  ├─ testler/                    ← veritabanı kural testleri (npm run db:test)
│  └─ sunum/                      ← demo_sorgular.sql (pgAdmin), explain_demo.sql (npm run db:explain)
├─ docs/
│  ├─ asama-1-2/Proje_Raporu_1.pdf ← 5 Kasım teslimi (arşiv)
│  ├─ veritabani-tasarimi.md, er-diyagrami.{mmd,png}
│  ├─ api/                        ← REST belgesi + Postman koleksiyonu
│  ├─ orm-gecisi.md, performans.md
│  ├─ ekranlar/                   ← README ekran görüntüleri
│  └─ SUNUM.md                    ← final sunum senaryosu
├─ scripts/
│  ├─ db.mjs                      ← migrate, seed, reset, test, yonetici (tek giriş noktası)
│  ├─ er-diyagrami.mjs, explain.mjs  ← belge ve ölçüm betikleri
│  └─ pg.mjs                      ← yerel PostgreSQL kümesi (npm run pg:baslat)
├─ src/
│  ├─ middleware.ts
│  ├─ app/
│  │  ├─ (site)/                  ← sayfalar (URL'e etki etmeyen grup)
│  │  │  ├─ page.tsx              ← ana sayfa / arama
│  │  │  ├─ ilan/[id]/page.tsx, ilan/[id]/duzenle/page.tsx, ilan/yeni/page.tsx
│  │  │  ├─ kullanici/[id]/page.tsx      ← herkese açık profil
│  │  │  ├─ hesabim/page.tsx              ← sekmeler: işlemler, ilanlar, teklifler, favoriler, oturumlar
│  │  │  ├─ bildirimler/page.tsx
│  │  │  ├─ trendler/page.tsx
│  │  │  ├─ admin/page.tsx, admin/sikayetler/page.tsx
│  │  │  └─ giris/page.tsx, kayit/page.tsx
│  │  ├─ actions/                 ← server action adaptörleri
│  │  └─ api/                     ← REST adaptörleri (Bölüm 8)
│  ├─ server/                     ← SADECE sunucu (her dosyanın başında `import "server-only"`)
│  │  ├─ db/{index.ts, schema.ts, relations.ts}
│  │  ├─ depolar/{ilan,teklif,islem,kullanici,katalog,bildirim,sikayet,istatistik,oturum}.ts
│  │  ├─ servisler/{auth,ilan,teklif,islem,favori,profil,bildirim,sikayet,admin,istatistik,yukleme}.ts
│  │  ├─ auth/{oturum.ts, sifre.ts, aktor.ts}
│  │  ├─ dogrulama/*.ts           ← zod şemaları
│  │  ├─ hatalar.ts
│  │  ├─ hiz-siniri.ts
│  │  └─ api-yardimci.ts          ← JSON cevap, hata → HTTP, Origin kontrolü
│  ├─ components/                 ← ui.tsx, AksiyonFormu.tsx, IlanFormu.tsx, GorselYukleyici.tsx, BildirimZili.tsx …
│  └─ lib/format.ts               ← istemcide de kullanılabilen saf yardımcılar
└─ tests/
   ├─ birim/                      ← zod, format, hata çevirme
   ├─ entegrasyon/                ← servisler + gerçek test veritabanı
   ├─ api/                        ← route handler'lar, durum kodları
   └─ e2e/                        ← Playwright
```

### 5.4 Aktör

Her servis fonksiyonu ilk parametre olarak `aktor` alır:

```ts
export type Aktor = { id: number; rol: "ogrenci" | "admin"; universiteId: number } | null; // null = misafir
```

`aktor` oturum çerezinden, her istekte bir kez (React `cache`) üretilir. Servis kendi içinde `aktorGerekli(aktor)` ve `adminGerekli(aktor)` yardımcılarını kullanır; bunlar `UygulamaHatasi("OTURUM_YOK" | "YETKI_YOK")` fırlatır.

---

## 6. Veritabanı

### 6.1 Şema v1 (mevcut, dondurulmuş)

`db/migrations/0001_sema.sql` **5 Kasım raporunda anlatılan şemadır ve uygulandığı için değiştirilmez.** Tüm değişiklikler yeni migration dosyalarıyla yapılır. Tasarım gerekçeleri ve 3NF açıklaması: `docs/asama-1-2/Proje_Raporu_1.pdf` §5, güncel hâli `docs/veritabani-tasarimi.md`.

| Tablo | Görev |
|---|---|
| `universite` | Her üniversite ayrı pazar; `eposta_alan_adi` kayıtta doğrulanır |
| `kullanici` | `rol IN ('ogrenci','admin')`, bcrypt hash CHECK'i, `lower(eposta)` tekil |
| `kategori` | Kendine referanslı ağaç |
| `bulusma_noktasi` | Kampüs içi teslim noktaları |
| `ilan` | Durum: `aktif → rezerve → satildi`, `aktif ↔ kaldirildi`, `rezerve → aktif` (v2'de `aktif → engellendi` eklenir) |
| `ilan_gorseli` | 1-8 sıralı görsel |
| `favori` | Kullanıcı ↔ İlan (N:N), bileşik PK |
| `ilan_goruntulenme` | Görüntülenme logu |
| `teklif` | `beklemede → kabul_edildi | reddedildi | geri_cekildi`, `kabul_edildi → iptal` |
| `islem` | Teklif ile 1:1; `bekliyor → tamamlandi | iptal` |
| `degerlendirme` | İşlem başına taraf başına 1 |

Değişmez kurallar (trigger/index): satıcı kendi ilanına teklif veremez; yalnızca aktif ilana teklif verilir; ilan başına en fazla 1 kabul edilmiş teklif; alıcı başına ilan başına en fazla 1 bekleyen teklif; değerlendirme yalnızca tamamlanmış işlemde ve yalnızca taraflarca; buluşma noktası satıcının kampüsünde olmalı; geçersiz durum geçişleri reddedilir.

### 6.2 Şema v2 eklemeleri (Faz 3'te migration olarak)

Hepsi tek migration'da: `db/migrations/0001_v2_oturum_bildirim_sikayet.sql`. Yeni tablolar da 3NF'e uyar.

#### `oturum` — veritabanı tabanlı oturum

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `kullanici_id` | `INT` | NOT NULL, FK → `kullanici(id)` ON DELETE CASCADE |
| `token_hash` | `CHAR(64)` | NOT NULL, UNIQUE — token'ın SHA-256'sı (token'ın kendisi DB'de tutulmaz) |
| `olusturma_tarihi` | `TIMESTAMPTZ` | NOT NULL DEFAULT now() |
| `son_kullanma` | `TIMESTAMPTZ` | NOT NULL, CHECK (`son_kullanma > olusturma_tarihi`) |
| `kullanici_araci` | `VARCHAR(200)` | Tarayıcı bilgisi ("oturumlarım" listesi için) |

Index: `(kullanici_id)`, `(son_kullanma)`.

#### `bildirim` — uygulama içi bildirim

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `kullanici_id` | `INT` | NOT NULL, FK → `kullanici` ON DELETE CASCADE |
| `tur` | `VARCHAR(30)` | NOT NULL, CHECK IN (`yeni_teklif`, `teklif_kabul`, `teklif_red`, `islem_iptal`, `ilan_tekrar_satista`, `islem_tamamlandi`, `degerlendirme_hatirlatma`, `ilan_kaldirildi`) |
| `ilan_id` | `INT` | NULL, FK → `ilan` ON DELETE CASCADE |
| `teklif_id` | `INT` | NULL, FK → `teklif` ON DELETE CASCADE |
| `islem_id` | `INT` | NULL, FK → `islem` ON DELETE CASCADE |
| `okundu_tarihi` | `TIMESTAMPTZ` | NULL = okunmadı |
| `olusturma_tarihi` | `TIMESTAMPTZ` | NOT NULL DEFAULT now() |

Bildirim metni **tabloda tutulmaz**; `tur` ve ilgili kayıttan arayüzde üretilir. Böylece ilan başlığı değişince bildirim de güncel kalır (3NF). Index: `(kullanici_id, olusturma_tarihi DESC)`, kısmi `(kullanici_id) WHERE okundu_tarihi IS NULL`.

#### `sikayet` — moderasyon

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | `SERIAL` | PK |
| `sikayet_eden_id` | `INT` | NOT NULL, FK → `kullanici` ON DELETE CASCADE |
| `ilan_id` | `INT` | NULL, FK → `ilan` ON DELETE CASCADE |
| `sikayet_edilen_id` | `INT` | NULL, FK → `kullanici` ON DELETE CASCADE |
| `sebep` | `VARCHAR(30)` | NOT NULL, CHECK IN (`yaniltici`, `yasakli_urun`, `dolandiricilik`, `taciz`, `uygunsuz_icerik`, `diger`) |
| `aciklama` | `VARCHAR(500)` | |
| `durum` | `VARCHAR(20)` | NOT NULL DEFAULT `acik`, CHECK IN (`acik`, `islem_yapildi`, `reddedildi`) |
| `inceleyen_id` | `INT` | NULL, FK → `kullanici` ON DELETE SET NULL |
| `olusturma_tarihi` | `TIMESTAMPTZ` | NOT NULL DEFAULT now() |
| `sonuclanma_tarihi` | `TIMESTAMPTZ` | NULL |

CHECK: **tam olarak biri** dolu: `(ilan_id IS NOT NULL)::int + (sikayet_edilen_id IS NOT NULL)::int = 1`. CHECK: `durum = 'acik'` ⇔ `sonuclanma_tarihi IS NULL`. Kısmi UNIQUE: aynı kişi aynı hedefi açıkken iki kez şikâyet edemez:
`UNIQUE (sikayet_eden_id, COALESCE(ilan_id,0), COALESCE(sikayet_edilen_id,0)) WHERE durum = 'acik'`.
Trigger: kişi kendini veya kendi ilanını şikâyet edemez.

#### `hiz_siniri` — istek sayacı (sabit pencere)

| Kolon | Tip | Kısıt |
|---|---|---|
| `anahtar` | `VARCHAR(200)` | PK — örn. `giris:eposta@x.edu.tr`, `giris-ip:1.2.3.4`, `teklif:42` |
| `pencere_baslangic` | `TIMESTAMPTZ` | NOT NULL |
| `sayac` | `INT` | NOT NULL CHECK (`sayac >= 0`) |

Tek atomik sorgu: `INSERT ... ON CONFLICT (anahtar) DO UPDATE SET sayac = CASE WHEN pencere süresi dolduysa 1 ELSE sayac + 1 END, pencere_baslangic = ... RETURNING sayac`. Redis gerekmez.

#### `ilan_goruntulenme` değişikliği — tekilleştirme

- Yeni kolon: `ziyaretci_id UUID NULL` (giriş yapmamış ziyaretçi için çerezdeki rastgele kimlik).
- Kural (serviste): aynı ilan için aynı `kullanici_id` veya `ziyaretci_id` son **30 dakikada** kayıt yazdıysa yeni kayıt yazılmaz. İlan sahibinin görüntülemesi hiç yazılmaz.
- Index: `(ilan_id, kullanici_id, zaman)` ve `(ilan_id, ziyaretci_id, zaman)`.

#### `ilan.durum` — yeni durum `engellendi`

Admin'in kurallara aykırı bulup kaldırdığı ilan. Sahibinin kendi kaldırdığı (`kaldirildi`) ilandan ayrılır, çünkü sahibi onu tekrar yayınlayamamalı.
- `chk_ilan_durum` CHECK'ine `engellendi` eklenir.
- `fn_durum_gecis_kontrol` izinli geçişlerine `aktif>engellendi` eklenir; `engellendi`'den çıkış yoktur.
- Yetki (yalnızca admin) servis katmanında kontrol edilir.

#### `islem_iptal` fonksiyonu — bildirim desteği

Fonksiyon aynı kalır. "İlan tekrar satışta" bildirimi servis katmanında, fonksiyon çağrısından sonra aynı transaction içinde üretilir: o ilanda `reddedildi` durumunda teklifi olan tüm alıcılara (iptal eden hariç) birer bildirim.

#### ER diyagramı

Faz 3 sonunda `docs/er-diyagrami.mmd` dosyası v2 tablolarıyla güncellenir ve PNG/SVG yeniden üretilir (`npx -p @mermaid-js/mermaid-cli mmdc -i docs/er-diyagrami.mmd -o docs/er-diyagrami.png -s 3 -b white`). v1 hali `docs/er-diyagrami-v1.png` olarak saklanır.

### 6.3 Migration stratejisi

> **Güncel (4 Kasım 2026):** 6.1 ve 6.2'deki tabloların tamamı tek ilk migration'dadır: `db/migrations/0001_sema.sql`.
> 6.2'deki "Faz 3'te migration" ifadesi geçersizdir. Ek iyileştirmeler: e-posta ↔ üniversite alan adı trigger'ı,
> `v_degerlendirme_detay` görünümü (puan hesabı OR-join yerine bu görünümden), `islem.sonuclanma_tarihi`
> (tamamlanma **ve** iptal zamanı), `sikayet` için durum makinesi, işlem fonksiyonlarında `FOR UPDATE` kilidi ve
> "zaten sonuçlanmış" kontrolü, `teklif_kabul_et`'te buluşma noktası/zamanı zorunlu ve gelecekte.

1. Migration'lar düz SQL dosyalarıdır (`db/migrations/NNNN_ad.sql`) ve `scripts/db.mjs` ile uygulanır. Her dosya kendi transaction'ında çalışır, `sema_migration` tablosuna işlenir. Uygulanmış bir dosya **asla değiştirilmez**; değişiklik yeni dosyayla yapılır.
2. **ORM fazı:** `drizzle-kit pull` ile veritabanından `src/server/db/schema.ts` üretilir ve elle temizlenir. Sonraki şema değişikliklerinde `drizzle-kit generate` çıktısı aynı klasöre yeni numaralı dosya olarak alınır; trigger/fonksiyon/view elle eklenir. Uygulama yine `scripts/db.mjs` ile yapılır (tek migration geçmişi).
3. Komutlar: `npm run db:migrate`, `npm run db:seed:referans`, `npm run db:seed:demo`, `npm run db:reset` (yerel: şemayı silip hepsini sıfırdan), `npm run db:test` (test DB'sini sıfırlar, `db/testler/*.sql` kural testlerini koşar). `reset` yalnızca `localhost` bağlantısında çalışır.
4. Canlıda yalnızca `db:migrate` ve `db:seed:referans` çalışır. **Demo kullanıcılar canlıya girmez.**

### 6.4 Seed verisi

- `referans.sql`: Siirt, Batman, Dicle, Van Yüzüncü Yıl, Mardin Artuklu, Harran üniversiteleri (gerçek `edu.tr` alan adlarıyla; admin panelden genişletilir); mevcut kategori ağacı; her üniversite için en az 2 buluşma noktası. `ON CONFLICT DO NOTHING` ile tekrar çalıştırılabilir.
- `demo.sql`: mevcut `02_seed.sql`'in kullanıcı/ilan/teklif/işlem kısmı + v2 tablolarına örnekler (bildirim, açık şikâyet).

---

## 7. Özellikler ve kabul ölçütleri (v1.0)

Her özellik için: **ne**, **kim**, **kabul ölçütleri**. Ölçütlerin her biri bir otomatik teste karşılık gelir (Bölüm 10).

### 7.1 Kayıt, giriş, oturum

- **Kayıt:** ad soyad (3-100), üniversite (listeden), e-posta, şifre.
  - E-posta seçilen üniversitenin alan adıyla bitmeli (`@siirt.edu.tr` veya `@ogr.siirt.edu.tr` gibi alt alan adları).
  - Şifre 8-72 karakter, en az bir harf ve bir rakam.
  - Aynı e-posta (büyük/küçük harf duyarsız) ikinci kez kayıt olamaz → "Bu e-posta adresiyle zaten bir hesap var."
  - Başarılı kayıtta otomatik giriş yapılır, ana sayfaya yönlendirilir.
- **Giriş:** yanlış e-posta ve yanlış şifre **aynı** mesajı verir ("E-posta veya şifre hatalı."). Askıdaki hesap ayrı mesaj alır. Kullanıcı yoksa da sahte bcrypt karşılaştırması yapılır (zamanlama saldırısı). `sonra` parametresi yalnızca site içi yola yönlendirir.
- **Hız sınırı:** aynı e-posta için 15 dakikada 5 başarısız giriş, aynı IP için 15 dakikada 20 giriş, aynı IP için saatte 5 kayıt. Aşılırsa 429 / "Çok fazla deneme. X dakika sonra tekrar dene."
- **Oturum:** 32 baytlık rastgele token çerezde (`oturum`, httpOnly, sameSite=lax, canlıda secure); DB'de SHA-256 hash'i. Süre 30 gün; son 7 güne girince kullanımda otomatik uzatılır.
- **Çıkış:** bu cihazın oturum satırı silinir, çerez temizlenir.
- **Tüm cihazlardan çık:** kullanıcının tüm oturum satırları silinir (Hesabım → Oturumlar).
- **Askıya alma:** admin bir kullanıcıyı askıya alınca o kullanıcının **tüm oturumları silinir**; bir sonraki isteği misafir olarak işlenir.

### 7.2 İlan

- **Oluşturma (öğrenci):** başlık (3-120), açıklama (≤3000), fiyat (0-10.000.000; "14.500,50" biçimi de kabul), kategori, ürün durumu (`sifir | az_kullanilmis | iyi | yipranmis`), 1-8 görsel (**en az 1 zorunlu**).
- **Görsel yükleme:** `GorselYukleyici` bileşeni, dosyaları istemciden doğrudan Vercel Blob'a yükler.
  - Token `/api/yukleme` üzerinden alınır; giriş zorunlu.
  - Tip: `image/jpeg`, `image/png`, `image/webp`. Boyut ≤ 5 MB.
  - Önizleme gösterilir; sürükle-bırak ile sıralanır, kaldırılabilir.
  - Sunucu, formdan gelen her görsel URL'sinin **bizim Blob alanımızdan** (`*.public.blob.vercel-storage.com`) geldiğini doğrular; başka alan adı reddedilir.
  - Görseller `next/image` ile gösterilir (`remotePatterns` ayarlı).
- **Düzenleme:** yalnızca sahibi ve yalnızca `aktif` ilan. Görsel listesi tamamen yenilenir (transaction).
- **Silme:** yalnızca sahibi; işlem geçmişi olan ilan silinemez → "yayından kaldır" önerilir. Silinen ilanın Blob görselleri de silinir.
- **Yayından kaldırma (sahibi):** `aktif → kaldirildi`; bekleyen teklifler otomatik reddedilir ve teklif verenlere `teklif_red` bildirimi gider (transaction). Sahibi istediği zaman tekrar yayınlayabilir.
- **Engelleme (admin):** `aktif → engellendi`; bekleyen teklifler reddedilir, sahibine `ilan_kaldirildi` bildirimi gider. `engellendi` son durumdur: sahibi tekrar yayınlayamaz, düzenleyemez; yalnızca silebilir (işlem geçmişi yoksa).
- **Tekrar yayınlama:** sahibi, yalnızca `kaldirildi → aktif`.
- **Kaldırılmış veya engellenmiş ilan** sahibi ve admin dışında 404'tür.

### 7.3 Arama ve listeleme

- Filtreler: metin (başlık + açıklama, büyük/küçük harf duyarsız, `%` ve `_` kaçışlanır), üniversite (girişliyse varsayılan kendi kampüsü, "tümü" seçilebilir), kategori (ana kategori seçilince alt kategoriler dahil), min/max fiyat, sıralama (en yeni, fiyat artan, fiyat azalan).
- **Sayfalama:** sayfa başı 24 ilan; `?sayfa=N`; toplam sonuç sayısı ve sayfa bağlantıları. Filtreler URL'de durur (paylaşılabilir).
- Askıdaki kullanıcıların ilanları listelenmez.

### 7.4 Favori

- Giriş yapmış kullanıcı kendi ilanı dışındaki ilanları favoriler/çıkarır (aç/kapat).
- Hesabım → Favorilerim, eklenme sırasına göre. Satılan/kaldırılan favori rozetle gösterilir.

### 7.5 Teklif

- Alıcı yalnızca **aktif** ilana teklif verir; tutar > 0; isteğe bağlı mesaj (≤500).
- Aynı ilanda aynı anda yalnızca 1 bekleyen teklif; reddedilen veya geri çekilen sonrası yeniden teklif verilebilir.
- **Hız sınırı:** kullanıcı başına saatte 20 teklif.
- Teklif verilince satıcıya `yeni_teklif` bildirimi gider.
- **Geri çekme:** alıcı, yalnızca bekleyen teklif.
- **Reddetme:** satıcı, yalnızca kendi ilanındaki bekleyen teklif → alıcıya `teklif_red` bildirimi.
- **Kabul:** satıcı, buluşma noktası (kendi kampüsünden) ve gelecekte bir buluşma zamanı seçer → `teklif_kabul_et` DB fonksiyonu → kabul edilen alıcıya `teklif_kabul`, otomatik reddedilenlere `teklif_red` bildirimi. Hepsi tek transaction'da.
- **Eşzamanlılık:** aynı ilanda iki farklı teklif aynı anda kabul edilmeye çalışılırsa yalnızca biri başarılı olur, diğeri 409 alır (entegrasyon testiyle kanıtlanır).

### 7.6 İşlem (buluşma ve teslim)

- Rezerve ilanda iki taraf da buluşma bilgisini (nokta, zaman, fiyat) ilan sayfasında ve Hesabım → Alım-satımlarım'da görür. Diğer kullanıcılar sadece "Rezerve" görür.
- **Teslim edildi:** iki taraftan biri → işlem `tamamlandi`, ilan `satildi`; karşı tarafa `islem_tamamlandi` + iki tarafa `degerlendirme_hatirlatma` bildirimi.
- **İptal:** iki taraftan biri → işlem `iptal`, teklif `iptal`, ilan `aktif`; karşı tarafa `islem_iptal`, daha önce reddedilmiş teklif sahiplerine `ilan_tekrar_satista` bildirimi.

### 7.7 Değerlendirme ve profil

- Tamamlanan işlemde her taraf karşı tarafı bir kez 1-5 puan + isteğe bağlı yorumla değerlendirir.
- **Herkese açık profil** `/kullanici/[id]`: ad, üniversite, üyelik tarihi, ortalama puan ve sayısı, tamamlanan satış sayısı, son 10 yorum, aktif ilanlar. E-posta **gösterilmez**. Askıdaki kullanıcının profili 404.
- İlan sayfasındaki satıcı adı profile bağlanır.

### 7.8 Bildirimler

- Üst menüde zil ikonu + okunmamış sayısı (sunucuda hesaplanır, sayfa her yüklendiğinde güncellenir; gerçek zamanlı değil).
- `/bildirimler`: son 50 bildirim; tıklayınca ilgili sayfaya gider ve okundu işaretlenir; "tümünü okundu say".
- Metinler `tur`'a göre arayüzde üretilir (örn. `yeni_teklif` → "**{ilan başlığı}** ilanına {tutar} teklif geldi").

### 7.9 Şikâyet ve moderasyon

- İlan sayfasında ve profil sayfasında "Şikâyet et" (giriş zorunlu): sebep + açıklama. Günde en fazla 10 şikâyet.
- İlan sayfasında admin'e ayrıca doğrudan "İlanı engelle" butonu görünür (şikâyet olmadan da). Admin → Şikâyetler: açık şikâyetler kuyruğu, hedefe bağlantı. Aksiyonlar: "İlanı engelle" (`engellendi`), "Kullanıcıyı askıya al", "Reddet". Her aksiyon şikâyeti kapatır, `inceleyen_id` ve `sonuclanma_tarihi` yazılır.

### 7.10 İstatistikler (ekstra puan)

- `/trendler`: üniversite seçimi; **en çok ilgi gören 10 aktif ilan** (son 7 gün tekil görüntülenme, eşitlikte favori sayısı) ve **üniversite bazında trend ana kategoriler** (son 7 gün, `GROUP BY` üniversite + ana kategori, çubuk grafik).
- Ana sayfada "Kampüste bu hafta popüler" şeridi (ilk 4 ilan).

### 7.11 Admin paneli

- Özet: aktif kullanıcı, satıştaki ilan, bekleyen teklif, tamamlanan satış, toplam hacim, açık şikâyet.
- **Üniversite CRUD:** ad, şehir, e-posta alan adı (`*.edu.tr` biçimi). Kullanıcısı olan üniversite silinemez (FK RESTRICT → anlaşılır mesaj).
- **Kategori CRUD:** ana/alt; ilanı veya alt kategorisi olan silinemez.
- **Buluşma noktası CRUD:** işlemde kullanılmış nokta silinince işlemdeki referans `NULL` olur (mevcut FK davranışı); arayüz bunu uyarır.
- **Kullanıcılar:** arama, askıya al/aktifleştir (adminler askıya alınamaz).
- **Şikâyetler:** 7.9.

---

## 8. REST API sözleşmesi

**Genel kurallar**

- Taban yol `/api`. JSON gövde, `Content-Type: application/json`.
- Kimlik doğrulama: oturum çerezi (`POST /api/auth/giris` çerezi set eder; Postman çerezi otomatik saklar).
- **Durum kodları:** 200 OK · 201 Created (+ `Location` başlığı) · 204 No Content · 400 doğrulama · 401 oturum yok · 403 yetki yok · 404 bulunamadı · 409 iş kuralı/çakışma · 429 hız sınırı · 500.
- **Hata gövdesi:** `{ "hata": { "kod": "CAKISMA", "mesaj": "Bu ilanda zaten kabul edilmiş bir teklif var.", "alanlar": { "tutar": "..." } } }`
- **Liste gövdesi:** `{ "veri": [...], "sayfa": 1, "sayfaBoyutu": 24, "toplam": 137 }`
- **CSRF:** değiştiren her istekte (POST/PUT/PATCH/DELETE) `Origin` başlığı sitenin kendi adresi değilse 403. Postman'den gelen isteklerde `Origin` yoksa izin verilir; sameSite=lax çerez zaten başka sitelerden POST'ta gönderilmez.

| Metot | Yol | Yetki | Başarı | Not |
|---|---|---|---|---|
| POST | `/api/auth/kayit` | misafir | 201 | çerez set eder |
| POST | `/api/auth/giris` | misafir | 200 | çerez set eder; 429 olabilir |
| POST | `/api/auth/cikis` | giriş | 204 | |
| POST | `/api/auth/tum-oturumlari-kapat` | giriş | 204 | |
| GET | `/api/auth/ben` | giriş | 200 | aktif kullanıcı |
| GET | `/api/ilanlar` | herkes | 200 | `q, uni, kategori, min, max, sirala, sayfa` |
| POST | `/api/ilanlar` | öğrenci | 201 | |
| GET | `/api/ilanlar/{id}` | herkes | 200 | kaldırılmışsa sahibi/admin dışında 404 |
| PATCH | `/api/ilanlar/{id}` | sahibi | 200 | sadece `aktif` iken |
| DELETE | `/api/ilanlar/{id}` | sahibi | 204 | işlem geçmişi varsa 409 |
| POST | `/api/ilanlar/{id}/kaldir` | sahibi | 200 | `aktif → kaldirildi` |
| POST | `/api/admin/ilanlar/{id}/engelle` | admin | 200 | `aktif → engellendi` |
| POST | `/api/ilanlar/{id}/yayinla` | sahibi | 200 | |
| PUT | `/api/ilanlar/{id}/favori` | öğrenci | 204 | idempotent |
| DELETE | `/api/ilanlar/{id}/favori` | öğrenci | 204 | idempotent |
| GET | `/api/ilanlar/{id}/teklifler` | sahibi | 200 | |
| POST | `/api/ilanlar/{id}/teklifler` | öğrenci (sahibi değil) | 201 | |
| POST | `/api/teklifler/{id}/kabul` | ilan sahibi | 200 | gövde: `bulusmaNoktasiId, bulusmaZamani`; cevap: oluşan işlem |
| POST | `/api/teklifler/{id}/reddet` | ilan sahibi | 200 | |
| POST | `/api/teklifler/{id}/geri-cek` | teklif sahibi | 200 | |
| POST | `/api/islemler/{id}/tamamla` | taraflar | 200 | |
| POST | `/api/islemler/{id}/iptal` | taraflar | 200 | |
| POST | `/api/islemler/{id}/degerlendirme` | taraflar | 201 | |
| GET | `/api/ben/ilanlar` · `/teklifler` · `/islemler` · `/favoriler` · `/bildirimler` | giriş | 200 | |
| POST | `/api/ben/bildirimler/okundu` | giriş | 204 | gövde: `{ ids?: number[] }` (boşsa hepsi) |
| GET | `/api/kullanicilar/{id}` | herkes | 200 | herkese açık profil |
| POST | `/api/sikayetler` | öğrenci | 201 | |
| GET | `/api/universiteler` · `/api/kategoriler` · `/api/universiteler/{id}/bulusma-noktalari` | herkes | 200 | |
| GET | `/api/istatistik/populer` · `/api/istatistik/trend-kategoriler` | herkes | 200 | `uni, gun` |
| POST | `/api/yukleme` | öğrenci | 200 | Vercel Blob istemci yükleme token'ı |
| POST/PATCH/DELETE | `/api/admin/universiteler[/{id}]` | admin | 201/200/204 | |
| POST/PATCH/DELETE | `/api/admin/kategoriler[/{id}]` | admin | 201/200/204 | |
| POST/PATCH/DELETE | `/api/admin/bulusma-noktalari[/{id}]` | admin | 201/200/204 | |
| GET | `/api/admin/kullanicilar` | admin | 200 | |
| PATCH | `/api/admin/kullanicilar/{id}` | admin | 200 | `{ aktifMi }` |
| GET | `/api/admin/sikayetler` | admin | 200 | `durum` filtresi |
| PATCH | `/api/admin/sikayetler/{id}` | admin | 200 | `{ aksiyon: "ilani_engelle" | "kullaniciyi_askiya_al" | "reddet" }` |
| GET | `/api/admin/ozet` | admin | 200 | |

**Postman koleksiyonu** (`docs/api/`): klasörler (Auth, İlan, Teklif, İşlem, Ben, Admin, İstatistik); `{{taban}}` değişkeni; her istekte durum kodunu ve gövde şeklini doğrulayan `pm.test` betikleri. Ana senaryo sırası: kayıt → giriş → ilan oluştur → (2. kullanıcı) teklif → (satıcı) kabul → tamamla → değerlendir. Hata senaryoları: kendi ilanına teklif (409), başkasının ilanını PATCH (403), giriş yapmadan POST (401), geçersiz fiyat (400).

---

## 9. Güvenlik

### 9.1 Kontrol listesi

| Tehdit | Önlem | Kanıt (sunumda gösterilecek) |
|---|---|---|
| SQL Injection | Tüm sorgular Drizzle sorgu oluşturucu veya parametreli `sql` şablonu. String birleştirmeyle SQL **yasak** (ESLint kuralı + kod incelemesi). | `' OR 1=1 --` aramasında 0 sonuç; `db/03` bölüm 8 |
| XSS | React otomatik escape. `dangerouslySetInnerHTML` **yasak**. Görseller yalnızca kendi Blob alanımızdan. Güvenlik başlıkları (9.3). | Başlığa `<script>` yazılmış ilan düz metin görünüyor |
| Şifre sızıntısı | bcrypt 10 tur; DB CHECK düz metni reddeder; şifre asla loglanmaz ve API cevabına girmez | `db/03` bölüm 7.13 |
| Oturum çalma | httpOnly + secure + sameSite; DB'de sadece token hash'i; iptal edilebilir; askıya almada tüm oturumlar silinir | "Tüm cihazlardan çık" demosu |
| CSRF | sameSite=lax; Server Actions'ın yerleşik Origin kontrolü; API'de Origin kontrolü | |
| Yetki aşımı (IDOR) | Servis katmanında sahiplik/rol kontrolü + depoda `WHERE sahip = aktor` | API testleri: başkasının ilanına PATCH → 403 |
| Kaba kuvvet | `hiz_siniri` tablosu | 6. yanlış girişte 429 |
| Kullanıcı numaralandırma | Giriş hatası tek mesaj; sahte bcrypt karşılaştırması | |
| Open redirect | `sonra` parametresi sadece `/` ile başlayan ve `//` ile başlamayan yollar | |
| Dosya yükleme | Tip ve boyut sınırı, token yalnızca giriş yapmış kullanıcıya, URL alan adı doğrulaması | |
| Gizli bilgi | `.env.local` git'e girmez; `SESSION_SECRET` yok (artık DB oturumu), Blob ve DB anahtarları yalnızca Vercel ortam değişkeninde | |

### 9.2 Oturum akışı

```
giriş başarılı → token = randomBytes(32).base64url
              → INSERT oturum(kullanici_id, token_hash = sha256(token), son_kullanma = now()+30g, kullanici_araci)
              → Set-Cookie: oturum=token; HttpOnly; SameSite=Lax; Secure(canlı); Path=/; Max-Age=30g
her istek     → çerez varsa: SELECT ... FROM oturum JOIN kullanici WHERE token_hash = sha256(çerez)
                AND son_kullanma > now() AND kullanici.aktif_mi
              → bulunamazsa misafir (çerez silinir)
              → son_kullanma - now() < 7g ise son_kullanma = now()+30g
middleware    → sadece çerez VAR MI kontrolü (Edge'de DB yok); asıl doğrulama sunucuda
```

Süresi dolmuş oturumlar: her başarılı girişte o kullanıcının süresi dolmuş satırları silinir. Ayrıca `db:temizlik` scripti var.

### 9.3 HTTP güvenlik başlıkları (`next.config.ts` → `headers()`)

`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https://*.public.blob.vercel-storage.com; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.vercel-storage.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`. Geliştirme ortamında `script-src`'ye `'unsafe-eval'` eklenir (Next.js dev sunucusu gerektirir).

---

## 10. Test stratejisi

**Hedef:** Her kabul ölçütü (Bölüm 7) en az bir testle korunur. CI kırmızıyken birleştirme yapılmaz.

| Tür | Araç | Kapsam | Veritabanı |
|---|---|---|---|
| Birim | Vitest | zod şemaları (fiyat ayrıştırma, şifre kuralları, tarih), `pgHatasiCevir`, `format.ts`, hız sınırı hesapları | Yok |
| Entegrasyon | Vitest | Her servis fonksiyonu: başarı + her yetki/kural hatası. **Eşzamanlı kabul testi** (`Promise.all` ile iki kabul → biri 409). Bildirimlerin doğru kişilere üretildiği | `kampus_test` veritabanı; her test dosyası başında migration + demo seed; her test transaction içinde ve sonunda ROLLBACK |
| API | Vitest | Route handler'lar doğrudan çağrılır (`Request` nesnesi); her uç için başarı kodu + 400/401/403/404/409 | Aynı test DB |
| Uçtan uca | Playwright | (1) kayıt → ilan (görsel yükleme sahte Blob ile) → teklif → kabul → teslim → değerlendirme; (2) yetki: öğrenci /admin'e giremez, başkasının ilanını düzenleyemez; (3) XSS başlığı düz metin; (4) mobil görünüm ekran görüntüsü | `npm run db:reset` sonrası |
| Manuel | Postman | Koleksiyonun tamamı "Run collection" ile yeşil | Yerel veya canlı |

- Vercel Blob testlerde sahte uygulanır (`server/depolama.ts` arayüzü; testte bellek içi).
- `npm test` = birim + entegrasyon + API. `npm run test:e2e` = Playwright.
- **CI** (`.github/workflows/ci.yml`): `postgres:18` servis konteyneri → `npm ci` → `format:check` → `lint` → `typecheck` → `db:test` (veritabanı kural testleri) → `test` → `build`. Playwright CI'da `main`'e push'ta çalışır.

---

## 11. Deployment

| Bileşen | Hizmet | Ayar |
|---|---|---|
| Uygulama | Vercel (Hobby) | GitHub deposuna bağlı; `main` → production, diğer dallar → preview. Fonksiyon bölgesi `fra1` |
| Veritabanı | Neon (Free) | Bölge `aws-eu-central-1` (Frankfurt). Uygulama **pooled** bağlantı adresini kullanır, migration **direct** adresi kullanır |
| Görseller | Vercel Blob | Proje deposu; `BLOB_READ_WRITE_TOKEN` otomatik eklenir |
| HTTPS | Vercel | Otomatik sertifika; `bedesten.marifetlabs.com` (3 Aralık 2026; eski `kampus-pazarim.vercel.app` yönlendirilir) |

**Ortam değişkenleri** (`.env.example` güncellenir):

```
DATABASE_URL=            # uygulama (Neon pooled / yerel)
DATABASE_URL_DIRECT=     # migration (Neon direct / yerel ile aynı)
DATABASE_SSL=true|false
BLOB_READ_WRITE_TOKEN=   # Vercel Blob
SITE_URL=                # Origin kontrolü ve mutlak bağlantılar (örn. https://bedesten.marifetlabs.com)
```

**İlk yayın adımları:** Neon projesi oluştur → `DATABASE_URL_DIRECT` ile `npm run db:migrate` ve `npm run db:seed:referans` → `npm run admin:olustur -- --eposta admin@siirt.edu.tr` (şifre terminalde sorulur) → Vercel'e içe aktar, ortam değişkenlerini gir → deploy → duman testi: kayıt, ilan, görsel yükleme, teklif, `https://` kilidi.

**Demo ortamı:** Final sunumda temiz ve dolu veri için ayrı bir Neon **branch**'i (`demo`) ve Vercel preview ortamı; `db:seed:demo` sadece orada çalışır.

---

## 12. Uygulama planı: fazlar ve görevler

Her faz ayrı bir git dalında (`faz-1-altyapi` …) yapılır. Faz bitince CI yeşilse `main`'e birleştirilir ve **etiketlenir**. Etiketler hocaya aşama aşama ilerlemeyi göstermek içindir.

> **Güncel sıra (2 Aralık 2026 kararı).** Depo 4 Kasım'da sıfırdan kurulduğu için ortada ORM'e taşınacak ham SQL kodu yoktu.
> Hoca "ham SQL'den ORM'e geçiş" istediğinden sıra şöyle: önce özellikler **parametreli ham SQL** ile yazılır,
> sonra **yalnızca depo katmanı** Drizzle'a taşınır. Servisler, sayfalar ve testler bu geçişte değişmez; Faz 3'ün
> entegrasyon testleri ORM geçişinin karakterizasyon testleri olur. Aşağıdaki eski faz açıklamaları bu sıraya göre okunur.
>
> | Faz | İçerik | Rubrik | Durum |
> |---|---|---|---|
> | 1 | Next.js iskeleti, ham SQL katmanı, hata modeli, Vitest, CI, Vercel ayarı | altyapı | ✅ |
> | 2 | Kimlik: DB oturumu, kayıt/giriş/çıkış, roller, hız sınırı, güvenlik başlıkları; canlı DB için tek tıkla migration iş akışı | Aşama 4 | ✅ |
> | 3 | Pazaryeri (ham SQL): ilan + görsel yükleme, arama/sayfalama, favori, teklif/işlem/değerlendirme, profil, bildirim, şikâyet/engelleme, hesap silme, şifre değiştirme, admin (kullanıcı askıya alınca tüm oturumları silinir), trendler | Aşama 3 | ✅ |
> | 3b | E-posta + öğrenci doğrulaması, şifre sıfırlama, yönetici atama iş akışı | Aşama 4 | ✅ |
> | 4 | ORM geçişi: depolar → Drizzle (4 commit; servisler ve sayfalar değişmedi) | Aşama 5 | ✅ |
> | 5 | REST API tamamlama, Postman koleksiyonu, API testleri | Aşama 5 | ✅ |
> | 6 | Yayın (Vercel + Neon 18 + Blob), PWA → Google Play, final sunum | Aşama 6 | ✅ (Play: v1.1) |

| Etiket | Ne zaman | Rubrik karşılığı |
|---|---|---|
| `asama-4-guvenlik` | Faz 2 sonu | Aşama 4 |
| `asama-3-ham-sql` | Faz 3 sonu — ORM geçişinden **önce**, ham SQL kodun hocaya gösterileceği nokta | Aşama 3 |
| `asama-5-api-orm` | Faz 5 sonu | Aşama 5 |
| `v1.0` | Faz 6 sonu | Aşama 6 |

Eski depodaki etiket önerileri (`94ff6e0`, `97b4c86`) bu depo için geçersizdir.

### Faz 3 kararları (2 Aralık 2026)

- **Migration 0002:** `kullanici_engel` (engel varsa iki yönde teklif verilemez, trigger), `kullanici.silinme_tarihi`
  (hesap silme = anonimleştirme; tamamlanmış alım-satım ve yorumlar "Silinmiş Kullanıcı" olarak kalır), görsel adresi
  `https://` veya `/yuklemeler/`, `/demo/`; arama için `pg_trgm` GIN index'leri; yönetici `kaldirildi → engellendi`
  geçişi (sahibi ilanı kaldırıp sonra yayınlayarak denetimden kaçamasın).
- **Fotoğraf yükleme (§7.2'den sapma):** istemciden doğrudan Blob'a yükleme yerine, fotoğraf tarayıcıda 1600 px'e
  küçültülüp WebP'ye çevrilir ve `POST /api/yukleme` ile sunucudan geçer. Gerekçe: sunucu dosya türünü ilk baytlardan
  doğrulayabiliyor, yeniden kodlama konum (EXIF/GPS) bilgisini siliyor, dosyalar ~200 KB olduğu için 4.5 MB gövde
  sınırına takılmıyor. Sıralama sürükle-bırak yerine erişilebilir "öne/arkaya al" düğmeleriyle.
- **Gizlilik:** herkese açık yerlerde ad "Ayşe Y." biçiminde; e-posta hiçbir kullanıcıya gösterilmez.
- **Güven:** kampüs rozeti "doğrulandı" demez (e-posta sahipliği v1.1'de kodla doğrulanacak), yalnızca alan adını gösterir.
- **Favoriler:** yayından kaldırılan ilan favorilerde görünmez (tekrar yayınlanınca geri gelir); 404'e giden kart olmasın.
- **Play gereksinimleri:** `/hesap-silme` (web'den yol gösterir), Hesabım → Ayarlar → Hesabı sil, engelleme, şikâyet,
  `/gizlilik`, `/kullanim-kosullari`. Hukuki metinler yayından önce bir uzmana okutulmalı.

### Faz 3b — E-posta ve öğrenci doğrulaması (2 Aralık 2026 kararı; v1.1'den öne alındı)

- Sorun: kayıt yalnızca alan adına bakıyordu (başkasının okul adresiyle hesap açılabiliyordu) ve öğrencilerin çoğu okul
  mailini günlük kullanmıyor.
- Karar: giriş adresi serbest (Gmail olabilir) ve kodla doğrulanır; okul adresi ayrı alanda (`ogrenci_eposta`) bir kez
  kodla doğrulanır → "Doğrulanmış öğrenci". İlan ve teklif için şart; gezinmek, favori serbest. Okul adresiyle kayıt
  olunduysa tek kod ikisini doğrular. Doğrulanmış okul adresiyle de giriş yapılabilir. Bir okul adresi tek hesap.
  (5 Aralık: "ilan ve teklif için şart" kuralı Faz 3c ile gevşetildi.)
- Migration 0003: alan adı kuralı (K1) `ogrenci_eposta`'ya taşındı; `dogrulama_kodu` (özet saklanır, 15 dk, 5 deneme,
  yalnızca son kod geçerli). Şifre sıfırlama aynı altyapıyla (kayıtlı/kayıtsız adres aynı cevap).
- Gönderim: Resend HTTP API; yerelde konsol, testte bellek.
- Admin hesabı kişisel/şirket adresiyle açılır (mezuniyette okul maili kapanabilir); yönetici için öğrenci doğrulaması
  yalnızca kendisi ilan/teklif verecekse gerekir.

### Faz 3c — Açılış döneminde okul e-postası şart değil (5 Aralık 2026 kararı, Faz 3b'yi gevşetir)

- Sorun: Siirt'te açılış yapıldı ama öğrencilerin çoğunun okul e-postası yok ya da şifresini bilmiyor; ilan çıkmıyor,
  uygulama boş kalıyor.
- Karar: ilan ve teklif için **e-postası kodla doğrulanmış hesap** yeter (giriş adresi ya da okul adresi). Öğrenci
  doğrulaması isteğe bağlı: yapan "Doğrulanmış öğrenci" rozeti alır, yapmayanın ilanında "Öğrenci rozeti yok" yazar.
  Alıcı kimin öğrenci olduğunu görür.
- Kapı tek yerde: `hesapDogrulanmisGerekli` (servis) ve `islemYapabilir` (arayüz), `src/server/servisler/dogrulama.ts`.
  Veritabanı şeması değişmedi.
- Sonra (kullanıcı çoğalınca): kuralı yeniden sıkılaştırmak ya da gelir modeline bağlamak (ör. okul e-postalı hesap
  ücretsiz sınırsız, kişisel e-postalı hesap için ilan sınırı / ücretli öne çıkarma). Ayrı karar, ayrı PR.

### Faz 3d — Etiketli örnek içerik (12 Aralık 2026 kararı)

- Sorun: canlı site boş; reklam ve sunum sırasında ziyaretçi ne tür bir yer olduğunu göremiyor.
- Karar: sahte kullanıcı ve sahte alışveriş **yok**. Bunun yerine her yerde **"Örnek ilan / Örnek hesap"** etiketli,
  açıkça örnek olduğu yazan içerik (20 hesap, 25 ilan, Siirt). Görseller çizimdir, köşesinde "Örnek görsel" yazar.
- Kurallar (veritabanında, `0005_ornek_icerik.sql`): örnek hesap yalnızca öğrenci rolünde ve oturum açamaz; örnek ilana
  teklif verilemez, örnek hesap teklif veremez, dolayısıyla alım-satım, puan ve yorum oluşamaz.
- Arayüz: kartta "Örnek ilan" etiketi, ilan ve profil sayfasında açıklama kutusu, teklif/favori/şikâyet kapalı.
  Gerçek ilanlar her sıralamada örneklerin önünde.
- Sayılar: açılış şeridi ("X öğrenci katıldı"), yönetim özeti ve kampüs istatistikleri örnekleri saymaz.
- Yükleme: Actions → "Veritabanını güncelle" → `ornek` işaretli (tekrar çalıştırılırsa bir şey yapmaz).
  Kaldırma: Yönetim → Özet → "Örnek içeriği kaldır" (`fn_ornek_icerigi_kaldir`).
- 0006 (aynı gün): örnek hesaplar **birbirlerinin** örnek ilanlarına teklif verebilir; bir kısmı kabul edilir
  (rezerve), bir kısmı teslim edilip karşılıklı değerlendirilir (satıldı) — `seed/ornek_hareket.sql`, gerçek akıştaki
  veritabanı fonksiyonlarıyla. Gerçek ile örnek arasında teklif hâlâ yok (iki yönde de veritabanı engeller).
  Yönetim özetinde her kartta büyük sayı gerçek, altında pembe "+N örnek" satırı; örnek satış hacmi gerçek hacme
  karışmaz.

### Faz 4 kararları (3 Aralık 2026)

- **Şema kaynağı migration'lardır.** `src/server/db/sema.ts` elle yazılmış Drizzle karşılığıdır; `drizzle-kit`
  kullanılmaz (bağımlılığındaki esbuild açığı + migration'lar zaten SQL). `tests/entegrasyon/sema.test.ts` tabloları,
  kolon türlerini, CHECK/UNIQUE/FK/index adlarını ve görünümleri veritabanıyla karşılaştırır; biri unutulursa test düşer.
- Depolar sorgu oluşturucuyla yazıldı; pencere fonksiyonu, `FILTER`, `DISTINCT ON`, `FOR UPDATE OF`, korelasyonlu alt
  sorgu gibi yerlerde Drizzle'ın parametreli `sql` şablonu (tablo/kolon referanslarıyla) kullanıldı. Durum makinesi
  fonksiyonları ``sql`SELECT teklif_kabul_et(${…})` `` ile çağrılır.
- Depo fonksiyonlarının adları ve dönüş şekilleri aynı kaldı; tek değişiklik bigserial kimliklerin (oturum, doğrulama
  kodu, bildirim) artık metin değil sayı dönmesi.
- ESLint: `pg` yalnızca `src/server/db/index.ts`'de; `sql.raw` ve `.query(` yasak; sayfalar depo/DB'yi yalnızca tip
  olarak içe aktarabilir (`kayit` sayfası artık servisten okuyor).
- Drizzle hataları `DrizzleQueryError` içine sarar (mesajında parametreler var): `pgHatasi()` cause zincirinde asıl
  PostgreSQL hatasını bulur; loglara parametre yazılmaz.

### Faz 5 kararları (3 Aralık 2026)

- Uçlar `uc()` sarmalayıcısıyla yazılır (`src/server/api-yardimci.ts`): CSRF (Origin) → oturum → servis → JSON; hata
  §8 biçiminde. Oturum çerezi `next/headers` yerine `Request`'ten okunur: uçlar testte Next.js sunucusu olmadan çağrılır.
- Cevap alanları `camelCase` (depo satırları tek yerde dönüştürülür), para metin, tarih ISO.
- §8'e eklenenler: doğrulama ve şifre sıfırlama uçları (ilan/teklif doğrulanmış öğrenci istediği için API'den de
  yapılabilmeli), `GET /api/islemler/{id}`, `POST /api/ben/sifre`, `DELETE /api/ben` (Play: uygulama içinden hesap
  silme), `PUT/DELETE /api/kullanicilar/{id}/engel`, yönetim listeleri için `GET`.
- `PATCH /api/ilanlar/{id}` gerçek kısmi güncelleme: gönderilmeyen alanlar korunur (`ilanKismenDuzenle`).
- Teklif kabulü 201 + `Location: /api/islemler/{id}` (yeni alım-satım kaydı oluşur). §8'deki 200'den bilinçli sapma.
- `POST /api/yukleme` istemci token'ı değil, dosyanın kendisini alır (Faz 3 kararı).
- Postman koleksiyonu yerel demo verisiyle çalışır; `npm run api:postman` (newman) komut satırından koşar.

### Faz 6 kararları (3 Aralık 2026)

- Yükleniyor iskeletleri (`loading.tsx`: ana sayfa — `(ana)` grubunda ki diğer sayfaları sarmasın —, hesabım, bildirimler, trendler) ve kök düzen çökse bile görünen
  `global-error.tsx`. **404 dönebilen sayfalarda (ilan, profil, yönetim) `loading.tsx` yok:** yükleniyor sınırı akışı
  başlatınca HTTP durumu 200 olarak gönderilir ve sonradan `notFound()` gerçek 404 üretemez (e2e testi yakaladı).
- ER diyagramı elle çizilmez: `scripts/er-diyagrami.mjs` veritabanından Mermaid üretir, `npm run docs:er:png` PNG'ye çevirir.
- Index ölçümü `db/sunum/explain_demo.sql`: transaction içinde 50.000 ilan, `EXPLAIN ANALYZE`, `ROLLBACK`
  (`npm run db:explain`, yalnızca yerel). Sonuçlar `docs/performans.md`.
- Lighthouse (yerel production build, mobil): erişilebilirlik 98-100, en iyi uygulamalar 100, SEO 91-100,
  performans 81-88 (bulut makinesinde yavaşlatılmış CPU ile; canlıda ayrıca ölçülecek). Logo bağlantısının
  erişilebilir adı ve ilan kartı başlık sırası düzeltildi.
- `docs/veritabani-tasarimi.md`: 17 tablo, 3NF "yazılmayan bilgi" tablosu, veritabanı kuralları. Aşama 1-2 teslimi
  (5 Kasım raporu, PDF) `docs/asama-1-2/` altında arşivlendi; raporun anlattığı şema `db/migrations/0001_sema.sql`.

### Marka kararı: Bedesten (3 Aralık 2026)

- Ürün adı **Bedesten** (Osmanlı kapalı çarşısı). Ders projesinin adı "Kampüs Pazarım" olarak kalır; depo, paket ve
  belgelerdeki geçmiş adlar değişmez. "Arasta" elendi: aynı kategoride aynı adla bir uygulama var.
- Maskot: mezuniyet kepi takmış, gülen fiyat etiketi ("öğrenciden öğrenciye satış"). Yazı logosu Fredoka 700, küçük harf.
- Ana slogan: "kampüsün ikinci el çarşısı". Kampanya cümleleri: "Öğrenciden öğrenciye, elden ele", "Eşyan yeni sahibini
  bekliyor", "Yurttan çıkıyor musun? Taşıma, sat", "Pazarlık serbest, kargo yok".
- Renk: marka enerjik, site sakin. Fosfor yeşili (#C8F53B) ana düğmelerde ve her zaman koyu yazıyla; açık zeminde yeşil
  yazı yok. Pembe (#FF4FA3) yalnızca küçük vurgular; mürekkep (#17141F) koyu zeminler. Ayrıntı `src/app/globals.css`.
- Marka dosyaları `docs/marka/` (maskot, simge, 512 px uygulama simgesi); paylaşım görseli `src/app/opengraph-image.png`.
- Amaç: 17 Aralık'a kadar gerçek kullanıcı. Hocaya canlı veriyle demo.

### Faz 0 — 5 Kasım sunumu (Aşama 1-2) · KOD DEĞİŞMEZ

✅ 5 Kasım 2026'da sunuldu; teslim edilen rapor `docs/asama-1-2/Proje_Raporu_1.pdf`. `asama-3-ham-sql` etiketi
3 Aralık'ta oluşturuldu (ORM geçişinden hemen önceki `main`).

### Faz 1 — Altyapı ve test temeli

1. `git config core.fileMode false`; `.gitattributes` mevcut.
2. Prettier ekle (`.prettierrc`: `printWidth 120`, çift tırnak, noktalı virgül). Tüm kodu bir kez biçimlendir; **ayrı commit**.
3. Vitest kur; `tests/birim`, `tests/entegrasyon`, `tests/api` klasörleri; `vitest.config.ts` (alias `@/`).
4. Test veritabanı: `DATABASE_URL_TEST`; `tests/kurulum.ts` şemayı ve demo verisini yükler.
5. **Karakterizasyon testleri:** mevcut davranışı ORM geçişinden önce kilitleyen entegrasyon testleri: ilan listeleme filtreleri, teklif ver/kabul/ret, işlem tamamla/iptal, değerlendirme, favori, admin CRUD. Bu testler Faz 2'de değişmeden geçmelidir.
6. GitHub Actions CI.
7. GitHub'da **özel** depo oluştur, push et.

**Bitti sayılır:** `npm test` yeşil, CI yeşil, depo GitHub'da.

### Faz 2 — Katmanlı mimari ve ORM geçişi (Aşama 5'in ORM kısmı)

1. Drizzle kur; `drizzle.config.ts` (`schema: src/server/db/schema.ts`, `out: db/migrations`, `dbCredentials.url: DATABASE_URL_DIRECT`).
2. `drizzle-kit pull` → `schema.ts`'i temizle: tablo/kolon isimleri aynen; `relations.ts`; CHECK ve kısmi index'ler şemada tanımlı.
3. `0000_baseline.sql` taban migration'ı (6.3).
4. `src/server/` yapısını kur (5.3): `hatalar.ts`, `auth/aktor.ts`, `dogrulama/`.
5. **Depoları Drizzle ile yaz**; her biri eski `src/lib/veri/*.ts` dosyasının karşılığı. DB fonksiyonları `db.execute(sql\`SELECT teklif_kabul_et(${teklifId}, ${aktor.id}, ...)\`)` ile çağrılır.
6. **Servisleri yaz**; yetki ve iş kuralı buraya.
7. Server action'ları servisleri çağıracak şekilde incelt.
8. Eski `src/lib/veri/` ve `src/lib/db.ts`'i sil. **Commit mesajı:** "ORM geçişi: ham SQL veri katmanı Drizzle'a taşındı".
9. Karakterizasyon testleri değişmeden yeşil.

**Bitti sayılır:** Kodda `pool.query(` kalmadı. Tüm sorgular Drizzle veya parametreli `sql` şablonu. Testler ve CI yeşil.

### Faz 3 — Şema v2 ve güvenlik sertleştirme (Aşama 4)

1. `schema.ts`'e v2 tabloları (6.2) → `drizzle-kit generate --custom` → trigger/kısmi unique elle eklenir → `0001_v2_...sql`.
2. DB oturumuna geçiş (9.2): `server/auth/oturum.ts`; `jose` paketini ve `SESSION_SECRET`'i kaldır; middleware'i "çerez var mı" kontrolüne indir.
3. "Oturumlarım" sekmesi + "tüm cihazlardan çık"; askıya almada oturumları sil.
4. `hiz-siniri.ts` + giriş/kayıt/teklif/ilan/şikâyet sınırları.
5. Güvenlik başlıkları (9.3).
6. Görüntülenme tekilleştirme (`ziyaretci_id` çerezi + 30 dk kuralı).
7. ER diyagramını v2 ile güncelle (v1'i sakla). `docs/veritabani-tasarimi.md`'ye "Şema v2" bölümü ekle (yeni tabloların 3NF gerekçesi).
8. Testler: oturum iptali, hız sınırı (6. deneme 429), güvenlik başlıkları mevcut.

**Bitti sayılır:** 9.1'deki her satırın kanıtı test veya demo ile gösterilebiliyor.

### Faz 4 — Ürün özellikleri v1.0

1. Görsel yükleme (7.2): `/api/yukleme`, `GorselYukleyici`, `next/image`, URL alan adı doğrulaması, silmede Blob temizliği. URL textarea kaldırılır. Demo seed görselleri Blob'a yüklenmez; seed'deki dış URL'ler yalnızca demo verisi için `remotePatterns`'e eklenir.
2. Sayfalama (7.3).
3. Herkese açık profil (7.7).
4. Bildirimler (7.8): servislerde üretim noktaları (7.5, 7.6, 7.2), zil, `/bildirimler`.
5. Şikâyet + admin şikâyet kuyruğu (7.9).
6. Admin üniversite CRUD ve özet paneline açık şikâyet sayısı (7.11).
7. Ana sayfada "bu hafta popüler" şeridi (7.10).
8. Her madde için entegrasyon testi; e2e senaryosu güncellenir.

### Faz 5 — REST API tamamlama (Aşama 5'in API kısmı)

1. `server/api-yardimci.ts`: `jsonCevap`, `hataCevabi(UygulamaHatasi → HTTP)`, `govdeOku(zod)`, `originKontrol`.
2. Bölüm 8'deki **tüm** uçlar. Her route handler ≤ 15 satır, servis çağırır.
3. API testleri: her uç için başarı + ilgili hata kodları.
4. Postman koleksiyonu + test betikleri; `docs/api/README.md` (nasıl çalıştırılır, ekran görüntüsü).
5. README'ye API bölümü.

**Bitti sayılır:** Postman "Run collection" tamamen yeşil; API testleri CI'da yeşil.

### Faz 6 — Yayın, kalite ve final sunum (Aşama 6)

1. Bölüm 11'deki deployment; `scripts/admin-olustur.mjs`; `seed/referans.sql`.
2. Canlıda duman testi; Lighthouse (performans ve erişilebilirlik ≥ 90 hedef).
3. 404/500 sayfaları, boş durumlar, yükleniyor durumları (`loading.tsx`), mobil kontrol (390 px).
4. README son hali: canlı adres, ekran görüntüleri, mimari özeti, kurulum, test komutları, API.
5. `docs/SUNUM.md` (Bölüm 16) + prova.
6. Etiket `v1.0`.

---

## 13. Hoca gereksinimleri izlenebilirlik matrisi

### 13.1 Rubrik (100 puan)

| Aşama · Kriter | Puan | Nerede | Nasıl gösterilir |
|---|:-:|---|---|
| **1** Konu netliği ve özgünlüğü | 2 | `docs/asama-1-2/Proje_Raporu_1.pdf` §2-3, bu belge §1 | Rakip tablosu |
| **1** Kapsam gerçekçi ve ölçülebilir | 2 | `docs/asama-1-2/Proje_Raporu_1.pdf` §4, bu belge §7 | Numaralı özellik listesi |
| **1** Yazılı bildirim zamanında | 1 | `docs/` | — |
| **2** ER doğruluğu | 5 | `docs/er-diyagrami.png` (veritabanından üretilir: `npm run docs:er:png`) | Kaz ayağı kardinalite |
| **2** Normalizasyon (3NF) | 4 | `docs/veritabani-tasarimi.md` (+ Aşama 2 teslimi `docs/asama-1-2/Proje_Raporu_1.pdf` §5.5) | "Yazılmayan bilgi" tablosu |
| **2** Şema PostgreSQL'de çalışır | 4 | `db/migrations/*.sql`, `db/testler/*.sql` | Canlı `\dt`, `\d teklif`, kural ihlali demoları (`db/sunum/demo_sorgular.sql`) |
| **2** Tasarım gerekçeleri | 2 | `docs/asama-1-2/Proje_Raporu_1.pdf` §5.7, `docs/veritabani-tasarimi.md` | |
| **3** Tüm ana varlıklar için CRUD | 8 | İlan, teklif, favori, değerlendirme, kategori, üniversite, buluşma noktası, şikâyet | Arayüz demosu |
| **3** Güvenli DB entegrasyonu (parametreli) | 5 | `asama-3-ham-sql` etiketi: `src/lib/veri/*`; sonrası Drizzle | Kod + SQLi denemesi |
| **3** Route/form düzeni, hata yönetimi | 4 | `app/actions`, `AksiyonFormu`, `UygulamaHatasi` | Hatalı form → Türkçe mesaj, değerler korunur |
| **3** Kod organizasyonu | 3 | §5.3 klasör yapısı | Katman şeması |
| **4** Register/login/logout/session | 7 | §7.1, `oturum` tablosu | Giriş → oturum satırı → çıkış → satır silindi |
| **4** Rol bazlı yetkilendirme | 5 | Servis katmanı + middleware | Öğrenci /admin → yönlendirme; API 403 |
| **4** Şifre hashleme | 4 | bcrypt + DB CHECK | DB'de `$2a$10$...`, düz şifre INSERT hatası |
| **4** SQLi ve XSS önlemleri | 4 | §9.1 | Canlı deneme |
| **5** REST uçları doğru metot/durum kodu | 8 | §8 | Postman koşusu |
| **5** Ham SQL → ORM geçişi | 6 | Faz 2 commit'i, `asama-3-ham-sql` ↔ `asama-5-api-orm` farkı | `git diff` özeti, önce/sonra kod |
| **5** Transaction ve index | 3 | `teklif_kabul_et` (FOR UPDATE), `transaction()` (ilan+görsel), kısmi index'ler; `docs/performans.md` | Eşzamanlı kabul testi; `npm run db:explain` |
| **5** Postman veya otomatik test | 3 | Postman koleksiyonu **ve** Vitest API testleri | İkisi de |
| **6** Canlı ortam, HTTPS | 6 | Vercel + Neon | Telefondan canlı adres |
| **6** Sunum netliği, demo akıcılığı | 6 | `docs/SUNUM.md` (hazırlık listesi, akış, soru-cevap, yedek plan) | Prova edilmiş senaryo |
| **6** README, commit geçmişi, klasör yapısı | 4 | README, etiketler, anlamlı commit'ler | `git log --oneline` |
| **6** Soru-cevapta savunma | 4 | `docs/SUNUM.md` soru-cevap + bu belge §5 | |

### 13.2 Ortak asgari şartlar

| # | Şart | Karşılığı |
|---|---|---|
| 1 | ≥5 tablo | v1: 11, v2: 15 |
| 2 | 1:N ve N:N | Çok sayıda 1:N; `favori` N:N; `teklif–islem` 1:1 |
| 3 | ER + 3NF | `docs/` |
| 4 | Register/login/logout | §7.1 |
| 5 | ≥2 rol | öğrenci, admin (+ misafir) |
| 6 | ≥3 varlık tam CRUD | ilan, kategori, üniversite, buluşma noktası (tam); teklif, favori, şikâyet |
| 7 | REST API grubu | §8 |
| 8 | Sunucu doğrulama, hash, yetki, ORM/parametreli, SQLi/XSS | §9 |
| 9 | JOIN + GROUP BY + aggregate (gerçek amaçla) | Listeleme (JOIN); trend kategoriler ve admin özeti (GROUP BY, COUNT, SUM, AVG) |
| 10 | Deployment | §11 |

### 13.3 Proje 15'e özel özellikler

| Şartname maddesi | Karşılığı |
|---|---|
| İlan oluşturma, çoklu görsel, kategori | §7.2 (dosya yükleme, 1-8 görsel, kategori ağacı) |
| Kategori ve fiyat aralığına göre arama/filtreleme | §7.3 |
| Favorilere ekleme | §7.4 |
| Teklif/pazarlık | §7.5 |
| Kabulde "satıldı", diğer teklifler kapanır | §7.5-7.6. Kabulde diğer teklifler kapanır ve ilan listeden düşer (rezerve); teslimde satıldı. Gerekçe: `docs/asama-1-2/Proje_Raporu_1.pdf` §5.7, `docs/veritabani-tasarimi.md` madde 1 |
| Karşılıklı değerlendirme | §7.7 |
| Üniversiteye göre filtreleme | §7.3 |
| Görüntülenme takibi | §6.2 tekilleştirme, §7.10 |
| **Ekstra:** en çok ilgi gören + üniversite bazında trend kategoriler | §7.10 |

### 13.4 Hoca teslim takvimi

| Aşama | Teslim | Durum |
|---|---|---|
| 1-2 | **5 Kasım 2026** (sunum, proje notunun ilk 20 puanı) | Hazır |
| 3 | syllabus'tan yazılacak | Kod hazır (`asama-3-ham-sql`) |
| 4 | syllabus'tan yazılacak | Faz 3 |
| 5 | syllabus'tan yazılacak | Faz 2 + 5 |
| 6 | Final haftası | Faz 6 |

---

## 14. Sonraki sürümler (yol haritası)

v1.0 teslim edildikten sonra. Her madde şemaya **yeni migration** olarak eklenir; v1.0 yapısı bunlara hazırdır (servis katmanı, bildirim altyapısı, migration düzeni).

### v1.1 — Lansman (ilk kampüs, gerçek kullanıcı)

Gerçek kullanıcıya açılmadan **önce zorunlu** olanlar:

| Özellik | Kaynak | Not |
|---|---|---|
| ✅ E-posta doğrulama (6 haneli kod) | Ünipazarı | Resend veya benzeri; `kullanici.eposta_dogrulama_tarihi`. Doğrulanmamış kullanıcı ilan/teklif veremez |
| Şifre sıfırlama | — | Tek kullanımlık, 30 dk geçerli token (hash'i tutulur) |
| KVKK aydınlatma metni, kullanım koşulları, çerez bilgisi | Ünipazarı | Hukuki metinler için uzman görüşü |
| Hesap silme | Ünipazarı | Kişisel veri anonimleştirilir; işlem/değerlendirme geçmişi "Silinmiş kullanıcı" olarak kalır |
| İşlem içi mesajlaşma | Tüm rakipler | **Sadece kabul edilmiş işlemin iki tarafı arasında** (gecikme, yer değişikliği). Genel DM yok; taciz yüzeyini küçültür |
| Kullanıcı engelleme | Ünipazarı | Engellenen kullanıcı teklif veremez, ilanları gizlenir |
| Özel alan adı | — | ✅ `bedesten.marifetlabs.com` (3 Aralık 2026) |
| Hata izleme ve basit analitik | — | Sentry, Vercel Analytics |

**Pazarlama (kod değil):** tek kampüste başla (Siirt). Öğrenci kulüpleri ve WhatsApp grup yöneticileriyle anlaş. İlk 500 kullanıcıyı elle topla. Kampüs elçisi programı.

### v1.2 — Büyüme ve 365 gün kullanım

| Özellik | Kaynak |
|---|---|
| **İlan türü: satış / takas / bağış ("Askıda Eşya")** — bağış ilanında fiyat 0, teklif yerine "istiyorum" talebi | Senin analizin, UniPazar "İyilik Pazarı", KampüsRaf |
| **Askıda: ihtiyaç sahibine ücretsiz** — bağışçı "askıya" koyar; talep edenlerden birini kimliğini göstermeden seçer, öncelik ihtiyaç beyanına göre (Hazım, 3 Aralık 2026) | Hazım |
| **Kampüs iş ve staj ilanları** — yarı zamanlı iş, özel ders, proje yardımı; ayrı ilan türü, "teklif" yerine "başvuru" akışı; işveren doğrulaması gerekir (Hazım, 3 Aralık 2026) | Hazım |
| **Kayıtlı arama ve ilan alarmı** — "MAT101 kitabı gelince haber ver" | Ünipazarı, benim önerim |
| **Ders koduna göre kitap eşleştirme** — ilanlara ders kodu etiketi; "bu dönem aldığım dersler" | Benim önerim |
| **Dönem sonu "yurt boşaltma" modu** — Haziran'da toplu ilan, öne çıkan vitrin | Benim önerim |
| **PWA** — ana ekrana ekleme, push bildirim | Mobil uygulama yerine |
| Gelişmiş arama — `pg_trgm` + Türkçe karakter duyarsız (`unaccent`), yazım hatası toleransı | |
| Fiyat önerisi — kategori ve durumdaki geçmiş satışların medyanı | Veri birikince |

### v2 — Gelir ve genişleme

| Özellik | Not |
|---|---|
| İlan öne çıkarma (ücretli) | Ünipazarı modeli. Ödeme sağlayıcı entegrasyonu (iyzico vb.); bu, ürün parası tutmak değil, hizmet satışıdır |
| Çoklu kampüs ölçekleme | YÖK üniversite listesinin içe aktarılması |
| Hizmet ilanları (özel ders, not) | UniPazar. Ayrı akış ister (saatlik ücret, teklif yerine randevu); ayrı değerlendirilir |
| Ambalajlı yöresel ürün | Senin fikrin; hukuki görüş şartıyla |

---

## 15. Kod standartları ve çalışma kuralları

### 15.1 İsimlendirme

- **Alan (domain) isimleri Türkçe, ASCII:** `ilan`, `teklif`, `bulusmaNoktasi`, `teklifKabulEt`. Tanımlayıcılarda `ç ğ ı ö ş ü` kullanılmaz (mevcut kodla tutarlı). Arayüz metinleri tam Türkçe karakterli.
- **Framework/teknik terimler İngilizce kalır:** `page.tsx`, `route.ts`, `schema.ts`, `middleware`.
- DB kolonları `snake_case`. TypeScript'te Drizzle `casing: "snake_case"` ile `camelCase` alanlar.
- Dosya adları: bileşenler `PascalCase.tsx`, diğerleri `kebab-case.ts` veya mevcut tek kelime Türkçe (`ilan.ts`).

### 15.2 Kod kuralları

- TypeScript `strict`; `any` yasak (`unknown` + daraltma).
- `src/server/**` dosyaları `import "server-only"` ile başlar.
- SQL string birleştirmesi yasak. Ham SQL gerekiyorsa sadece Drizzle `sql` etiketli şablonu.
- `dangerouslySetInnerHTML` yasak.
- Her servis fonksiyonu: `(aktor, girdi) → Promise<Sonuc>`. Hata durumunda `UygulamaHatasi` fırlatır, `null` döndürüp sessiz geçmez.
- Arayüz metinleri ve hata mesajları Türkçe, kullanıcıya hitap eden ("Teklifin satıcıya iletildi.").
- Yorumlar Türkçe ve "neden"i açıklar, "ne"yi değil.
- Hiçbir yerde `console.log` kalmaz (sadece `console.error` beklenmeyen hatalarda).

### 15.3 Git

- Dal: `faz-N-kisa-ad`. `main` her zaman çalışır durumdadır.
- Commit mesajı Türkçe, emir kipinde başlık + gerekirse madde madde gövde. Bir commit = bir mantıksal değişiklik. Biçimlendirme değişiklikleri ayrı commit.
- Faz sonunda CI yeşil → `main`'e birleştir → etiket (Bölüm 12).

### 15.4 Her görevde "bitti" tanımı

1. Kabul ölçütleri (Bölüm 7) karşılanıyor.
2. İlgili testler yazıldı ve yeşil; `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` hatasız.
3. Mobil (390 px) ve masaüstünde elle kontrol edildi.
4. Gerekiyorsa README / bu belge güncellendi.
5. Commit atıldı.

### 15.5 Claude Code için çalışma kuralları

- Bu belgeyi oku; **fazları sırayla** uygula; bir fazı bitirmeden sonrakine geçme.
- Belgeyle çelişen veya belgede olmayan bir karar gerekiyorsa **dur ve sor**; tahmin etme.
- Uygulanmış migration'ları ve `docs/asama-1-2/` arşivini **değiştirme**.
- Mevcut çalışan davranışı bozmadan ilerle: önce test, sonra değişiklik.
- Her faz sonunda: yapılanların özeti, çalıştırılan komutlar ve sonuçları, açık kalan konular.
- Gizli bilgileri (`.env.local`, token'lar) asla commit'leme veya ekrana yazdırma.

---

## 16. Final sunum senaryosu

12-15 dakika, canlı adres üzerinden; yedek olarak yerel kurulum.

| Süre | Bölüm | İçerik |
|---|---|---|
| 0:00 | Problem | WhatsApp grubu kaosu (ekran görüntüsü) → ürün cümlesi |
| 1:00 | Mimari | Katman şeması (§5.1), teknoloji tablosu, ER v2 |
| 3:00 | Canlı demo 1: satıcı | Telefondan HTTPS adres → kayıt (yanlış alan adı hatası) → ilan ver, görsel yükle |
| 5:00 | Canlı demo 2: alıcı | İkinci tarayıcı → ara/filtrele → favori → teklif → satıcıda bildirim zili |
| 6:30 | Canlı demo 3: kabul | Satıcı kabul eder → diğer teklif otomatik reddedildi → buluşma bilgisi → teslim → değerlendirme → profilde puan |
| 8:00 | Güvenlik | `<script>` başlıklı ilan; SQLi araması; öğrenci /admin; 6. yanlış giriş → 429; tüm cihazlardan çık |
| 9:30 | Admin | Şikâyet kuyruğu → ilanı engelle; trendler sayfası (ekstra puan) |
| 10:30 | API ve test | Postman koşusu yeşil; `npm test` çıktısı; eşzamanlı kabul testi |
| 12:00 | Mühendislik | ORM geçişi önce/sonra (`asama-3-ham-sql` ↔ şimdiki depo), commit geçmişi, CI |
| 13:00 | Yol haritası | v1.1 lansman planı, ilk kampüs |
| 13:30 | Soru-cevap | `docs/SUNUM.md` soru-cevap hazırlığı |

---

## 17. Ekler

### 17.1 npm komutları (hedef)

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` / `start` | Production |
| `npm run lint` / `typecheck` / `format` | Kalite |
| `npm test` | Birim + entegrasyon + API testleri |
| `npm run test:e2e` | Playwright |
| `npm run db:migrate` | Migration uygula |
| `npm run db:generate` | Şema değişikliğinden migration üret |
| `npm run db:seed:referans` / `db:seed:demo` | Seed |
| `npm run db:reset` | Yerel: sıfırla + migrate + iki seed |
| `npm run admin:olustur` | Canlıda admin hesabı |

### 17.2 Sözlük

| Terim | Anlam |
|---|---|
| İlan | Satılık ürün kaydı |
| Teklif | Alıcının ilana önerdiği fiyat |
| İşlem | Kabul edilmiş teklifin buluşma ve teslim süreci |
| Rezerve | Teklifi kabul edilmiş, teslim bekleyen ilan |
| Buluşma noktası | Kampüste admin tarafından tanımlanmış teslim yeri |
| Aktör | İsteği yapan kullanıcı (veya misafir) |
| Servis | İş kuralı ve yetki kontrolünü yapan sunucu fonksiyonu |
| Depo | Veritabanı erişim fonksiyonu |

### 17.3 Kaynak belgeler

- `docs/asama-1-2/Proje_Raporu_1.pdf` — Aşama 1-2 teslimi (5 Kasım): kapsam, ER, 3NF, tasarım kararları, örnek sorgular
- `docs/veritabani-tasarimi.md` — güncel şema (17 tablo), 3NF, veritabanı kuralları
- Hocanın şartnamesi: "Dönem Projesi Önerileri ve Değerlendirme Rubriği", Proje 15
- Rakipler: unipazar.com, unipazari.com, kampusx.app, kampusraf.com
