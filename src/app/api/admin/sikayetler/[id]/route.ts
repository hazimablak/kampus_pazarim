// PATCH /api/admin/sikayetler/{id} — { aksiyon: "ilani_engelle" | "kullaniciyi_askiya_al" | "reddet" }
// Aynı hedefe ait diğer açık şikâyetler de birlikte kapanır.
import * as admin from "@/server/servisler/admin";
import { govdeOku, kimlik, uc, veri } from "@/server/api-yardimci";

export const PATCH = uc(async ({ istek, aktor, yol }) => {
  const id = kimlik(yol.id, "Şikâyet");
  const { aksiyon } = await govdeOku(istek);
  await admin.sikayetiSonuclandir(aktor, id, aksiyon as admin.SikayetAksiyonu);
  return veri({ id, durum: aksiyon === "reddet" ? "reddedildi" : "islem_yapildi" });
});
