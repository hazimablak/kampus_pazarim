// GET /api/ben/islemler — alım-satımlarım (bekleyenler üstte)
import { alimSatimlarim } from "@/server/servisler/teklif";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await alimSatimlarim(aktor)));
