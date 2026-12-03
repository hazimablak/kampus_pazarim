// GET /api/ben/ilanlar — kendi ilanlarım (her durumda)
import { ilanlarim } from "@/server/servisler/ilan";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await ilanlarim(aktor)));
