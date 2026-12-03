// POST /api/auth/cikis — bu cihazdaki oturumu kapatır
import * as auth from "@/server/servisler/auth";
import { aktorGerekli } from "@/server/auth/yetki";
import { bos, oturumCereziniSil, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor, token }) => {
  aktorGerekli(aktor);
  await auth.cikisYap(token);
  return oturumCereziniSil(bos());
});
