// POST /api/auth/sifre-sifirlama/kod — { eposta }: adres kayıtlı olsun olmasın aynı cevap (204)
import * as d from "@/server/servisler/dogrulama";
import { bos, govdeOku, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, baglam }) => {
  await d.sifreKoduGonder(await govdeOku(istek), baglam);
  return bos();
});
