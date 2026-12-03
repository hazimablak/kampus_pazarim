// PATCH  /api/admin/bulusma-noktalari/{id} — { ad, aciklama? }
// DELETE /api/admin/bulusma-noktalari/{id} — eski işlemlerdeki nokta bilgisi boşalır
import * as admin from "@/server/servisler/admin";
import { bos, govdeOku, kimlik, uc, veri } from "@/server/api-yardimci";

export const PATCH = uc(async ({ istek, aktor, yol }) => {
  const id = kimlik(yol.id, "Buluşma noktası");
  await admin.bulusmaNoktasiGuncelle(aktor, id, await govdeOku(istek));
  return veri({ id });
});

export const DELETE = uc(async ({ aktor, yol }) => {
  await admin.bulusmaNoktasiSil(aktor, kimlik(yol.id, "Buluşma noktası"));
  return bos();
});
