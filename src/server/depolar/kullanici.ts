import "server-only";
import { tekSatir, type Istemci } from "@/server/db";
import type { Rol } from "@/server/auth/yetki";

export type KullaniciKimlik = {
  id: number;
  sifre_hash: string;
  rol: Rol;
  aktif_mi: boolean;
  universite_id: number;
};

/** Giriş için: e-posta büyük/küçük harf duyarsız (ux_kullanici_eposta index'i lower(eposta) üzerinde) */
export function epostaIleKullanici(eposta: string): Promise<KullaniciKimlik | null> {
  return tekSatir<KullaniciKimlik>(
    `SELECT id, sifre_hash, rol, aktif_mi, universite_id FROM kullanici WHERE lower(eposta) = lower($1)`,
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
