// POST /api/teklifler/{id}/reddet — ilan sahibi
import * as teklif from "@/server/servisler/teklif";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "Teklif");
  await teklif.teklifReddet(aktor, id);
  return veri({ id, durum: "reddedildi" });
});
