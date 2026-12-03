// POST /api/auth/dogrulama/eposta — { kod }: giriş e-postasını doğrular
import * as d from "@/server/servisler/dogrulama";
import { govdeOku, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor }) => veri(await d.epostaDogrula(aktor, await govdeOku(istek))));
