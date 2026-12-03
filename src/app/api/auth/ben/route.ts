// GET /api/auth/ben — oturum açmış kullanıcı (e-posta ve doğrulama durumu dahil; yalnızca kendisine)
import * as auth from "@/server/servisler/auth";
import { UygulamaHatasi } from "@/server/hatalar";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ token }) => {
  const k = await auth.oturumuCoz(token);
  if (!k) throw new UygulamaHatasi("OTURUM_YOK", "Önce giriş yapmalısın.");
  return veri(k);
});
