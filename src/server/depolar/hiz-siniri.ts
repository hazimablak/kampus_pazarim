import "server-only";
import { sorgu, tekSatir } from "@/server/db";

// Sabit pencereli sayaç (PROJE_PLANI.md §6.2). Tek atomik sorgu: eşzamanlı isteklerde sayaç kaybolmaz, Redis gerekmez.

export type SayacDurumu = { sayac: number; kalan_saniye: number };

/** Sayacı bir artırır; pencere dolmuşsa yeni pencereyi 1'den başlatır */
export async function sayacArtir(anahtar: string, pencereSaniye: number): Promise<SayacDurumu> {
  const satir = await tekSatir<SayacDurumu>(
    `INSERT INTO hiz_siniri (anahtar, pencere_baslangic, sayac)
     VALUES ($1, now(), 1)
     ON CONFLICT (anahtar) DO UPDATE SET
       sayac = CASE WHEN hiz_siniri.pencere_baslangic <= now() - make_interval(secs => $2)
                    THEN 1 ELSE hiz_siniri.sayac + 1 END,
       pencere_baslangic = CASE WHEN hiz_siniri.pencere_baslangic <= now() - make_interval(secs => $2)
                    THEN now() ELSE hiz_siniri.pencere_baslangic END
     RETURNING sayac,
               GREATEST(0, ceil(extract(epoch FROM pencere_baslangic + make_interval(secs => $2) - now())))::int
                 AS kalan_saniye`,
    [anahtar, pencereSaniye],
  );
  return satir!;
}

/** Sayacı artırmadan okur (pencere dolmuşsa 0) */
export async function sayacOku(anahtar: string, pencereSaniye: number): Promise<SayacDurumu> {
  const satir = await tekSatir<SayacDurumu>(
    `SELECT sayac,
            GREATEST(0, ceil(extract(epoch FROM pencere_baslangic + make_interval(secs => $2) - now())))::int
              AS kalan_saniye
       FROM hiz_siniri
      WHERE anahtar = $1 AND pencere_baslangic > now() - make_interval(secs => $2)`,
    [anahtar, pencereSaniye],
  );
  return satir ?? { sayac: 0, kalan_saniye: 0 };
}

export async function sayacSifirla(anahtar: string): Promise<void> {
  await sorgu(`DELETE FROM hiz_siniri WHERE anahtar = $1`, [anahtar]);
}
