// GET /api/istatistik/populer?uni= — son 7 günde en çok görüntülenen aktif ilanlar (uni yoksa tüm kampüsler)
import { populerIlanlar } from "@/server/servisler/ilan";
import { sorguParametreleri, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ istek }) => {
  const uni = Number(sorguParametreleri(istek).uni);
  return veri(await populerIlanlar(Number.isSafeInteger(uni) && uni > 0 ? uni : null));
});
