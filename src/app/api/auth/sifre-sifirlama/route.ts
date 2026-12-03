// POST /api/auth/sifre-sifirlama — { eposta, kod, yeniSifre, yeniSifreTekrar }: eski oturumlar kapanır, yenisi açılır
import * as auth from "@/server/servisler/auth";
import * as d from "@/server/servisler/dogrulama";
import { govdeOku, oturumCereziEkle, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, baglam }) => {
  const { token } = await d.sifreSifirla(await govdeOku(istek), baglam);
  return oturumCereziEkle(veri(await auth.oturumuCoz(token)), token);
});
