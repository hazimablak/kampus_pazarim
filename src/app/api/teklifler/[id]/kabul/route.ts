// POST /api/teklifler/{id}/kabul — { bulusmaNoktasiId, bulusmaZamani: "YYYY-MM-DDTHH:mm" (TR saati) }
// Diğer bekleyen teklifler reddedilir, ilan rezerve olur; cevap oluşan alım-satım kaydıdır.
import * as teklif from "@/server/servisler/teklif";
import { govdeOku, kimlik, olusturuldu, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor, yol }) => {
  const { islemId } = await teklif.teklifKabulEt(aktor, kimlik(yol.id, "Teklif"), await govdeOku(istek));
  return olusturuldu(await teklif.islemGetir(aktor, islemId), `/api/islemler/${islemId}`);
});
