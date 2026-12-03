// GET /api/admin/sikayetler?durum=acik|kapali
import * as admin from "@/server/servisler/admin";
import { sorguParametreleri, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ istek, aktor }) => {
  const durum = sorguParametreleri(istek).durum === "kapali" ? "kapali" : "acik";
  return veri(await admin.sikayetler(aktor, durum));
});
