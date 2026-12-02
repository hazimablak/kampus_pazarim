import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";

// Bildirim metni tabloda tutulmaz (3NF): tür + ilgili kayıttan okunurken üretilir.

export type BildirimTuru =
  | "yeni_teklif"
  | "teklif_kabul"
  | "teklif_red"
  | "islem_iptal"
  | "ilan_tekrar_satista"
  | "islem_tamamlandi"
  | "degerlendirme_hatirlatma"
  | "ilan_kaldirildi";

export type YeniBildirim = {
  kullaniciId: number;
  tur: BildirimTuru;
  ilanId?: number | null;
  teklifId?: number | null;
  islemId?: number | null;
};

/** Birden çok bildirimi tek sorguda yazar (çağıran transaction'ın içinde) */
export async function bildirimleriEkle(liste: YeniBildirim[], istemci: Istemci): Promise<void> {
  if (!liste.length) return;
  await sorgu(
    `INSERT INTO bildirim (kullanici_id, tur, ilan_id, teklif_id, islem_id)
     SELECT * FROM unnest($1::int[], $2::varchar[], $3::int[], $4::int[], $5::int[])`,
    [
      liste.map((b) => b.kullaniciId),
      liste.map((b) => b.tur),
      liste.map((b) => b.ilanId ?? null),
      liste.map((b) => b.teklifId ?? null),
      liste.map((b) => b.islemId ?? null),
    ],
    istemci,
  );
}

export type BildirimSatiri = {
  id: string;
  tur: BildirimTuru;
  okundu: boolean;
  olusturma_tarihi: Date;
  ilan_id: number | null;
  ilan_baslik: string | null;
  teklif_tutar: string | null;
  islem_id: number | null;
  karsi_taraf: string | null; // teklifi veren ya da işlemin diğer tarafı
};

export function bildirimler(kullaniciId: number, limit: number): Promise<BildirimSatiri[]> {
  return sorgu<BildirimSatiri>(
    `SELECT b.id, b.tur, b.okundu_tarihi IS NOT NULL AS okundu, b.olusturma_tarihi,
            COALESCE(b.ilan_id, t.ilan_id, v.ilan_id) AS ilan_id,
            il.baslik AS ilan_baslik,
            COALESCE(t.tutar, v.satis_fiyati) AS teklif_tutar,
            COALESCE(b.islem_id, i2.id) AS islem_id,
            CASE
              WHEN b.tur = 'yeni_teklif' THEN alici.ad_soyad
              WHEN v.islem_id IS NOT NULL THEN
                   (SELECT ad_soyad FROM kullanici
                     WHERE id = CASE WHEN v.alici_id = b.kullanici_id THEN v.satici_id ELSE v.alici_id END)
            END AS karsi_taraf
       FROM bildirim b
       LEFT JOIN teklif t      ON t.id = b.teklif_id
       LEFT JOIN kullanici alici ON alici.id = t.alici_id
       LEFT JOIN islem i2      ON i2.teklif_id = b.teklif_id AND b.islem_id IS NULL
       LEFT JOIN v_islem_detay v ON v.islem_id = COALESCE(b.islem_id, i2.id)
       LEFT JOIN ilan il       ON il.id = COALESCE(b.ilan_id, t.ilan_id, v.ilan_id)
      WHERE b.kullanici_id = $1
      ORDER BY b.olusturma_tarihi DESC, b.id DESC
      LIMIT $2`,
    [kullaniciId, limit],
  );
}

export async function okunmamisSayisi(kullaniciId: number): Promise<number> {
  const s = await tekSatir<{ sayi: number }>(
    `SELECT count(*)::int AS sayi FROM bildirim WHERE kullanici_id = $1 AND okundu_tarihi IS NULL`,
    [kullaniciId],
  );
  return s?.sayi ?? 0;
}

/** idler boşsa tümü; yalnızca kullanıcının kendi bildirimleri işaretlenir */
export async function okunduIsaretle(kullaniciId: number, idler: number[] | null): Promise<number> {
  const s = await sorgu(
    `UPDATE bildirim SET okundu_tarihi = now()
      WHERE kullanici_id = $1 AND okundu_tarihi IS NULL AND ($2::bigint[] IS NULL OR id = ANY($2::bigint[]))
      RETURNING id`,
    [kullaniciId, idler],
  );
  return s.length;
}
