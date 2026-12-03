// GET /api/universiteler
import { aramaSecenekleri } from "@/server/servisler/ilan";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async () => veri((await aramaSecenekleri()).universiteler));
