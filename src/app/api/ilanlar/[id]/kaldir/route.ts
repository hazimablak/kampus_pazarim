// POST /api/ilanlar/{id}/kaldir — aktif → kaldirildi (bekleyen teklifler reddedilir)
import * as ilan from "@/server/servisler/ilan";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "İlan");
  await ilan.ilanKaldir(aktor, id);
  return veri({ id, durum: "kaldirildi" });
});
