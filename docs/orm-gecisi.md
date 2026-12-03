# Ham SQL → Drizzle ORM geçişi (Aşama 5)

Özellikler önce **parametreli ham SQL** ile yazıldı (`asama-3-ham-sql` etiketi). Ardından yalnızca **depo katmanı**
(`src/server/depolar/`) Drizzle ORM'e taşındı. Servisler, sayfalar ve server action'lar bu geçişte değişmedi; geçişten
önce yazılmış 139 entegrasyon testi, davranışın aynı kaldığının kanıtıdır.

## Commit'ler

| Commit | İçerik |
|---|---|
| ORM geçişi 1/4 | Drizzle kuruldu; şema TypeScript'e taşındı (`src/server/db/sema.ts`); şema ↔ veritabanı eşlik testi; geçici köprü (taşınmamış depolar aynı transaction'ı paylaşabilsin diye) |
| ORM geçişi 2/4 | Katalog, kullanıcı, oturum, hız sınırı ve doğrulama depoları |
| ORM geçişi 3/4 | İlan, teklif/işlem/değerlendirme, bildirim ve şikâyet depoları |
| ORM geçişi 4/4 | Köprü silindi; testler ve sağlık ucu Drizzle'a geçti; ESLint katman kuralları; belgeler |

İki hâli yan yana görmek için: `git diff asama-3-ham-sql -- src/server/depolar`

## Önce / sonra

```ts
// Önce (Aşama 3): parametreli ham SQL
await sorgu(
  `UPDATE ilan SET kategori_id = $3, baslik = $4, aciklama = $5, fiyat = $6, urun_durumu = $7
    WHERE id = $1 AND satici_id = $2 AND durum = 'aktif' RETURNING id`,
  [id, saticiId, v.kategoriId, v.baslik, v.aciklama, v.fiyat, v.urunDurumu],
  istemci,
);

// Sonra (Aşama 5): Drizzle sorgu oluşturucu — kolon adları ve türler derleme anında denetlenir
await istemci
  .update(ilan)
  .set(ilanDegerleri(v))
  .where(and(eq(ilan.id, id), eq(ilan.saticiId, saticiId), eq(ilan.durum, "aktif")))
  .returning({ id: ilan.id });
```

```ts
// Önce
await sorgu(`INSERT INTO favori (kullanici_id, ilan_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [kullaniciId, ilanId]);
// Sonra
await vt().insert(favori).values({ kullaniciId, ilanId }).onConflictDoNothing();
```

## Kararlar

- **Şemanın kaynağı migration dosyalarıdır** (`db/migrations/*.sql`): CHECK'ler, trigger'lar, kısmi index'ler ve
  durum makinesi fonksiyonları orada. `sema.ts` onların elle yazılmış TypeScript karşılığıdır. İkisinin ayrışmaması için
  `tests/entegrasyon/sema.test.ts` tabloları, kolon türlerini ve boş olabilirliği, CHECK/UNIQUE adlarını, yabancı
  anahtarları (silme kuralıyla), index'leri ve görünümleri veritabanıyla karşılaştırır.
- **`drizzle-kit` kullanılmadı.** Migration'lar zaten SQL; ayrıca paketin bağımlılığında bilinen bir esbuild açığı var.
- **Sorgu oluşturucunun yetmediği yerler** (pencere fonksiyonu `count(*) OVER ()`, `FILTER`, korelasyonlu alt sorgular,
  `make_interval`): Drizzle'ın `sql` şablonu, tablo ve kolon referanslarıyla. Değerler yine bağlı parametre (`$1`) olur.
  `sql.raw` yasak (ESLint).
- **Durum makinesi** veritabanında kaldı; depo yalnızca çağırır:
  ``sql`SELECT teklif_kabul_et(${teklifId}, ${saticiId}, ${noktaId}, ${zaman})` ``.
- **Kilitler:** `.for("update")` ve `.for("update", { of: tablo })` (hesap silme, şikâyet sonuçlandırma, doğrulama kodu).
- **Hata çevirisi:** Drizzle, sürücü hatasını `DrizzleQueryError` içine sarar ve mesajına sorgu parametrelerini
  ekler. `pgHatasi()` `cause` zincirinden asıl PostgreSQL hatasını (SQLSTATE + kısıt adı) bulur; kullanıcıya
  kısıt adına göre Türkçe mesaj gider, loglara parametre yazılmaz.

## Katman kuralları (ESLint)

| Kural | Neden |
|---|---|
| `pg` yalnızca `src/server/db/index.ts`'de içe aktarılır | Tüm sorgular Drizzle'dan geçsin |
| `sql.raw(...)` ve `.query(...)` yasak | SQL metnine değer gömülemesin (SQL Injection) |
| `src/app` ve `src/components` depo/DB modüllerini yalnızca **tip** olarak içe aktarabilir | Yetki kontrolü servis katmanında; sayfa onu atlayamasın |
