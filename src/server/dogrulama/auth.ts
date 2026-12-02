import "server-only";
import { z } from "zod";

// Sunucu tarafı doğrulama: tarayıcıdaki "required" gibi kontroller atlatılabilir, asıl kontrol burada.

/** Şifre kuralı kayıtta ve şifre değiştirmede aynı */
export const sifreKurali = z
  .string()
  .min(8, "Şifre en az 8 karakter olmalı.")
  // bcrypt 72 bayttan sonrasını yok sayar; Türkçe karakterler 2 bayt olduğu için bayt üzerinden ölçülür
  .refine((s) => Buffer.byteLength(s, "utf8") <= 72, "Şifre çok uzun.")
  .regex(/\p{L}/u, "Şifre en az bir harf içermeli.")
  .regex(/\d/, "Şifre en az bir rakam içermeli.");

export const kayitSemasi = z.object({
  adSoyad: z.string().trim().min(3, "Ad soyad en az 3 karakter olmalı.").max(100, "Ad soyad en fazla 100 karakter."),
  eposta: z.string().trim().toLowerCase().max(150).pipe(z.email("Geçerli bir e-posta adresi gir.")),
  sifre: sifreKurali,
  universiteId: z.coerce.number().int().positive("Üniversite seç."),
});
export type KayitGirdisi = z.input<typeof kayitSemasi>;

export const girisSemasi = z.object({
  eposta: z.string().trim().toLowerCase().max(150).pipe(z.email("Geçerli bir e-posta adresi gir.")),
  sifre: z.string().min(1, "Şifreni gir.").max(200),
});
export type GirisGirdisi = z.input<typeof girisSemasi>;

/** Girişten sonra yalnızca site içi yola dön (open redirect açığına karşı) */
export function guvenliDonusYolu(yol: string | null | undefined): string {
  if (!yol || !yol.startsWith("/") || yol.startsWith("//") || yol.startsWith("/\\")) return "/";
  return yol;
}

export const sifreDegistirSemasi = z
  .object({
    mevcutSifre: z.string().min(1, "Mevcut şifreni gir.").max(200),
    yeniSifre: sifreKurali,
    yeniSifreTekrar: z.string(),
  })
  .refine((v) => v.yeniSifre === v.yeniSifreTekrar, { message: "Yeni şifreler aynı değil.", path: ["yeniSifreTekrar"] })
  .refine((v) => v.yeniSifre !== v.mevcutSifre, { message: "Yeni şifre eskisiyle aynı olamaz.", path: ["yeniSifre"] });

export const hesapSilSemasi = z.object({
  sifre: z.string().min(1, "Onaylamak için şifreni gir.").max(200),
  onay: z.literal("evet", { error: "Silme işlemini onaylamak için kutuyu işaretle." }),
});
