// POST /api/auth/tum-oturumlari-kapat — bu cihaz dahil tüm cihazlardaki oturumları kapatır
import * as auth from "@/server/servisler/auth";
import { bos, oturumCereziniSil, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor }) => {
  await auth.tumOturumlariKapat(aktor);
  return oturumCereziniSil(bos());
});
