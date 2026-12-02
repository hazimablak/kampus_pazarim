import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";
import type { SikayetSebebi } from "@/lib/format";

export async function sikayetEkle(v: {
  sikayetEdenId: number;
  ilanId: number | null;
  sikayetEdilenId: number | null;
  sebep: SikayetSebebi;
  aciklama: string | null;
}): Promise<number> {
  const s = await tekSatir<{ id: number }>(
    `INSERT INTO sikayet (sikayet_eden_id, ilan_id, sikayet_edilen_id, sebep, aciklama)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [v.sikayetEdenId, v.ilanId, v.sikayetEdilenId, v.sebep, v.aciklama],
  );
  return s!.id;
}

export type SikayetSatiri = {
  id: number;
  sebep: SikayetSebebi;
  aciklama: string | null;
  durum: "acik" | "islem_yapildi" | "reddedildi";
  olusturma_tarihi: Date;
  sonuclanma_tarihi: Date | null;
  sikayet_eden_id: number;
  sikayet_eden_ad: string;
  ilan_id: number | null;
  ilan_baslik: string | null;
  ilan_durum: string | null;
  hedef_kullanici_id: number; // ilan şikâyetinde ilanın sahibi
  hedef_kullanici_ad: string;
  hedef_aktif: boolean;
  hedef_rol: "ogrenci" | "admin";
  inceleyen_ad: string | null;
  ayni_hedefe_acik: number; // aynı hedef için toplam açık şikâyet (önceliklendirme)
};

export function sikayetler(durum: "acik" | "kapali", limit = 100): Promise<SikayetSatiri[]> {
  return sorgu<SikayetSatiri>(
    `SELECT s.id, s.sebep, s.aciklama, s.durum, s.olusturma_tarihi, s.sonuclanma_tarihi,
            s.sikayet_eden_id, eden.ad_soyad AS sikayet_eden_ad,
            s.ilan_id, il.baslik AS ilan_baslik, il.durum AS ilan_durum,
            hedef.id AS hedef_kullanici_id, hedef.ad_soyad AS hedef_kullanici_ad,
            hedef.aktif_mi AS hedef_aktif, hedef.rol AS hedef_rol,
            inc.ad_soyad AS inceleyen_ad,
            (SELECT count(*)::int FROM sikayet x
              WHERE x.durum = 'acik'
                AND COALESCE(x.ilan_id, 0) = COALESCE(s.ilan_id, 0)
                AND COALESCE(x.sikayet_edilen_id, 0) = COALESCE(s.sikayet_edilen_id, 0)) AS ayni_hedefe_acik
       FROM sikayet s
       JOIN kullanici eden ON eden.id = s.sikayet_eden_id
       LEFT JOIN ilan il ON il.id = s.ilan_id
       JOIN kullanici hedef ON hedef.id = COALESCE(s.sikayet_edilen_id, il.satici_id)
       LEFT JOIN kullanici inc ON inc.id = s.inceleyen_id
      WHERE ($1 = 'acik') = (s.durum = 'acik')
      ORDER BY CASE WHEN $1 = 'acik' THEN s.olusturma_tarihi END ASC,
               s.sonuclanma_tarihi DESC NULLS LAST
      LIMIT $2`,
    [durum, limit],
  );
}

export function sikayetKilitle(
  id: number,
  istemci: Istemci,
): Promise<{ id: number; durum: string; ilan_id: number | null; hedef_kullanici_id: number } | null> {
  return tekSatir(
    `SELECT s.id, s.durum, s.ilan_id, COALESCE(s.sikayet_edilen_id, il.satici_id) AS hedef_kullanici_id
       FROM sikayet s LEFT JOIN ilan il ON il.id = s.ilan_id
      WHERE s.id = $1
      FOR UPDATE OF s`,
    [id],
    istemci,
  );
}

/** Aynı hedefe ait tüm açık şikâyetleri birlikte kapatır (aynı ilan 5 kez şikâyet edildiyse 5'i de) */
export async function hedefinSikayetleriniKapat(
  v: { ilanId: number | null; kullaniciId: number | null; sonuc: "islem_yapildi" | "reddedildi"; inceleyenId: number },
  istemci: Istemci,
): Promise<number> {
  const s = await sorgu(
    `UPDATE sikayet SET durum = $3, inceleyen_id = $4, sonuclanma_tarihi = now()
      WHERE durum = 'acik'
        AND (($1::int IS NOT NULL AND ilan_id = $1) OR ($2::int IS NOT NULL AND sikayet_edilen_id = $2))
      RETURNING id`,
    [v.ilanId, v.kullaniciId, v.sonuc, v.inceleyenId],
    istemci,
  );
  return s.length;
}

/** Tek bir şikâyeti kapatır */
export async function sikayetiKapat(
  id: number,
  sonuc: "islem_yapildi" | "reddedildi",
  inceleyenId: number,
  istemci: Istemci,
): Promise<void> {
  await sorgu(
    `UPDATE sikayet SET durum = $2, inceleyen_id = $3, sonuclanma_tarihi = now() WHERE id = $1 AND durum = 'acik'`,
    [id, sonuc, inceleyenId],
    istemci,
  );
}

export type AdminOzeti = {
  aktif_kullanici: number;
  askidaki_kullanici: number;
  satistaki_ilan: number;
  rezerve_ilan: number;
  bekleyen_teklif: number;
  tamamlanan_satis: number;
  toplam_hacim: string;
  ortalama_satis: string | null;
  acik_sikayet: number;
  son7_yeni_kullanici: number;
  son7_yeni_ilan: number;
};

/** Yönetim paneli özeti: aggregate fonksiyonları (COUNT, SUM, AVG) gerçek amaçla */
export async function adminOzeti(): Promise<AdminOzeti> {
  const s = await tekSatir<AdminOzeti>(
    `SELECT (SELECT count(*)::int FROM kullanici WHERE aktif_mi) AS aktif_kullanici,
            (SELECT count(*)::int FROM kullanici WHERE NOT aktif_mi AND silinme_tarihi IS NULL) AS askidaki_kullanici,
            (SELECT count(*)::int FROM ilan WHERE durum = 'aktif') AS satistaki_ilan,
            (SELECT count(*)::int FROM ilan WHERE durum = 'rezerve') AS rezerve_ilan,
            (SELECT count(*)::int FROM teklif WHERE durum = 'beklemede') AS bekleyen_teklif,
            t.tamamlanan_satis, t.toplam_hacim, t.ortalama_satis,
            (SELECT count(*)::int FROM sikayet WHERE durum = 'acik') AS acik_sikayet,
            (SELECT count(*)::int FROM kullanici WHERE olusturma_tarihi > now() - interval '7 days') AS son7_yeni_kullanici,
            (SELECT count(*)::int FROM ilan WHERE olusturma_tarihi > now() - interval '7 days') AS son7_yeni_ilan
       FROM (SELECT count(*)::int AS tamamlanan_satis,
                    COALESCE(sum(satis_fiyati), 0) AS toplam_hacim,
                    round(avg(satis_fiyati), 2) AS ortalama_satis
               FROM v_islem_detay WHERE islem_durum = 'tamamlandi') t`,
  );
  return s!;
}

export type UniversiteIstatistigi = {
  universite_adi: string;
  kullanici: number;
  aktif_ilan: number;
  tamamlanan_satis: number;
  hacim: string;
};

/** Üniversite bazında özet: her üniversite için kullanıcı, ilan ve satış sayıları (aggregate) */
export function universiteIstatistikleri(): Promise<UniversiteIstatistigi[]> {
  return sorgu<UniversiteIstatistigi>(
    `SELECT u.ad AS universite_adi,
            (SELECT count(*)::int FROM kullanici k WHERE k.universite_id = u.id AND k.aktif_mi) AS kullanici,
            (SELECT count(*)::int FROM ilan il JOIN kullanici k ON k.id = il.satici_id
              WHERE k.universite_id = u.id AND il.durum = 'aktif') AS aktif_ilan,
            satis.sayi AS tamamlanan_satis, satis.hacim
       FROM universite u
       CROSS JOIN LATERAL (
             SELECT count(*)::int AS sayi, COALESCE(sum(v.satis_fiyati), 0) AS hacim
               FROM v_islem_detay v
               JOIN kullanici k ON k.id = v.satici_id
              WHERE k.universite_id = u.id AND v.islem_durum = 'tamamlandi') satis
      ORDER BY kullanici DESC, u.ad`,
  );
}
