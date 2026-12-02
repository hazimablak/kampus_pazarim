import "server-only";
import { sorgu, tekSatir, type Istemci } from "@/server/db";

// Tek kullanımlık doğrulama kodları. Kodun kendisi değil özeti tutulur.

export type KodAmaci = "eposta" | "ogrenci" | "sifre";

export type KodSatiri = {
  id: string;
  eposta: string;
  kod_hash: string;
  deneme: number;
  gecerli: boolean; // süresi dolmamış ve kullanılmamış
};

export async function kodEkle(
  v: { kullaniciId: number; amac: KodAmaci; eposta: string; kodHash: string; dakika: number },
  istemci?: Istemci,
): Promise<void> {
  // Aynı amaçla açık kalmış eski kodlar geçersizleşir: yalnızca en son gönderilen kod çalışır
  await sorgu(
    `UPDATE dogrulama_kodu SET kullanilma_tarihi = now()
      WHERE kullanici_id = $1 AND amac = $2 AND kullanilma_tarihi IS NULL`,
    [v.kullaniciId, v.amac],
    istemci,
  );
  await sorgu(
    `INSERT INTO dogrulama_kodu (kullanici_id, amac, eposta, kod_hash, son_kullanma)
     VALUES ($1, $2, $3, $4, now() + make_interval(mins => $5))`,
    [v.kullaniciId, v.amac, v.eposta, v.kodHash, v.dakika],
    istemci,
  );
}

/** Kullanıcının bu amaçtaki en son kodu (kilitli: aynı kod iki kez aynı anda kullanılamaz) */
export function sonKod(kullaniciId: number, amac: KodAmaci, istemci: Istemci): Promise<KodSatiri | null> {
  return tekSatir<KodSatiri>(
    `SELECT id, eposta, kod_hash, deneme,
            (kullanilma_tarihi IS NULL AND son_kullanma > now()) AS gecerli
       FROM dogrulama_kodu
      WHERE kullanici_id = $1 AND amac = $2
      ORDER BY olusturma_tarihi DESC, id DESC
      LIMIT 1
      FOR UPDATE`,
    [kullaniciId, amac],
    istemci,
  );
}

/** Bekleyen (geçerli) kodun gittiği adres: arayüz "kodu şu adrese gönderdik" diyebilsin */
export async function bekleyenKodAdresi(kullaniciId: number, amac: KodAmaci): Promise<string | null> {
  const s = await tekSatir<{ eposta: string }>(
    `SELECT eposta FROM dogrulama_kodu
      WHERE kullanici_id = $1 AND amac = $2 AND kullanilma_tarihi IS NULL AND son_kullanma > now()
      ORDER BY olusturma_tarihi DESC LIMIT 1`,
    [kullaniciId, amac],
  );
  return s?.eposta ?? null;
}

export async function denemeArtir(id: string, istemci: Istemci): Promise<number> {
  const s = await tekSatir<{ deneme: number }>(
    `UPDATE dogrulama_kodu SET deneme = deneme + 1 WHERE id = $1 RETURNING deneme`,
    [id],
    istemci,
  );
  return s?.deneme ?? 0;
}

export async function kodKullanildi(id: string, istemci: Istemci): Promise<void> {
  await sorgu(`UPDATE dogrulama_kodu SET kullanilma_tarihi = now() WHERE id = $1`, [id], istemci);
}
