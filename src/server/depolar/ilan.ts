import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";
import type { IlanDurumu, UrunDurumu } from "@/lib/format";

// İlan deposu. Tüm sorgular parametreli ($1, $2 …); kullanıcı girdisi SQL metnine hiç eklenmez.
// Üniversite ilana yazılmaz; satıcının üniversitesinden türetilir (3NF) → JOIN kullanici.

export type IlanKarti = {
  id: number;
  baslik: string;
  fiyat: string; // NUMERIC → pg metin döndürür; kayan nokta hatası olmasın
  urun_durumu: UrunDurumu;
  durum: IlanDurumu;
  olusturma_tarihi: Date;
  kapak_url: string | null;
  universite_adi: string;
  kategori_adi: string;
};

/** Listede gösterilen satır alanları (her listeleme aynı kart bilgisini döndürür) */
const KART_ALANLARI = `
  il.id, il.baslik, il.fiyat, il.urun_durumu, il.durum, il.olusturma_tarihi,
  (SELECT g.url FROM ilan_gorseli g WHERE g.ilan_id = il.id ORDER BY g.sira LIMIT 1) AS kapak_url,
  u.ad AS universite_adi, kt.ad AS kategori_adi`;

const KART_KAYNAGI = `
  FROM ilan il
  JOIN kullanici  s  ON s.id  = il.satici_id
  JOIN universite u  ON u.id  = s.universite_id
  JOIN kategori   kt ON kt.id = il.kategori_id`;

export type Siralama = "yeni" | "fiyat_artan" | "fiyat_azalan";

// Sıralama ifadeleri sabit metinlerdir; kullanıcı yalnızca anahtarı seçer (beyaz liste)
const SIRALAMA_SQL: Record<Siralama, string> = {
  yeni: "il.olusturma_tarihi DESC, il.id DESC",
  fiyat_artan: "il.fiyat ASC, il.id DESC",
  fiyat_azalan: "il.fiyat DESC, il.id DESC",
};

export type AramaFiltresi = {
  aramaKalibi: string | null; // ILIKE kalıbı, servis hazırlar ("%...%")
  universiteId: number | null;
  kategoriId: number | null; // ana kategori seçilirse alt kategoriler de dahil
  minFiyat: number | null;
  maxFiyat: number | null;
  siralama: Siralama;
  izleyenId: number | null; // engellediği / onu engelleyen kullanıcıların ilanları gizlenir
  limit: number;
  offset: number;
};

// Arama koşulu tek yerde: hem sayfa sorgusu hem (gerekirse) sayım sorgusu aynı koşulu kullanır
const ARAMA_KOSULU = `
  il.durum = 'aktif'
  AND s.aktif_mi
  AND ($1::text IS NULL OR il.baslik ILIKE $1 ESCAPE '\\' OR il.aciklama ILIKE $1 ESCAPE '\\')
  AND ($2::int IS NULL OR s.universite_id = $2)
  AND ($3::int IS NULL OR il.kategori_id IN (SELECT id FROM kategori WHERE id = $3 OR ust_kategori_id = $3))
  AND ($4::numeric IS NULL OR il.fiyat >= $4)
  AND ($5::numeric IS NULL OR il.fiyat <= $5)
  AND ($6::int IS NULL OR NOT EXISTS (
        SELECT 1 FROM kullanici_engel e
         WHERE (e.engelleyen_id = $6 AND e.engellenen_id = il.satici_id)
            OR (e.engelleyen_id = il.satici_id AND e.engellenen_id = $6)))`;

export async function ilanAra(f: AramaFiltresi): Promise<{ satirlar: IlanKarti[]; toplam: number }> {
  const parametreler = [f.aramaKalibi, f.universiteId, f.kategoriId, f.minFiyat, f.maxFiyat, f.izleyenId];
  // count(*) OVER (): toplam sonuç sayısı ayrı bir sorgu gerektirmeden aynı sorguda gelir
  const satirlar = await sorgu<IlanKarti & { toplam: number }>(
    `SELECT ${KART_ALANLARI}, count(*) OVER ()::int AS toplam
     ${KART_KAYNAGI}
     WHERE ${ARAMA_KOSULU}
     ORDER BY ${SIRALAMA_SQL[f.siralama]}
     LIMIT $7 OFFSET $8`,
    [...parametreler, f.limit, f.offset],
  );
  if (satirlar.length || f.offset === 0) return { satirlar, toplam: satirlar[0]?.toplam ?? 0 };
  // Son sayfadan ileri gidilmiş: sayfa boş ama sonuç var olabilir; toplamı ayrıca say
  const sayim = await tekSatir<{ toplam: number }>(
    `SELECT count(*)::int AS toplam ${KART_KAYNAGI} WHERE ${ARAMA_KOSULU}`,
    parametreler,
  );
  return { satirlar: [], toplam: sayim?.toplam ?? 0 };
}

export type IlanDetayi = {
  id: number;
  satici_id: number;
  kategori_id: number;
  baslik: string;
  aciklama: string;
  fiyat: string;
  urun_durumu: UrunDurumu;
  durum: IlanDurumu;
  olusturma_tarihi: Date;
  guncelleme_tarihi: Date;
  kategori_adi: string;
  ust_kategori_id: number | null;
  ust_kategori_adi: string | null;
  satici_ad: string;
  satici_aktif: boolean;
  satici_uyelik: Date;
  universite_id: number;
  universite_adi: string;
  eposta_alan_adi: string;
  satici_ogrenci_dogrulandi: boolean;
  ortalama_puan: string | null;
  degerlendirme_sayisi: number;
  tamamlanan_satis: number;
  favori_sayisi: number;
  goruntulenme_sayisi: number;
  gorseller: string[];
};

export function ilanDetayi(id: number, istemci?: Istemci): Promise<IlanDetayi | null> {
  return tekSatir<IlanDetayi>(
    `SELECT il.id, il.satici_id, il.kategori_id, il.baslik, il.aciklama, il.fiyat, il.urun_durumu, il.durum,
            il.olusturma_tarihi, il.guncelleme_tarihi,
            kt.ad AS kategori_adi, kt.ust_kategori_id, ust.ad AS ust_kategori_adi,
            s.ad_soyad AS satici_ad, s.aktif_mi AS satici_aktif, s.olusturma_tarihi AS satici_uyelik,
            u.id AS universite_id, u.ad AS universite_adi, u.eposta_alan_adi,
            s.ogrenci_dogrulama_tarihi IS NOT NULL AS satici_ogrenci_dogrulandi,
            p.ortalama_puan, p.degerlendirme_sayisi::int,
            (SELECT count(*)::int FROM ilan x WHERE x.satici_id = il.satici_id AND x.durum = 'satildi') AS tamamlanan_satis,
            (SELECT count(*)::int FROM favori f WHERE f.ilan_id = il.id) AS favori_sayisi,
            (SELECT count(*)::int FROM ilan_goruntulenme g WHERE g.ilan_id = il.id) AS goruntulenme_sayisi,
            COALESCE((SELECT array_agg(g.url ORDER BY g.sira) FROM ilan_gorseli g WHERE g.ilan_id = il.id), '{}') AS gorseller
       FROM ilan il
       JOIN kullanici  s   ON s.id  = il.satici_id
       JOIN universite u   ON u.id  = s.universite_id
       JOIN kategori   kt  ON kt.id = il.kategori_id
       LEFT JOIN kategori ust ON ust.id = kt.ust_kategori_id
       JOIN v_kullanici_puan p ON p.kullanici_id = s.id
      WHERE il.id = $1`,
    [id],
    istemci,
  );
}

/** Durum ve sahiplik kontrolü için ilan satırını kilitler (aynı ilanda eşzamanlı değişiklik sırayla işlensin) */
export function ilanKilitle(
  id: number,
  istemci: Istemci,
): Promise<{ id: number; satici_id: number; durum: IlanDurumu } | null> {
  return tekSatir(`SELECT id, satici_id, durum FROM ilan WHERE id = $1 FOR UPDATE`, [id], istemci);
}

export type IlanGirdisi = {
  kategoriId: number;
  baslik: string;
  aciklama: string;
  fiyat: number;
  urunDurumu: UrunDurumu;
};

export async function ilanEkle(saticiId: number, v: IlanGirdisi, istemci: Istemci): Promise<number> {
  const s = await tekSatir<{ id: number }>(
    `INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [saticiId, v.kategoriId, v.baslik, v.aciklama, v.fiyat, v.urunDurumu],
    istemci,
  );
  return s!.id;
}

/** Sahiplik ve "aktif" koşulu WHERE içinde: servis kontrol etse bile ikinci savunma hattı */
export async function ilanGuncelle(id: number, saticiId: number, v: IlanGirdisi, istemci: Istemci): Promise<boolean> {
  const s = await sorgu(
    `UPDATE ilan SET kategori_id = $3, baslik = $4, aciklama = $5, fiyat = $6, urun_durumu = $7
      WHERE id = $1 AND satici_id = $2 AND durum = 'aktif'
      RETURNING id`,
    [id, saticiId, v.kategoriId, v.baslik, v.aciklama, v.fiyat, v.urunDurumu],
    istemci,
  );
  return s.length > 0;
}

export async function gorselleriYaz(ilanId: number, urller: string[], istemci: Istemci): Promise<void> {
  // Tek sorguda tüm görseller: unnest ile dizi → satırlar, sıra 1'den başlar
  await sorgu(
    `INSERT INTO ilan_gorseli (ilan_id, url, sira)
     SELECT $1, url, sira::smallint FROM unnest($2::text[]) WITH ORDINALITY AS g(url, sira)`,
    [ilanId, urller],
    istemci,
  );
}

/** İlanın görsellerini siler, silinen adresleri döndürür (dosya deposundan da silinsin diye) */
export async function gorselleriSil(ilanId: number, istemci: Istemci): Promise<string[]> {
  const s = await sorgu<{ url: string }>(
    `DELETE FROM ilan_gorseli WHERE ilan_id = $1 RETURNING url`,
    [ilanId],
    istemci,
  );
  return s.map((r) => r.url);
}

export async function ilanSil(id: number, saticiId: number, istemci: Istemci): Promise<boolean> {
  const s = await sorgu(`DELETE FROM ilan WHERE id = $1 AND satici_id = $2 RETURNING id`, [id, saticiId], istemci);
  return s.length > 0;
}

export async function ilanDurumuYaz(id: number, durum: IlanDurumu, istemci: Istemci): Promise<void> {
  await sorgu(`UPDATE ilan SET durum = $2 WHERE id = $1`, [id, durum], istemci);
}

export async function islemGecmisiVarMi(ilanId: number, istemci?: Istemci): Promise<boolean> {
  return !!(await tekSatir(
    `SELECT 1 FROM islem i JOIN teklif t ON t.id = i.teklif_id WHERE t.ilan_id = $1 LIMIT 1`,
    [ilanId],
    istemci,
  ));
}

export type SaticiIlani = IlanKarti & { bekleyen_teklif: number; favori_sayisi: number; goruntulenme_sayisi: number };

/** Hesabım → İlanlarım: sahibinin tüm ilanları, durum fark etmeksizin */
export function saticininIlanlari(saticiId: number): Promise<SaticiIlani[]> {
  return sorgu<SaticiIlani>(
    `SELECT ${KART_ALANLARI},
            (SELECT count(*)::int FROM teklif t WHERE t.ilan_id = il.id AND t.durum = 'beklemede') AS bekleyen_teklif,
            (SELECT count(*)::int FROM favori f WHERE f.ilan_id = il.id) AS favori_sayisi,
            (SELECT count(*)::int FROM ilan_goruntulenme g WHERE g.ilan_id = il.id) AS goruntulenme_sayisi
     ${KART_KAYNAGI}
     WHERE il.satici_id = $1
     ORDER BY CASE il.durum WHEN 'aktif' THEN 0 WHEN 'rezerve' THEN 1 WHEN 'kaldirildi' THEN 2 ELSE 3 END,
              il.olusturma_tarihi DESC`,
    [saticiId],
  );
}

/** Herkese açık profil: kullanıcının satıştaki ilanları */
export function aktifIlanlari(saticiId: number, limit = 24): Promise<IlanKarti[]> {
  return sorgu<IlanKarti>(
    `SELECT ${KART_ALANLARI} ${KART_KAYNAGI}
      WHERE il.satici_id = $1 AND il.durum = 'aktif'
      ORDER BY il.olusturma_tarihi DESC
      LIMIT $2`,
    [saticiId, limit],
  );
}

/** Görüntülenme (tekilleştirilmiş): aynı kişi aynı ilana 30 dakika içinde ikinci kez sayılmaz */
export async function goruntulenmeYaz(ilanId: number, kullaniciId: number | null, ziyaretciId: string | null) {
  await sorgu(
    `INSERT INTO ilan_goruntulenme (ilan_id, kullanici_id, ziyaretci_id)
     SELECT $1, $2, $3
      WHERE NOT EXISTS (
            SELECT 1 FROM ilan_goruntulenme g
             WHERE g.ilan_id = $1
               AND g.zaman > now() - interval '30 minutes'
               AND (($2::int IS NOT NULL AND g.kullanici_id = $2) OR ($3::uuid IS NOT NULL AND g.ziyaretci_id = $3)))`,
    [ilanId, kullaniciId, ziyaretciId],
  );
}

// ---------------------------------------------------------------- Favori

export async function favoriEkle(kullaniciId: number, ilanId: number): Promise<void> {
  // İdempotent: zaten varsa sessizce geç (iki sekmeden aynı anda basılabilir)
  await sorgu(`INSERT INTO favori (kullanici_id, ilan_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [
    kullaniciId,
    ilanId,
  ]);
}

export async function favoriCikar(kullaniciId: number, ilanId: number): Promise<void> {
  await sorgu(`DELETE FROM favori WHERE kullanici_id = $1 AND ilan_id = $2`, [kullaniciId, ilanId]);
}

export async function favorideMi(kullaniciId: number, ilanId: number): Promise<boolean> {
  return !!(await tekSatir(`SELECT 1 FROM favori WHERE kullanici_id = $1 AND ilan_id = $2`, [kullaniciId, ilanId]));
}

/** Listede kalp işaretlerini tek sorguda doldurmak için */
export async function favoriIlanIdleri(kullaniciId: number, ilanIdleri: number[]): Promise<Set<number>> {
  if (!ilanIdleri.length) return new Set();
  const s = await sorgu<{ ilan_id: number }>(
    `SELECT ilan_id FROM favori WHERE kullanici_id = $1 AND ilan_id = ANY($2::int[])`,
    [kullaniciId, ilanIdleri],
  );
  return new Set(s.map((r) => r.ilan_id));
}

export function favoriler(kullaniciId: number): Promise<(IlanKarti & { eklenme_tarihi: Date })[]> {
  return sorgu(
    `SELECT ${KART_ALANLARI}, f.eklenme_tarihi
       FROM favori f
       JOIN ilan il ON il.id = f.ilan_id
       JOIN kullanici  s  ON s.id  = il.satici_id
       JOIN universite u  ON u.id  = s.universite_id
       JOIN kategori   kt ON kt.id = il.kategori_id
      WHERE f.kullanici_id = $1 AND il.durum NOT IN ('engellendi', 'kaldirildi') AND s.aktif_mi
      ORDER BY f.eklenme_tarihi DESC`,
    [kullaniciId],
  );
}

// ---------------------------------------------------------------- İstatistik (ekstra puan)

export type PopulerIlan = IlanKarti & { goruntulenme: number; favori: number };

/** Son N günde en çok tekil görüntülenen aktif ilanlar; eşitlikte favori sayısı */
export function populerIlanlar(universiteId: number | null, gun: number, limit: number): Promise<PopulerIlan[]> {
  return sorgu<PopulerIlan>(
    `SELECT ${KART_ALANLARI}, gr.sayi AS goruntulenme,
            (SELECT count(*)::int FROM favori f WHERE f.ilan_id = il.id) AS favori
       FROM (SELECT ilan_id, count(*)::int AS sayi
               FROM ilan_goruntulenme
              WHERE zaman > now() - make_interval(days => $2)
              GROUP BY ilan_id) gr
       JOIN ilan il ON il.id = gr.ilan_id
       JOIN kullanici  s  ON s.id  = il.satici_id
       JOIN universite u  ON u.id  = s.universite_id
       JOIN kategori   kt ON kt.id = il.kategori_id
      WHERE il.durum = 'aktif' AND s.aktif_mi AND ($1::int IS NULL OR s.universite_id = $1)
      ORDER BY gr.sayi DESC, favori DESC, il.id DESC
      LIMIT $3`,
    [universiteId, gun, limit],
  );
}

export type TrendKategori = {
  universite_id: number;
  universite_adi: string;
  kategori_id: number;
  kategori_adi: string;
  goruntulenme: number;
  ilan_sayisi: number;
};

/** Üniversite bazında trend ANA kategoriler: son N gün tekil görüntülenme (GROUP BY üniversite + ana kategori) */
export function trendKategoriler(universiteId: number | null, gun: number): Promise<TrendKategori[]> {
  return sorgu<TrendKategori>(
    `SELECT u.id AS universite_id, u.ad AS universite_adi,
            ana.id AS kategori_id, ana.ad AS kategori_adi,
            count(g.id)::int AS goruntulenme,
            count(DISTINCT il.id)::int AS ilan_sayisi
       FROM ilan_goruntulenme g
       JOIN ilan il       ON il.id = g.ilan_id
       JOIN kullanici s   ON s.id  = il.satici_id
       JOIN universite u  ON u.id  = s.universite_id
       JOIN kategori kt   ON kt.id = il.kategori_id
       JOIN kategori ana  ON ana.id = COALESCE(kt.ust_kategori_id, kt.id)
      WHERE g.zaman > now() - make_interval(days => $2)
        AND ($1::int IS NULL OR u.id = $1)
      GROUP BY u.id, u.ad, ana.id, ana.ad
      ORDER BY u.ad, goruntulenme DESC`,
    [universiteId, gun],
  );
}

/** Hesap silme: kullanıcının tüm ilanlarını kilitler; alım-satım geçmişi olup olmadığıyla birlikte */
export function saticininIlanlariniKilitle(
  saticiId: number,
  istemci: Istemci,
): Promise<{ id: number; durum: IlanDurumu; gecmis: boolean }[]> {
  return sorgu(
    `SELECT il.id, il.durum,
            EXISTS (SELECT 1 FROM teklif t JOIN islem i ON i.teklif_id = t.id WHERE t.ilan_id = il.id) AS gecmis
       FROM ilan il WHERE il.satici_id = $1
      ORDER BY il.id
      FOR UPDATE OF il`,
    [saticiId],
    istemci,
  );
}
