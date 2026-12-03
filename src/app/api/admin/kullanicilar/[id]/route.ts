// PATCH /api/admin/kullanicilar/{id} — { aktifMi: boolean }: askıya al (tüm oturumları kapanır) / geri aç
import * as admin from "@/server/servisler/admin";
import { UygulamaHatasi } from "@/server/hatalar";
import { govdeOku, kimlik, uc, veri } from "@/server/api-yardimci";

export const PATCH = uc(async ({ istek, aktor, yol }) => {
  const id = kimlik(yol.id, "Kullanıcı");
  const { aktifMi } = await govdeOku(istek);
  if (typeof aktifMi !== "boolean") {
    throw new UygulamaHatasi("DOGRULAMA", "aktifMi true ya da false olmalı.", { aktifMi: "true ya da false olmalı." });
  }
  await admin.kullaniciAktifligi(aktor, id, aktifMi);
  return veri({ id, aktifMi });
});
