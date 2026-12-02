import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";
import type { Rol } from "@/server/auth/yetki";

export type KullaniciKimlik = {
  id: number;
  sifre_hash: string;
  rol: Rol;
  aktif_mi: boolean;
  universite_id: number;
};

/**
 * Giriş için: kayıtlı e-posta ya da DOĞRULANMIŞ okul e-postası (büyük/küçük harf duyarsız).
 * İkisi farklı hesaplarda çakışırsa giriş adresi önceliklidir.
 */
export function epostaIleKullanici(eposta: string): Promise<KullaniciKimlik | null> {
  return tekSatir<KullaniciKimlik>(
    `SELECT id, sifre_hash, rol, aktif_mi, universite_id
       FROM kullanici
      WHERE lower(eposta) = lower($1)
         OR (lower(ogrenci_eposta) = lower($1) AND ogrenci_dogrulama_tarihi IS NOT NULL)
      ORDER BY (lower(eposta) = lower($1)) DESC
      LIMIT 1`,
    [eposta],
  );
}

export async function kullaniciOlustur(
  girdi: { universiteId: number; adSoyad: string; eposta: string; sifreHash: string },
  istemci?: Istemci,
): Promise<{ id: number; rol: Rol; universite_id: number }> {
  const satir = await tekSatir<{ id: number; rol: Rol; universite_id: number }>(
    `INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id, rol, universite_id`,
    [girdi.universiteId, girdi.adSoyad, girdi.eposta, girdi.sifreHash],
    istemci,
  );
  return satir!;
}

export async function sifreHashiGetir(id: number): Promise<string | null> {
  return (
    (await tekSatir<{ sifre_hash: string }>(`SELECT sifre_hash FROM kullanici WHERE id = $1`, [id]))?.sifre_hash ?? null
  );
}

export async function sifreGuncelle(id: number, sifreHash: string, istemci?: Istemci): Promise<void> {
  await sorgu(`UPDATE kullanici SET sifre_hash = $2 WHERE id = $1`, [id, sifreHash], istemci);
}

export type Profil = {
  id: number;
  ad_soyad: string;
  rol: Rol;
  aktif_mi: boolean;
  olusturma_tarihi: Date;
  universite_id: number;
  universite_adi: string;
  eposta_alan_adi: string;
  ogrenci_dogrulandi: boolean;
  ortalama_puan: string | null;
  degerlendirme_sayisi: number;
  tamamlanan_satis: number;
  tamamlanan_alis: number;
};

/** Herkese açık profil bilgisi. E-posta bilerek seçilmez (gizlilik). */
export function profil(id: number): Promise<Profil | null> {
  return tekSatir<Profil>(
    `SELECT k.id, k.ad_soyad, k.rol, k.aktif_mi, k.olusturma_tarihi,
            u.id AS universite_id, u.ad AS universite_adi, u.eposta_alan_adi,
            k.ogrenci_dogrulama_tarihi IS NOT NULL AS ogrenci_dogrulandi,
            p.ortalama_puan, p.degerlendirme_sayisi::int,
            (SELECT count(*)::int FROM v_islem_detay v WHERE v.satici_id = k.id AND v.islem_durum = 'tamamlandi') AS tamamlanan_satis,
            (SELECT count(*)::int FROM v_islem_detay v WHERE v.alici_id = k.id AND v.islem_durum = 'tamamlandi') AS tamamlanan_alis
       FROM kullanici k
       JOIN universite u ON u.id = k.universite_id
       JOIN v_kullanici_puan p ON p.kullanici_id = k.id
      WHERE k.id = $1 AND k.silinme_tarihi IS NULL`,
    [id],
  );
}

// ---------------------------------------------------------------- Engelleme

export async function engelle(engelleyenId: number, engellenenId: number): Promise<void> {
  await sorgu(`INSERT INTO kullanici_engel (engelleyen_id, engellenen_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [
    engelleyenId,
    engellenenId,
  ]);
}

export async function engeliKaldir(engelleyenId: number, engellenenId: number): Promise<void> {
  await sorgu(`DELETE FROM kullanici_engel WHERE engelleyen_id = $1 AND engellenen_id = $2`, [
    engelleyenId,
    engellenenId,
  ]);
}

/** a ile b arasındaki engel durumu (iki yön ayrı) */
export async function engelDurumu(a: number, b: number): Promise<{ benEngelledim: boolean; beniEngelledi: boolean }> {
  const s = await tekSatir<{ ben: boolean; o: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM kullanici_engel WHERE engelleyen_id = $1 AND engellenen_id = $2) AS ben,
            EXISTS (SELECT 1 FROM kullanici_engel WHERE engelleyen_id = $2 AND engellenen_id = $1) AS o`,
    [a, b],
  );
  return { benEngelledim: !!s?.ben, beniEngelledi: !!s?.o };
}

export function engellediklerim(
  kullaniciId: number,
): Promise<{ id: number; ad_soyad: string; olusturma_tarihi: Date }[]> {
  return sorgu(
    `SELECT k.id, k.ad_soyad, e.olusturma_tarihi
       FROM kullanici_engel e JOIN kullanici k ON k.id = e.engellenen_id
      WHERE e.engelleyen_id = $1
      ORDER BY e.olusturma_tarihi DESC`,
    [kullaniciId],
  );
}

// ---------------------------------------------------------------- Hesap silme

/**
 * Kişisel veriyi anonimleştirir: ad, e-posta ve şifre geri döndürülemez biçimde değişir.
 * Satır kalır; çünkü tamamlanmış alım-satımlar ve değerlendirmeler karşı tarafın geçmişidir.
 * Yeni e-posta üniversite alan adıyla biter (veritabanı kuralı) ama kimseye ait değildir.
 */
export async function hesabiAnonimlestir(id: number, rastgeleHash: string, istemci: Istemci): Promise<void> {
  await sorgu(
    `UPDATE kullanici k
        SET ad_soyad = 'Silinmiş Kullanıcı',
            eposta = 'silinmis-' || k.id || '-' || substr(md5(random()::text), 1, 8) || '@silinmis.invalid',
            ogrenci_eposta = NULL,
            ogrenci_dogrulama_tarihi = NULL,
            eposta_dogrulama_tarihi = NULL,
            sifre_hash = $2,
            aktif_mi = false,
            silinme_tarihi = now()
      WHERE k.id = $1`,
    [id, rastgeleHash],
    istemci,
  );
}

/** Hesap silinirken: kişiye ait, başkasının geçmişi olmayan kayıtlar silinir */
export async function kisiselKayitlariSil(id: number, istemci: Istemci): Promise<void> {
  await sorgu(`DELETE FROM oturum WHERE kullanici_id = $1`, [id], istemci);
  await sorgu(`DELETE FROM favori WHERE kullanici_id = $1`, [id], istemci);
  await sorgu(`DELETE FROM bildirim WHERE kullanici_id = $1`, [id], istemci);
  await sorgu(`DELETE FROM kullanici_engel WHERE engelleyen_id = $1 OR engellenen_id = $1`, [id], istemci);
  await sorgu(`DELETE FROM dogrulama_kodu WHERE kullanici_id = $1`, [id], istemci);
  await sorgu(`UPDATE ilan_goruntulenme SET kullanici_id = NULL WHERE kullanici_id = $1`, [id], istemci);
}

// ---------------------------------------------------------------- Admin

export type KullaniciListeSatiri = {
  id: number;
  ad_soyad: string;
  eposta: string;
  rol: Rol;
  aktif_mi: boolean;
  silinme_tarihi: Date | null;
  olusturma_tarihi: Date;
  universite_adi: string;
  ilan_sayisi: number;
  acik_sikayet: number;
};

export function kullaniciAra(aramaKalibi: string | null, limit: number, offset: number) {
  return sorgu<KullaniciListeSatiri & { toplam: number }>(
    `SELECT k.id, k.ad_soyad, k.eposta, k.rol, k.aktif_mi, k.silinme_tarihi, k.olusturma_tarihi, u.ad AS universite_adi,
            (SELECT count(*)::int FROM ilan il WHERE il.satici_id = k.id) AS ilan_sayisi,
            (SELECT count(*)::int FROM sikayet s
              WHERE s.durum = 'acik'
                AND (s.sikayet_edilen_id = k.id OR s.ilan_id IN (SELECT id FROM ilan WHERE satici_id = k.id))) AS acik_sikayet,
            count(*) OVER ()::int AS toplam
       FROM kullanici k JOIN universite u ON u.id = k.universite_id
      WHERE k.silinme_tarihi IS NULL
        AND ($1::text IS NULL OR k.ad_soyad ILIKE $1 ESCAPE '\\' OR k.eposta ILIKE $1 ESCAPE '\\')
      ORDER BY k.olusturma_tarihi DESC
      LIMIT $2 OFFSET $3`,
    [aramaKalibi, limit, offset],
  );
}

export function kullaniciRolu(
  id: number,
  istemci?: Istemci,
): Promise<{ rol: Rol; aktif_mi: boolean; silinme_tarihi: Date | null } | null> {
  return tekSatir(`SELECT rol, aktif_mi, silinme_tarihi FROM kullanici WHERE id = $1`, [id], istemci);
}

export async function aktiflikYaz(id: number, aktif: boolean, istemci: Istemci): Promise<void> {
  await sorgu(`UPDATE kullanici SET aktif_mi = $2 WHERE id = $1`, [id, aktif], istemci);
}

// ---------------------------------------------------------------- Doğrulama

export type DogrulamaBilgisi = {
  id: number;
  ad_soyad: string;
  eposta: string;
  eposta_dogrulama_tarihi: Date | null;
  ogrenci_eposta: string | null;
  ogrenci_dogrulama_tarihi: Date | null;
  universite_id: number;
  universite_adi: string;
  eposta_alan_adi: string;
  aktif_mi: boolean;
};

export function dogrulamaBilgisi(id: number, istemci?: Istemci): Promise<DogrulamaBilgisi | null> {
  return tekSatir<DogrulamaBilgisi>(
    `SELECT k.id, k.ad_soyad, k.eposta, k.eposta_dogrulama_tarihi, k.ogrenci_eposta, k.ogrenci_dogrulama_tarihi,
            k.universite_id, u.ad AS universite_adi, u.eposta_alan_adi, k.aktif_mi
       FROM kullanici k JOIN universite u ON u.id = k.universite_id
      WHERE k.id = $1 AND k.silinme_tarihi IS NULL`,
    [id],
    istemci,
  );
}

export async function epostaDogrulandiYaz(id: number, istemci?: Istemci): Promise<void> {
  await sorgu(
    `UPDATE kullanici SET eposta_dogrulama_tarihi = COALESCE(eposta_dogrulama_tarihi, now()) WHERE id = $1`,
    [id],
    istemci,
  );
}

/** Okul adresini doğrulanmış olarak yazar. Başka hesapta varsa unique index 23505 fırlatır. */
export async function ogrenciDogrulandiYaz(id: number, ogrenciEposta: string, istemci?: Istemci): Promise<void> {
  await sorgu(
    `UPDATE kullanici SET ogrenci_eposta = $2, ogrenci_dogrulama_tarihi = now() WHERE id = $1`,
    [id, ogrenciEposta],
    istemci,
  );
}

/** Bu okul adresi başka bir hesapta kayıtlı mı (doğrulanmış ya da eski kayıttan kalma) */
export async function ogrenciEpostasiBaskasindaMi(id: number, ogrenciEposta: string): Promise<boolean> {
  return !!(await tekSatir(
    `SELECT 1 FROM kullanici WHERE lower(ogrenci_eposta) = lower($2) AND id <> $1 AND silinme_tarihi IS NULL`,
    [id, ogrenciEposta],
  ));
}

export async function ogrenciDogrulandiMi(id: number): Promise<boolean> {
  return !!(await tekSatir(`SELECT 1 FROM kullanici WHERE id = $1 AND ogrenci_dogrulama_tarihi IS NOT NULL`, [id]));
}

/** Şifre sıfırlama: giriş adresi ya da doğrulanmış okul adresiyle hesabı bul */
export function sifirlanacakHesap(eposta: string): Promise<{ id: number; ad_soyad: string; aktif_mi: boolean } | null> {
  return tekSatir(
    `SELECT id, ad_soyad, aktif_mi
       FROM kullanici
      WHERE silinme_tarihi IS NULL
        AND (lower(eposta) = lower($1) OR (lower(ogrenci_eposta) = lower($1) AND ogrenci_dogrulama_tarihi IS NOT NULL))
      ORDER BY (lower(eposta) = lower($1)) DESC
      LIMIT 1`,
    [eposta],
  );
}
