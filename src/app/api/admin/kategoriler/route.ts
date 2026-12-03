// GET  /api/admin/kategoriler — ağaç, ilan sayılarıyla
// POST /api/admin/kategoriler — { ad, ustKategoriId? }
import * as admin from "@/server/servisler/admin";
import { govdeOku, olusturuldu, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await admin.kategoriler(aktor)));

export const POST = uc(async ({ istek, aktor }) => {
  const { id } = await admin.kategoriEkle(aktor, await govdeOku(istek));
  return olusturuldu({ id }, `/api/admin/kategoriler/${id}`);
});
