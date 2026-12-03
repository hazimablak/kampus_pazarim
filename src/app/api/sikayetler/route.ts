// POST /api/sikayetler — { ilanId | kullaniciId, sebep, aciklama? }
import { sikayetEt } from "@/server/servisler/hesap";
import { UygulamaHatasi } from "@/server/hatalar";
import { govdeOku, olusturuldu, uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor }) => {
  const { ilanId, kullaniciId, ...girdi } = await govdeOku(istek);
  const tamSayi = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
  if (tamSayi(ilanId) === tamSayi(kullaniciId)) {
    throw new UygulamaHatasi("DOGRULAMA", "Ya ilanId ya da kullaniciId gönder (biri, pozitif tam sayı).");
  }
  const hedef = tamSayi(ilanId) ? { ilanId: ilanId as number } : { kullaniciId: kullaniciId as number };
  await sikayetEt(aktor, hedef, girdi);
  return olusturuldu({ ...hedef, durum: "acik" }, "/api/sikayetler");
});
