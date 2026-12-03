// PATCH  /api/admin/kategoriler/{id} — { ad }
// DELETE /api/admin/kategoriler/{id} — ilanı ya da alt kategorisi varsa 409
import * as admin from "@/server/servisler/admin";
import { bos, govdeOku, kimlik, uc, veri } from "@/server/api-yardimci";

export const PATCH = uc(async ({ istek, aktor, yol }) => {
  const id = kimlik(yol.id, "Kategori");
  const { ad } = await govdeOku(istek);
  await admin.kategoriAdiDegistir(aktor, id, ad);
  return veri({ id, ad });
});

export const DELETE = uc(async ({ aktor, yol }) => {
  await admin.kategoriSil(aktor, kimlik(yol.id, "Kategori"));
  return bos();
});
