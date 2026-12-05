// GET  /api/ilanlar/{id}/teklifler — ilan sahibi gelen teklifleri görür
// POST /api/ilanlar/{id}/teklifler — { tutar, mesaj? }: teklif verir (e-postası doğrulanmış, sahibi değil)
import * as teklif from "@/server/servisler/teklif";
import { govdeOku, kimlik, olusturuldu, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor, yol }) =>
  veri(await teklif.ilaninGelenTeklifleri(aktor, kimlik(yol.id, "İlan"))),
);

export const POST = uc(async ({ istek, aktor, yol }) => {
  const ilanId = kimlik(yol.id, "İlan");
  const { id } = await teklif.teklifVer(aktor, ilanId, await govdeOku(istek));
  return olusturuldu({ id, ilanId, durum: "beklemede" }, "/api/ben/teklifler");
});
