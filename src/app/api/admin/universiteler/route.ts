// GET  /api/admin/universiteler — kullanıcı ve ilan sayılarıyla
// POST /api/admin/universiteler — { ad, sehir, epostaAlanAdi }
import * as admin from "@/server/servisler/admin";
import { govdeOku, olusturuldu, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await admin.universiteler(aktor)));

export const POST = uc(async ({ istek, aktor }) => {
  const { id } = await admin.universiteKaydet(aktor, null, await govdeOku(istek));
  return olusturuldu({ id }, `/api/admin/universiteler/${id}`);
});
