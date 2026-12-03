// POST /api/admin/ilanlar/{id}/engelle — yönetici ilanı yayından kaldırır (sahibi tekrar yayınlayamaz)
import { ilanEngelle } from "@/server/servisler/ilan";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, yol }) => {
  const id = kimlik(yol.id, "İlan");
  await ilanEngelle(aktor, id);
  return veri({ id, durum: "engellendi" });
});
