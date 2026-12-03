// GET /api/kategoriler — ana kategori ardından altları (ustKategoriId ile)
import { aramaSecenekleri } from "@/server/servisler/ilan";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async () => veri((await aramaSecenekleri()).kategoriler));
