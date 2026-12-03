// POST /api/auth/dogrulama/ogrenci/kod — { ogrenciEposta }: okul adresine kod gönderir
import * as d from "@/server/servisler/dogrulama";
import { govdeOku, uc, veri } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor }) => veri(await d.ogrenciKoduGonder(aktor, await govdeOku(istek))));
