// GET /api/ben/favoriler
import { favorilerim } from "@/server/servisler/ilan";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await favorilerim(aktor)));
