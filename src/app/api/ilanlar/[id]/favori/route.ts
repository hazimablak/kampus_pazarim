// PUT /api/ilanlar/{id}/favori — favoriye ekle · DELETE — çıkar (ikisi de idempotent)
import { favoriAyarla } from "@/server/servisler/ilan";
import { bos, kimlik, uc } from "@/server/api-yardimci";

export const PUT = uc(async ({ aktor, yol }) => {
  await favoriAyarla(aktor, kimlik(yol.id, "İlan"), true);
  return bos();
});

export const DELETE = uc(async ({ aktor, yol }) => {
  await favoriAyarla(aktor, kimlik(yol.id, "İlan"), false);
  return bos();
});
