// GET  /api/ilanlar — arama: q, uni (sayı | "tum"), kategori, min, max, sirala, sayfa
// POST /api/ilanlar — ilan oluşturur (e-postası doğrulanmış hesap). Fotoğraflar önce POST /api/yukleme ile yüklenir.
import * as ilan from "@/server/servisler/ilan";
import { govdeOku, liste, olusturuldu, sorguParametreleri, uc } from "@/server/api-yardimci";

export const GET = uc(async ({ istek, aktor }) => {
  const r = await ilan.ilanAra(aktor, sorguParametreleri(istek));
  return liste(r.ilanlar, { sayfa: r.sayfa, sayfaBoyutu: ilan.SAYFA_BOYUTU, toplam: r.toplam });
});

export const POST = uc(async ({ istek, aktor }) => {
  const { id } = await ilan.ilanOlustur(aktor, await govdeOku(istek));
  return olusturuldu((await ilan.ilanGoruntule(aktor, id)).ilan, `/api/ilanlar/${id}`);
});
