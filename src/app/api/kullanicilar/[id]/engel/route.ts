// PUT /api/kullanicilar/{id}/engel — engelle · DELETE — engeli kaldır
import * as hesap from "@/server/servisler/hesap";
import { bos, kimlik, uc } from "@/server/api-yardimci";

export const PUT = uc(async ({ aktor, yol }) => {
  await hesap.kullaniciyiEngelle(aktor, kimlik(yol.id, "Kullanıcı"));
  return bos();
});

export const DELETE = uc(async ({ aktor, yol }) => {
  await hesap.engeliKaldir(aktor, kimlik(yol.id, "Kullanıcı"));
  return bos();
});
