// DELETE /api/ben — { sifre, onay: "evet" }: hesabı siler (kişisel veriler anonimleşir)
import * as hesap from "@/server/servisler/hesap";
import { bos, govdeOku, oturumCereziniSil, uc } from "@/server/api-yardimci";

export const DELETE = uc(async ({ istek, aktor }) => {
  await hesap.hesabiSil(aktor, await govdeOku(istek));
  return oturumCereziniSil(bos());
});
