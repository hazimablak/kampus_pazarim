// PATCH  /api/admin/universiteler/{id} — { ad, sehir, epostaAlanAdi } (kullanıcısı varsa alan adı değişmez)
// DELETE /api/admin/universiteler/{id} — kullanıcısı varsa 409
import * as admin from "@/server/servisler/admin";
import { bos, govdeOku, kimlik, uc, veri } from "@/server/api-yardimci";

export const PATCH = uc(async ({ istek, aktor, yol }) =>
  veri(await admin.universiteKaydet(aktor, kimlik(yol.id, "Üniversite"), await govdeOku(istek))),
);

export const DELETE = uc(async ({ aktor, yol }) => {
  await admin.universiteSil(aktor, kimlik(yol.id, "Üniversite"));
  return bos();
});
