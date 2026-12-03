// GET /api/ben/bildirimler — son 50 bildirim + okunmamış sayısı
import { bildirimlerim, okunmamisSayisi } from "@/server/servisler/bildirim";
import { liste, uc } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => {
  const [b, okunmamis] = await Promise.all([bildirimlerim(aktor), okunmamisSayisi(aktor)]);
  return liste(b, { sayfa: 1, sayfaBoyutu: 50, toplam: b.length, okunmamis });
});
