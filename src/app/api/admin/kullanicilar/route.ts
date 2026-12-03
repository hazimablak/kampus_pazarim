// GET /api/admin/kullanicilar?q=&sayfa= — ad veya e-postada arama
import * as admin from "@/server/servisler/admin";
import { liste, sorguParametreleri, uc } from "@/server/api-yardimci";

export const GET = uc(async ({ istek, aktor }) => {
  const p = sorguParametreleri(istek);
  const r = await admin.kullanicilar(aktor, p.q ?? null, Number(p.sayfa ?? 1));
  const satirlar = r.satirlar.map(({ toplam, ...k }) => (void toplam, k));
  return liste(satirlar, { sayfa: r.sayfa, sayfaBoyutu: admin.KULLANICI_SAYFA_BOYUTU, toplam: r.toplam });
});
