// POST /api/islemler/{id}/degerlendirme — { puan: 1-5, yorum? } (tamamlanmış işlemde, her taraf bir kez)
import * as teklif from "@/server/servisler/teklif";
import { govdeOku, kimlik, olusturuldu, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor, yol }) => {
  const id = kimlik(yol.id, "Alım-satım kaydı");
  await teklif.degerlendir(aktor, id, await govdeOku(istek));
  return olusturuldu(await teklif.islemGetir(aktor, id), `/api/islemler/${id}`);
});
