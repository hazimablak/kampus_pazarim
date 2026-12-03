// POST /api/islemler/{id}/iptal — buluşma iptal (ilan tekrar satışa çıkar)
import * as teklif from "@/server/servisler/teklif";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "Alım-satım kaydı");
  await teklif.islemiIptalEt(aktor, id);
  return veri(await teklif.islemGetir(aktor, id));
});
