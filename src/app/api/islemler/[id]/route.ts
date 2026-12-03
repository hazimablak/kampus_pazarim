// GET /api/islemler/{id} — alım-satım kaydı (yalnızca iki taraf)
import * as teklif from "@/server/servisler/teklif";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor, yol }) =>
  veri(await teklif.islemGetir(aktor, kimlik(yol.id, "Alım-satım kaydı"))),
);
