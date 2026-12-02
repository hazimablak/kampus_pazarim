import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";
import type { IlanDurumu, IslemDurumu, TeklifDurumu } from "@/lib/format";

// Teklif → işlem → değerlendirme deposu. Durum geçişlerinin kuralları veritabanındadır
// (trigger + teklif_kabul_et / islem_tamamla / islem_iptal fonksiyonları); burada yalnızca çağrılır.

export type TeklifSatiri = {
  id: number;
  ilan_id: number;
  alici_id: number;
  tutar: string;
  mesaj: string | null;
  durum: TeklifDurumu;
  olusturma_tarihi: Date;
  satici_id: number;
  ilan_durum: IlanDurumu;
};

export function teklifGetir(id: number, istemci?: Istemci): Promise<TeklifSatiri | null> {
  return tekSatir<TeklifSatiri>(
    `SELECT t.id, t.ilan_id, t.alici_id, t.tutar, t.mesaj, t.durum, t.olusturma_tarihi,
            il.satici_id, il.durum AS ilan_durum
       FROM teklif t JOIN ilan il ON il.id = t.ilan_id
      WHERE t.id = $1`,
    [id],
    istemci,
  );
}

export async function teklifEkle(
  v: { ilanId: number; aliciId: number; tutar: number; mesaj: string | null },
  istemci: Istemci,
): Promise<number> {
  const s = await tekSatir<{ id: number }>(
    `INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj) VALUES ($1, $2, $3, $4) RETURNING id`,
    [v.ilanId, v.aliciId, v.tutar, v.mesaj],
    istemci,
  );
  return s!.id;
}

/** Yalnızca hâlâ beklemedeyse değiştirir; değiştiyse true (eşzamanlı iki tıklamada ikincisi false alır) */
export async function bekleyenTeklifiSonuclandir(
  id: number,
  yeni: "reddedildi" | "geri_cekildi",
  istemci: Istemci,
): Promise<boolean> {
  const s = await sorgu(
    `UPDATE teklif SET durum = $2 WHERE id = $1 AND durum = 'beklemede' RETURNING id`,
    [id, yeni],
    istemci,
  );
  return s.length > 0;
}

/** İlanın tüm bekleyen tekliflerini reddeder; reddedilenleri döndürür (bildirim için) */
export function ilanTeklifleriniReddet(ilanId: number, istemci: Istemci): Promise<{ id: number; alici_id: number }[]> {
  return sorgu(
    `UPDATE teklif SET durum = 'reddedildi' WHERE ilan_id = $1 AND durum = 'beklemede' RETURNING id, alici_id`,
    [ilanId],
    istemci,
  );
}

/** Alıcının tüm bekleyen tekliflerini geri çeker (hesap silme) */
export function alicininTeklifleriniGeriCek(aliciId: number, istemci: Istemci): Promise<{ id: number }[]> {
  return sorgu(
    `UPDATE teklif SET durum = 'geri_cekildi' WHERE alici_id = $1 AND durum = 'beklemede' RETURNING id`,
    [aliciId],
    istemci,
  );
}

/** DB fonksiyonu: kilitler, kontrol eder, diğer teklifleri reddeder, ilanı rezerve eder, işlemi açar */
export async function teklifKabulEt(
  v: { teklifId: number; saticiId: number; bulusmaNoktasiId: number; bulusmaZamani: Date },
  istemci: Istemci,
): Promise<number> {
  const s = await tekSatir<{ islem_id: number }>(
    `SELECT teklif_kabul_et($1, $2, $3, $4) AS islem_id`,
    [v.teklifId, v.saticiId, v.bulusmaNoktasiId, v.bulusmaZamani],
    istemci,
  );
  return s!.islem_id;
}

/**
 * Bu transaction'da otomatik reddedilen teklifler. guncelleme_tarihi trigger'la now() olur ve now()
 * transaction boyunca sabittir; böylece yalnızca bu kabul işleminin reddettikleri gelir.
 */
export function buIslemdeReddedilenler(ilanId: number, istemci: Istemci): Promise<{ id: number; alici_id: number }[]> {
  return sorgu(
    `SELECT id, alici_id FROM teklif WHERE ilan_id = $1 AND durum = 'reddedildi' AND guncelleme_tarihi = now()`,
    [ilanId],
    istemci,
  );
}

export type GelenTeklif = {
  id: number;
  alici_id: number;
  alici_ad: string;
  alici_puan: string | null;
  alici_degerlendirme: number;
  tutar: string;
  mesaj: string | null;
  durum: TeklifDurumu;
  olusturma_tarihi: Date;
};

/** İlan sahibinin gördüğü teklifler (bekleyenler üstte) */
export function ilaninTeklifleri(ilanId: number): Promise<GelenTeklif[]> {
  return sorgu<GelenTeklif>(
    `SELECT t.id, t.alici_id, k.ad_soyad AS alici_ad, p.ortalama_puan AS alici_puan,
            p.degerlendirme_sayisi::int AS alici_degerlendirme,
            t.tutar, t.mesaj, t.durum, t.olusturma_tarihi
       FROM teklif t
       JOIN kullanici k ON k.id = t.alici_id
       JOIN v_kullanici_puan p ON p.kullanici_id = k.id
      WHERE t.ilan_id = $1
      ORDER BY (t.durum = 'beklemede') DESC, t.tutar DESC, t.olusturma_tarihi`,
    [ilanId],
  );
}

/** Kullanıcının bu ilandaki en son teklifi (ilan sayfasında "teklifin" kutusu için) */
export function sonTeklifim(ilanId: number, aliciId: number): Promise<TeklifSatiri | null> {
  return tekSatir<TeklifSatiri>(
    `SELECT t.id, t.ilan_id, t.alici_id, t.tutar, t.mesaj, t.durum, t.olusturma_tarihi,
            il.satici_id, il.durum AS ilan_durum
       FROM teklif t JOIN ilan il ON il.id = t.ilan_id
      WHERE t.ilan_id = $1 AND t.alici_id = $2
      ORDER BY t.olusturma_tarihi DESC, t.id DESC
      LIMIT 1`,
    [ilanId, aliciId],
  );
}

export type TeklifOzeti = {
  id: number;
  ilan_id: number;
  ilan_baslik: string;
  ilan_fiyat: string;
  ilan_durum: IlanDurumu;
  kapak_url: string | null;
  karsi_taraf_id: number;
  karsi_taraf: string;
  tutar: string;
  mesaj: string | null;
  durum: TeklifDurumu;
  olusturma_tarihi: Date;
};

/** Hesabım → Tekliflerim: verdiklerim */
export function verdigimTeklifler(aliciId: number): Promise<TeklifOzeti[]> {
  return sorgu<TeklifOzeti>(
    `SELECT t.id, il.id AS ilan_id, il.baslik AS ilan_baslik, il.fiyat AS ilan_fiyat, il.durum AS ilan_durum,
            (SELECT g.url FROM ilan_gorseli g WHERE g.ilan_id = il.id ORDER BY g.sira LIMIT 1) AS kapak_url,
            s.id AS karsi_taraf_id, s.ad_soyad AS karsi_taraf,
            t.tutar, t.mesaj, t.durum, t.olusturma_tarihi
       FROM teklif t
       JOIN ilan il ON il.id = t.ilan_id
       JOIN kullanici s ON s.id = il.satici_id
      WHERE t.alici_id = $1
      ORDER BY (t.durum = 'beklemede') DESC, t.olusturma_tarihi DESC
      LIMIT 100`,
    [aliciId],
  );
}

/** Hesabım → Tekliflerim: ilanlarıma gelenler */
export function gelenTeklifler(saticiId: number): Promise<TeklifOzeti[]> {
  return sorgu<TeklifOzeti>(
    `SELECT t.id, il.id AS ilan_id, il.baslik AS ilan_baslik, il.fiyat AS ilan_fiyat, il.durum AS ilan_durum,
            (SELECT g.url FROM ilan_gorseli g WHERE g.ilan_id = il.id ORDER BY g.sira LIMIT 1) AS kapak_url,
            a.id AS karsi_taraf_id, a.ad_soyad AS karsi_taraf,
            t.tutar, t.mesaj, t.durum, t.olusturma_tarihi
       FROM teklif t
       JOIN ilan il ON il.id = t.ilan_id
       JOIN kullanici a ON a.id = t.alici_id
      WHERE il.satici_id = $1
      ORDER BY (t.durum = 'beklemede') DESC, t.olusturma_tarihi DESC
      LIMIT 100`,
    [saticiId],
  );
}

// ---------------------------------------------------------------- İşlem

export type IslemDetayi = {
  islem_id: number;
  islem_durum: IslemDurumu;
  teklif_id: number;
  ilan_id: number;
  baslik: string;
  satici_id: number;
  satici_ad: string;
  alici_id: number;
  alici_ad: string;
  satis_fiyati: string;
  bulusma_noktasi_id: number | null;
  bulusma_noktasi: string | null;
  bulusma_aciklama: string | null;
  bulusma_zamani: Date;
  olusturma_tarihi: Date;
  sonuclanma_tarihi: Date | null;
  kapak_url: string | null;
  degerlendirdim: boolean | null; // yalnızca kullanıcıya göre sorgulandığında dolu
};

const ISLEM_ALANLARI = `
  v.islem_id, v.islem_durum, v.teklif_id, v.ilan_id, v.baslik, v.satici_id, s.ad_soyad AS satici_ad,
  v.alici_id, a.ad_soyad AS alici_ad, v.satis_fiyati, v.bulusma_noktasi_id, v.bulusma_noktasi,
  bn.aciklama AS bulusma_aciklama, v.bulusma_zamani, v.olusturma_tarihi, v.sonuclanma_tarihi,
  (SELECT g.url FROM ilan_gorseli g WHERE g.ilan_id = v.ilan_id ORDER BY g.sira LIMIT 1) AS kapak_url`;

const ISLEM_KAYNAGI = `
  FROM v_islem_detay v
  JOIN kullanici s ON s.id = v.satici_id
  JOIN kullanici a ON a.id = v.alici_id
  LEFT JOIN bulusma_noktasi bn ON bn.id = v.bulusma_noktasi_id`;

export function islemDetayi(
  islemId: number,
  kullaniciId: number | null,
  istemci?: Istemci,
): Promise<IslemDetayi | null> {
  return tekSatir<IslemDetayi>(
    `SELECT ${ISLEM_ALANLARI},
            EXISTS (SELECT 1 FROM degerlendirme d WHERE d.islem_id = v.islem_id AND d.degerlendiren_id = $2) AS degerlendirdim
     ${ISLEM_KAYNAGI}
     WHERE v.islem_id = $1`,
    [islemId, kullaniciId],
    istemci,
  );
}

/** İlanın sonuçlanmamış ya da en son işlemi (ilan sayfasında taraflara gösterilir) */
export function ilaninSonIslemi(ilanId: number, kullaniciId: number): Promise<IslemDetayi | null> {
  return tekSatir<IslemDetayi>(
    `SELECT ${ISLEM_ALANLARI},
            EXISTS (SELECT 1 FROM degerlendirme d WHERE d.islem_id = v.islem_id AND d.degerlendiren_id = $2) AS degerlendirdim
     ${ISLEM_KAYNAGI}
     WHERE v.ilan_id = $1 AND $2 IN (v.alici_id, v.satici_id)
     ORDER BY (v.islem_durum = 'bekliyor') DESC, v.olusturma_tarihi DESC
     LIMIT 1`,
    [ilanId, kullaniciId],
  );
}

export function kullanicininIslemleri(kullaniciId: number): Promise<IslemDetayi[]> {
  return sorgu<IslemDetayi>(
    `SELECT ${ISLEM_ALANLARI},
            EXISTS (SELECT 1 FROM degerlendirme d WHERE d.islem_id = v.islem_id AND d.degerlendiren_id = $1) AS degerlendirdim
     ${ISLEM_KAYNAGI}
     WHERE $1 IN (v.alici_id, v.satici_id)
     ORDER BY (v.islem_durum = 'bekliyor') DESC, v.bulusma_zamani DESC
     LIMIT 100`,
    [kullaniciId],
  );
}

export async function devamEdenIslemVarMi(kullaniciId: number, istemci?: Istemci): Promise<boolean> {
  return !!(await tekSatir(
    `SELECT 1 FROM v_islem_detay WHERE islem_durum = 'bekliyor' AND $1 IN (alici_id, satici_id) LIMIT 1`,
    [kullaniciId],
    istemci,
  ));
}

export async function islemTamamla(islemId: number, kullaniciId: number, istemci: Istemci): Promise<void> {
  await sorgu(`SELECT islem_tamamla($1, $2)`, [islemId, kullaniciId], istemci);
}

export async function islemIptal(islemId: number, kullaniciId: number, istemci: Istemci): Promise<void> {
  await sorgu(`SELECT islem_iptal($1, $2)`, [islemId, kullaniciId], istemci);
}

/** İptal sonrası "ilan tekrar satışta" bildirimi alacaklar: bu ilanda teklifi reddedilmiş diğer alıcılar */
export function reddedilmisTeklifSahipleri(
  ilanId: number,
  haricAliciId: number,
  istemci: Istemci,
): Promise<{ teklif_id: number; alici_id: number }[]> {
  return sorgu(
    `SELECT DISTINCT ON (t.alici_id) t.id AS teklif_id, t.alici_id
       FROM teklif t
       JOIN kullanici k ON k.id = t.alici_id AND k.aktif_mi
      WHERE t.ilan_id = $1 AND t.durum = 'reddedildi' AND t.alici_id <> $2
      ORDER BY t.alici_id, t.olusturma_tarihi DESC`,
    [ilanId, haricAliciId],
    istemci,
  );
}

// ---------------------------------------------------------------- Değerlendirme

export async function degerlendirmeEkle(
  v: { islemId: number; degerlendirenId: number; puan: number; yorum: string | null },
  istemci?: Istemci,
): Promise<void> {
  await sorgu(
    `INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum) VALUES ($1, $2, $3, $4)`,
    [v.islemId, v.degerlendirenId, v.puan, v.yorum],
    istemci,
  );
}

export type Yorum = {
  id: number;
  puan: number;
  yorum: string | null;
  olusturma_tarihi: Date;
  degerlendiren_id: number;
  degerlendiren_ad: string;
  rol: "alici" | "satici"; // değerlendirilen kişinin bu işlemdeki rolü
  ilan_baslik: string;
};

/** Kullanıcı hakkında yapılan son değerlendirmeler */
export function hakkindakiYorumlar(kullaniciId: number, limit = 10): Promise<Yorum[]> {
  return sorgu<Yorum>(
    `SELECT dd.id, dd.puan, dd.yorum, dd.olusturma_tarihi, dd.degerlendiren_id,
            k.ad_soyad AS degerlendiren_ad,
            CASE WHEN v.satici_id = dd.degerlendirilen_id THEN 'satici' ELSE 'alici' END AS rol,
            v.baslik AS ilan_baslik
       FROM v_degerlendirme_detay dd
       JOIN v_islem_detay v ON v.islem_id = dd.islem_id
       JOIN kullanici k ON k.id = dd.degerlendiren_id
      WHERE dd.degerlendirilen_id = $1
      ORDER BY dd.olusturma_tarihi DESC
      LIMIT $2`,
    [kullaniciId, limit],
  );
}
