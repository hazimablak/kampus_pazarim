// POST /api/auth/dogrulama/eposta/kod — giriş e-postasına yeni kod gönderir
import * as d from "@/server/servisler/dogrulama";
import { uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ aktor }) => veri(await d.epostaKoduGonder(aktor)));
