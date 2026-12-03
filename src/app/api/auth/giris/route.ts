// POST /api/auth/giris — oturum açar. Başarısız denemeler sayılır: 5. denemeden sonra 429.
import * as auth from "@/server/servisler/auth";
import { govdeOku, oturumCereziEkle, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, baglam }) => {
  const { token } = await auth.girisYap(await govdeOku(istek), baglam);
  return oturumCereziEkle(veri(await auth.oturumuCoz(token)), token);
});
