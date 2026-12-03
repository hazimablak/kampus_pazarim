// GET /api/ben/teklifler — { verdiklerim, gelenler }
import { tekliflerim } from "@/server/servisler/teklif";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await tekliflerim(aktor)));
