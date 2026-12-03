// POST /api/islemler/{id}/tamamla — teslim edildi (taraflardan biri)
import * as teklif from "@/server/servisler/teklif";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "Alım-satım kaydı");
  await teklif.islemiTamamla(aktor, id);
  return veri(await teklif.islemGetir(aktor, id));
});
