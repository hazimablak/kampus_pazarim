// GET /api/universiteler/{id}/bulusma-noktalari — kampüsteki güvenli buluşma noktaları
import { kampusBulusmaNoktalari } from "@/server/servisler/teklif";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ yol }) => veri(await kampusBulusmaNoktalari(kimlik(yol.id, "Üniversite"))));
