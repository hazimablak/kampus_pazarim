// POST /api/ilanlar/{id}/yayinla — kaldirildi → aktif
import * as ilan from "@/server/servisler/ilan";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "İlan");
  await ilan.ilanYayinla(aktor, id);
  return veri({ id, durum: "aktif" });
});
