import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";
import type { Rol } from "@/server/auth/yetki";

export type GecerliOturum = {
  oturum_id: string; // BIGSERIAL → pg metin olarak döndürür
  kullanici_id: number;
  rol: Rol;
  universite_id: number;
  ad_soyad: string;
  eposta: string;
  universite_adi: string;
  eposta_dogrulandi: boolean;
  ogrenci_dogrulandi: boolean;
  uzatilmali: boolean;
};

export async function oturumEkle(
  girdi: { kullaniciId: number; tokenOzeti: string; sureGun: number; kullaniciAraci: string | null },
  istemci?: Istemci,
): Promise<void> {
  await sorgu(
    `INSERT INTO oturum (kullanici_id, token_hash, son_kullanma, kullanici_araci)
     VALUES ($1, $2, now() + make_interval(days => $3), $4)`,
    [girdi.kullaniciId, girdi.tokenOzeti, girdi.sureGun, girdi.kullaniciAraci?.slice(0, 200) ?? null],
    istemci,
  );
}

/** Süresi dolmamış ve kullanıcısı askıda olmayan oturum; yoksa null */
export function gecerliOturum(tokenOzeti: string, uzatmaEsigiGun: number): Promise<GecerliOturum | null> {
  return tekSatir<GecerliOturum>(
    `SELECT o.id AS oturum_id, k.id AS kullanici_id, k.rol, k.universite_id, k.ad_soyad, k.eposta,
            u.ad AS universite_adi,
            k.eposta_dogrulama_tarihi IS NOT NULL AS eposta_dogrulandi,
            k.ogrenci_dogrulama_tarihi IS NOT NULL AS ogrenci_dogrulandi,
            (o.son_kullanma < now() + make_interval(days => $2)) AS uzatilmali
       FROM oturum o
       JOIN kullanici  k ON k.id = o.kullanici_id
       JOIN universite u ON u.id = k.universite_id
      WHERE o.token_hash = $1
        AND o.son_kullanma > now()
        AND k.aktif_mi`,
    [tokenOzeti, uzatmaEsigiGun],
  );
}

export async function oturumUzat(oturumId: string, sureGun: number): Promise<void> {
  await sorgu(`UPDATE oturum SET son_kullanma = now() + make_interval(days => $2) WHERE id = $1`, [oturumId, sureGun]);
}

export async function oturumSil(tokenOzeti: string): Promise<void> {
  await sorgu(`DELETE FROM oturum WHERE token_hash = $1`, [tokenOzeti]);
}

export async function kullanicininOturumlariniSil(kullaniciId: number, istemci?: Istemci): Promise<number> {
  const silinen = await sorgu(`DELETE FROM oturum WHERE kullanici_id = $1 RETURNING id`, [kullaniciId], istemci);
  return silinen.length;
}

export async function suresiDolanlariSil(kullaniciId: number, istemci?: Istemci): Promise<void> {
  await sorgu(`DELETE FROM oturum WHERE kullanici_id = $1 AND son_kullanma <= now()`, [kullaniciId], istemci);
}

export type OturumOzeti = {
  id: string;
  olusturma_tarihi: Date;
  son_kullanma: Date;
  kullanici_araci: string | null;
  bu_cihaz: boolean;
};

export function kullanicininOturumlari(kullaniciId: number, buOturumOzeti: string): Promise<OturumOzeti[]> {
  return sorgu<OturumOzeti>(
    `SELECT id, olusturma_tarihi, son_kullanma, kullanici_araci, (token_hash = $2) AS bu_cihaz
       FROM oturum
      WHERE kullanici_id = $1 AND son_kullanma > now()
      ORDER BY (token_hash = $2) DESC, olusturma_tarihi DESC`,
    [kullaniciId, buOturumOzeti],
  );
}

/** Bu cihaz dışındaki oturumları kapatır (şifre değişince) */
export async function digerOturumlariSil(
  kullaniciId: number,
  buOturumOzeti: string,
  istemci?: Istemci,
): Promise<number> {
  const s = await sorgu(
    `DELETE FROM oturum WHERE kullanici_id = $1 AND token_hash <> $2 RETURNING id`,
    [kullaniciId, buOturumOzeti],
    istemci,
  );
  return s.length;
}
