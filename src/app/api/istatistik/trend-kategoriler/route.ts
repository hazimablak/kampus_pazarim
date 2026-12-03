// GET /api/istatistik/trend-kategoriler?uni= — üniversite bazında son 7 günün trend ana kategorileri
import { trendKategoriler } from "@/server/servisler/ilan";
import { sorguParametreleri, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ istek }) => {
  const uni = Number(sorguParametreleri(istek).uni);
  return veri(await trendKategoriler(Number.isSafeInteger(uni) && uni > 0 ? uni : null));
});
