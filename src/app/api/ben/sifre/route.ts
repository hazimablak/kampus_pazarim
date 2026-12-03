// POST /api/ben/sifre — { mevcutSifre, yeniSifre, yeniSifreTekrar }: diğer cihazlardaki oturumlar kapanır
import * as hesap from "@/server/servisler/hesap";
import { aktorGerekli } from "@/server/auth/yetki";
import { govdeOku, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor, token }) => {
  aktorGerekli(aktor);
  return veri(await hesap.sifreDegistir(aktor, await govdeOku(istek), token ?? ""));
});
