# Bedesten REST API

Web arayüzünün yaptığı her şey `/api` altındaki JSON uçlarıyla da yapılabilir. Uçlar incedir: isteği okur, aynı
**servis katmanını** çağırır (yetki ve iş kuralı orada), cevabı JSON'a çevirir. Yani web formu ile API aynı kurallardan
geçer; biri diğerinin kontrolünü atlayamaz.

## Genel kurallar

| Konu | Kural |
|---|---|
| Gövde | `Content-Type: application/json`. Gövde JSON değilse, bozuksa ya da 64 KB'tan büyükse `400` |
| Kimlik | Oturum çerezi (`oturum`, HttpOnly). `POST /api/auth/giris` ya da `/kayit` çerezi yazar; Postman ve tarayıcı sonraki isteklerde kendisi gönderir |
| Alan adları | İstek ve cevapta `camelCase` (`kategoriId`, `bulusmaZamani`, `satisFiyati`) |
| Para | Metin olarak döner (`"325.50"`): kayan nokta yuvarlama hatası olmasın. İstekte sayı ya da `"1.250,50"` gibi Türkçe yazım kabul edilir |
| Tarih | ISO 8601 (UTC). Buluşma zamanı istekte Türkiye saatiyle `"YYYY-MM-DDTHH:mm"` |
| Tek kayıt | `{ "veri": { … } }` |
| Liste | `{ "veri": [ … ] }`; sayfalı listelerde ayrıca `sayfa`, `sayfaBoyutu`, `toplam` |
| Hata | `{ "hata": { "kod": "CAKISMA", "mesaj": "…", "alanlar": { "tutar": "…" } } }` (`alanlar` yalnızca doğrulama hatasında) |
| CSRF | Değiştiren isteklerde (`POST/PUT/PATCH/DELETE`) `Origin` başlığı varsa sitenin kendisi olmalı, değilse `403`. Postman `Origin` göndermez |
| Hız sınırı | Giriş, kayıt, teklif, yükleme, şikâyet ve kod gönderme sayılır; aşılırsa `429` |

| Durum | Ne zaman | `hata.kod` |
|---|---|---|
| 200 | Başarılı okuma / işlem | |
| 201 | Kayıt oluştu (`Location` başlığıyla) | |
| 204 | Başarılı, gövde yok | |
| 400 | Geçersiz girdi | `DOGRULAMA` |
| 401 | Oturum yok | `OTURUM_YOK` |
| 403 | Yetki yok (başkasının kaydı, öğrenci → yönetim, başka siteden istek) | `YETKI_YOK` |
| 404 | Kayıt yok ya da görmeye yetkin yok (kaldırılmış ilan gibi) | `BULUNAMADI` |
| 409 | İş kuralı çakışması (kendi ilanına teklif, ikinci değerlendirme…) | `CAKISMA` |
| 429 | Çok fazla deneme | `HIZ_SINIRI` |

## Uçlar

**Kimlik ve doğrulama**

| Metot | Yol | Yetki | Başarı | Gövde / not |
|---|---|---|---|---|
| POST | `/api/auth/kayit` | misafir | 201 | `adSoyad, eposta, sifre, universiteId` — çerez yazar, doğrulama kodu e-postaya gider |
| POST | `/api/auth/giris` | misafir | 200 | `eposta, sifre` — çerez yazar |
| POST | `/api/auth/cikis` | giriş | 204 | |
| POST | `/api/auth/tum-oturumlari-kapat` | giriş | 204 | bu cihaz dahil |
| GET | `/api/auth/ben` | giriş | 200 | e-posta ve doğrulama durumu (yalnızca kendisine) |
| GET | `/api/auth/dogrulama` | giriş | 200 | doğrulama durumu |
| POST | `/api/auth/dogrulama/eposta/kod` | giriş | 200 | yeni kod gönderir |
| POST | `/api/auth/dogrulama/eposta` | giriş | 200 | `kod` |
| POST | `/api/auth/dogrulama/ogrenci/kod` | giriş | 200 | `ogrenciEposta` (üniversitenin alan adıyla) |
| POST | `/api/auth/dogrulama/ogrenci` | giriş | 204 | `kod` → "Doğrulanmış öğrenci" |
| POST | `/api/auth/sifre-sifirlama/kod` | misafir | 204 | `eposta` — adres kayıtlı olsun olmasın aynı cevap |
| POST | `/api/auth/sifre-sifirlama` | misafir | 200 | `eposta, kod, yeniSifre, yeniSifreTekrar` — eski oturumlar kapanır |

**İlan, teklif, alım-satım**

| Metot | Yol | Yetki | Başarı | Gövde / not |
|---|---|---|---|---|
| GET | `/api/ilanlar` | herkes | 200 | sorgu: `q, uni (sayı \| tum), kategori, min, max, sirala (yeni \| fiyat_artan \| fiyat_azalan), sayfa` |
| POST | `/api/ilanlar` | e-postası doğrulanmış | 201 | `baslik, aciklama, fiyat, kategoriId, urunDurumu, gorseller[]` |
| GET | `/api/ilanlar/{id}` | herkes | 200 | kaldırılmış/engellenmiş ilan sahibi ve yönetici dışında 404 |
| PATCH | `/api/ilanlar/{id}` | sahibi | 200 | gönderilen alanlar değişir; yalnızca satıştayken |
| DELETE | `/api/ilanlar/{id}` | sahibi | 204 | alım-satım geçmişi varsa 409 |
| POST | `/api/ilanlar/{id}/kaldir` · `/yayinla` | sahibi | 200 | |
| PUT · DELETE | `/api/ilanlar/{id}/favori` | giriş | 204 | idempotent |
| GET | `/api/ilanlar/{id}/teklifler` | ilan sahibi | 200 | |
| POST | `/api/ilanlar/{id}/teklifler` | e-postası doğrulanmış, sahibi değil | 201 | `tutar, mesaj?` |
| POST | `/api/teklifler/{id}/kabul` | ilan sahibi | 201 | `bulusmaNoktasiId, bulusmaZamani` → oluşan alım-satım |
| POST | `/api/teklifler/{id}/reddet` | ilan sahibi | 200 | |
| POST | `/api/teklifler/{id}/geri-cek` | teklifi veren | 200 | |
| GET | `/api/islemler/{id}` | iki taraf | 200 | |
| POST | `/api/islemler/{id}/tamamla` · `/iptal` | iki taraf | 200 | |
| POST | `/api/islemler/{id}/degerlendirme` | iki taraf | 201 | `puan (1-5), yorum?` — her taraf bir kez |
| POST | `/api/yukleme` | giriş | 201 | `multipart/form-data`, alan `dosya` (JPEG/PNG/WebP, ≤ 4 MB) → `{ url }` |

**Ben, profil, şikâyet**

| Metot | Yol | Yetki | Başarı | Not |
|---|---|---|---|---|
| GET | `/api/ben/ilanlar` · `/teklifler` · `/islemler` · `/favoriler` | giriş | 200 | |
| GET | `/api/ben/bildirimler` | giriş | 200 | son 50 + `okunmamis` |
| POST | `/api/ben/bildirimler/okundu` | giriş | 204 | `ids?: number[]` (yoksa hepsi) |
| POST | `/api/ben/sifre` | giriş | 200 | `mevcutSifre, yeniSifre, yeniSifreTekrar` — diğer cihazlar kapanır |
| DELETE | `/api/ben` | giriş | 204 | `sifre, onay: "evet"` — hesap silinir (kişisel veri anonimleşir) |
| GET | `/api/kullanicilar/{id}` | herkes | 200 | herkese açık profil, e-posta yok |
| PUT · DELETE | `/api/kullanicilar/{id}/engel` | giriş | 204 | engelle / kaldır |
| POST | `/api/sikayetler` | giriş | 201 | `ilanId` **ya da** `kullaniciId`, `sebep, aciklama?` |

**Katalog ve istatistik (herkese açık)**

| Metot | Yol | Not |
|---|---|---|
| GET | `/api/universiteler` · `/api/kategoriler` | |
| GET | `/api/universiteler/{id}/bulusma-noktalari` | |
| GET | `/api/istatistik/populer?uni=` · `/api/istatistik/trend-kategoriler?uni=` | son 7 gün |
| GET | `/api/saglik` | uygulama + veritabanı durumu |

**Yönetim (yalnızca admin)**

| Metot | Yol | Başarı | Gövde / not |
|---|---|---|---|
| GET | `/api/admin/ozet` | 200 | |
| GET | `/api/admin/kullanicilar?q=&sayfa=` | 200 | sayfalı |
| PATCH | `/api/admin/kullanicilar/{id}` | 200 | `aktifMi` — askıya alınca tüm oturumları kapanır |
| GET | `/api/admin/sikayetler?durum=acik\|kapali` | 200 | |
| PATCH | `/api/admin/sikayetler/{id}` | 200 | `aksiyon: ilani_engelle \| kullaniciyi_askiya_al \| reddet` |
| POST | `/api/admin/ilanlar/{id}/engelle` | 200 | |
| GET · POST | `/api/admin/universiteler` | 200 · 201 | `ad, sehir, epostaAlanAdi` |
| PATCH · DELETE | `/api/admin/universiteler/{id}` | 200 · 204 | |
| GET · POST | `/api/admin/kategoriler` | 200 · 201 | `ad, ustKategoriId?` |
| PATCH · DELETE | `/api/admin/kategoriler/{id}` | 200 · 204 | `ad` |
| GET · POST | `/api/admin/bulusma-noktalari` | 200 · 201 | `universiteId, ad, aciklama?` |
| PATCH · DELETE | `/api/admin/bulusma-noktalari/{id}` | 200 · 204 | `ad, aciklama?` |

## Postman

`kampus-pazarim.postman_collection.json` dosyasını Postman'e içe aktar (**Import**). 54 istek ve 103 kontrol var.
Her istekte durum kodu ve gövde şekli `pm.test` ile kontrol edilir. Sonraki isteklerin kullandığı kimlikler
(`ilanId`, `teklifId`, `islemId`…) koleksiyon değişkenlerine kendiliğinden yazılır.

| Klasör | İçerik |
|---|---|
| 1 · Auth | kayıt (201 + Location), doğrulama, hatalı giriş (400), girişsiz `ben` (401) |
| 2 · Katalog | üniversite, kategori, buluşma noktası, istatistik, sayfalı arama, SQL Injection denemesi (0 sonuç) |
| 3 · Ana senaryo | satıcı ilan açar → PATCH → kendi ilanına teklif (409) → girişsiz teklif (401) → alıcı başkasının ilanını düzenler (403) → geçersiz tutar (400) → teklif → satıcı kabul eder → teslim → değerlendirme → ikinci değerlendirme (409) |
| 4 · Ben | listelerim, bildirimler, profilde e-posta yok, öğrenci → yönetim (403) |
| 5 · Yönetim | özet, kullanıcı arama, şikâyetler, kategori ekle/düzenle/sil, ilanı olan kategoriyi silme (409) |

**Yerelde çalıştırmak** (demo kullanıcıları yalnızca yerel veritabanında bulunur, canlıya demo verisi konmaz):

```bash
npm run db:reset      # şema + referans + demo verisi
npm run dev
npm run api:postman   # koleksiyonu komut satırından çalıştırır (newman)
```

Canlı adreste denemek için `taban` değişkenini `https://bedesten.marifetlabs.com` yap ve kendi hesaplarınla
`saticiEposta`, `aliciEposta`, `demoSifre` değişkenlerini değiştir. Kayıt saatte sınırlıdır; koleksiyonu kısa sürede
çok kez çalıştırırsan kayıt isteği `429` döner.

## curl örneği

```bash
curl -c c.txt -X POST http://localhost:3000/api/auth/giris \
  -H 'Content-Type: application/json' -d '{"eposta":"ayse.yilmaz@ogr.siirt.edu.tr","sifre":"Demo1234"}'
curl -b c.txt 'http://localhost:3000/api/ilanlar?q=kitap&uni=tum'
```

## Testler

`tests/api/api.test.ts` uçları Next.js sunucusu olmadan, gerçek `Request` nesneleri ve test veritabanıyla çağırır.
Her uç grubu için başarı kodu ile 400, 401, 403, 404 ve 409 durumları denenir (`npm test`).
