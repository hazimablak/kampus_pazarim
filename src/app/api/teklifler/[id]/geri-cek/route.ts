// POST /api/teklifler/{id}/geri-cek — teklifi veren
import * as teklif from "@/server/servisler/teklif";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "Teklif");
  await teklif.teklifGeriCek(aktor, id);
  return veri({ id, durum: "geri_cekildi" });
});
