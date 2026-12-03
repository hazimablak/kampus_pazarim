// GET /api/kullanicilar/{id} — herkese açık profil (e-posta yok)
import { profilGoruntule } from "@/server/servisler/hesap";
import { kimlik, uc, veri } from "@/server/api-yardimci";

export const GET = uc(async ({ aktor, yol }) => veri(await profilGoruntule(aktor, kimlik(yol.id, "Kullanıcı"))));
