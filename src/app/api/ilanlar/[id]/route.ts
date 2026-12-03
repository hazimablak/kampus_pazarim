// GET    /api/ilanlar/{id} — kaldırılmış/engellenmiş ilan sahibi ve yönetici dışında 404
// PATCH  /api/ilanlar/{id} — sahibi, yalnızca satıştayken; gönderilmeyen alanlar aynı kalır
// DELETE /api/ilanlar/{id} — sahibi; alım-satım geçmişi varsa 409
import * as ilan from "@/server/servisler/ilan";
import { bos, govdeOku, kimlik, uc, veri } from "@/server/api-yardimci";

async function ilanCevabi(aktor: Parameters<typeof ilan.ilanGoruntule>[0], id: number) {
  const s = await ilan.ilanGoruntule(aktor, id);
  return veri({ ...s.ilan, sahibiMi: s.sahibiMi, favorideMi: s.favorideMi });
}

export const GET = uc(async ({ aktor, yol }) => ilanCevabi(aktor, kimlik(yol.id, "İlan")));

export const PATCH = uc(async ({ istek, aktor, yol }) => {
  const id = kimlik(yol.id, "İlan");
  await ilan.ilanKismenDuzenle(aktor, id, await govdeOku(istek));
  return ilanCevabi(aktor, id);
});

export const DELETE = uc(async ({ aktor, yol }) => {
  await ilan.ilanSil(aktor, kimlik(yol.id, "İlan"));
  return bos();
});
