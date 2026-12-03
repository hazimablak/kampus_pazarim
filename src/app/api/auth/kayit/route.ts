// POST /api/auth/kayit — hesap açar, oturum çerezini yazar. Doğrulama kodu e-postaya gider.
import * as auth from "@/server/servisler/auth";
import { govdeOku, oturumCereziEkle, olusturuldu, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, baglam }) => {
  const { token } = await auth.kayitOl(await govdeOku(istek), baglam);
  return oturumCereziEkle(olusturuldu(await auth.oturumuCoz(token), "/api/auth/ben"), token);
});
