// GET /api/admin/ozet — sayılar ve üniversite bazında istatistik
import { ozet } from "@/server/servisler/admin";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await ozet(aktor)));
