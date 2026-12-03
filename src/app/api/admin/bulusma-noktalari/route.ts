// GET  /api/admin/bulusma-noktalari — tüm kampüsler, kullanım sayısıyla
// POST /api/admin/bulusma-noktalari — { universiteId, ad, aciklama? }
import * as admin from "@/server/servisler/admin";
import { govdeOku, olusturuldu, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await admin.bulusmaNoktalari(aktor)));

export const POST = uc(async ({ istek, aktor }) => {
  const { id } = await admin.bulusmaNoktasiEkle(aktor, await govdeOku(istek));
  return olusturuldu({ id }, `/api/admin/bulusma-noktalari/${id}`);
});
