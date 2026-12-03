// GET /api/auth/dogrulama — e-posta ve öğrenci doğrulama durumu
import { dogrulamaDurumu } from "@/server/servisler/dogrulama";
import { uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor }) => veri(await dogrulamaDurumu(aktor)));
