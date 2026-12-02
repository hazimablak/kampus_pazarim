import "server-only";
import type { z } from "zod";
import { UygulamaHatasi } from "@/server/hatalar";

/** zod şemasıyla doğrular; hata varsa ilk mesajı ve alan bazlı mesajları taşıyan DOGRULAMA hatası fırlatır */
export function dogrula<T extends z.ZodType>(sema: T, girdi: unknown): z.infer<T> {
  const sonuc = sema.safeParse(girdi);
  if (sonuc.success) return sonuc.data;
  const alanlar: Record<string, string> = {};
  for (const sorun of sonuc.error.issues) {
    const alan = sorun.path.join(".");
    if (alan && !alanlar[alan]) alanlar[alan] = sorun.message;
  }
  throw new UygulamaHatasi("DOGRULAMA", sonuc.error.issues[0]?.message ?? "Geçersiz veri.", alanlar);
}

/** FormData → düz nesne (yalnızca metin alanları) */
export function formNesnesi(fd: FormData): Record<string, string> {
  const nesne: Record<string, string> = {};
  fd.forEach((deger, anahtar) => {
    if (typeof deger === "string") nesne[anahtar] = deger;
  });
  return nesne;
}
