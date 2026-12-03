// POST /api/ben/bildirimler/okundu — { ids?: number[] } (verilmezse hepsi)
import { okunduSay } from "@/server/servisler/bildirim";
import { UygulamaHatasi } from "@/server/hatalar";
import { bos, govdeOku, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor }) => {
  const { ids } = await govdeOku(istek);
  if (ids !== undefined && !(Array.isArray(ids) && ids.every((i) => typeof i === "number"))) {
    throw new UygulamaHatasi("DOGRULAMA", "ids bir sayı dizisi olmalı.", { ids: "Sayı dizisi olmalı." });
  }
  await okunduSay(aktor, (ids as number[] | undefined) ?? null);
  return bos();
});
