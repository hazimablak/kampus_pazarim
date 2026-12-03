// POST /api/auth/dogrulama/ogrenci — { kod }: okul adresini doğrular → "Doğrulanmış öğrenci"
import * as d from "@/server/servisler/dogrulama";
import { bos, govdeOku, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor }) => {
  await d.ogrenciDogrula(aktor, await govdeOku(istek));
  return bos();
});
