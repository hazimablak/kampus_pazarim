import "server-only";
import { z } from "zod";
import { fiyatAyristir, SIKAYET_SEBEPLERI, URUN_DURUMLARI } from "@/lib/format";

// Pazaryeri formlarının sunucu doğrulaması. Aynı şemalar ileride REST uçlarında da kullanılır.

const EN_YUKSEK_FIYAT = 10_000_000;

/** "14.500,50" gibi Türkçe yazımı da kabul eden tutar alanı */
function tutarAlani(etiket: string, sifirOlabilir: boolean) {
  return z.union([z.string(), z.number()]).transform((girdi, ctx) => {
    const sayi = typeof girdi === "number" ? girdi : fiyatAyristir(girdi);
    if (sayi === null || !Number.isFinite(sayi)) {
      ctx.addIssue({ code: "custom", message: `${etiket} için geçerli bir tutar gir (ör. 450 veya 1.250,50).` });
      return z.NEVER;
    }
    if (sifirOlabilir ? sayi < 0 : sayi <= 0) {
      ctx.addIssue({
        code: "custom",
        message: `${etiket} ${sifirOlabilir ? "negatif olamaz" : "sıfırdan büyük olmalı"}.`,
      });
      return z.NEVER;
    }
    if (sayi > EN_YUKSEK_FIYAT) {
      ctx.addIssue({ code: "custom", message: `${etiket} en fazla 10.000.000 ₺ olabilir.` });
      return z.NEVER;
    }
    return Math.round(sayi * 100) / 100;
  });
}

const kimlik = (mesaj: string) => z.coerce.number({ error: mesaj }).int(mesaj).positive(mesaj);

/** Boş metni null'a çevirir (isteğe bağlı açıklama alanları) */
const istegeBagliMetin = (en: number, mesaj: string) =>
  z
    .string()
    .trim()
    .max(en, mesaj)
    .optional()
    .transform((s) => (s ? s : null));

export const ilanSemasi = z.object({
  baslik: z
    .string()
    .trim()
    .min(3, "Başlık en az 3 karakter olmalı.")
    .max(120, "Başlık en fazla 120 karakter olabilir."),
  aciklama: z.string().trim().max(3000, "Açıklama en fazla 3000 karakter olabilir.").default(""),
  fiyat: tutarAlani("Fiyat", true),
  kategoriId: kimlik("Kategori seç."),
  urunDurumu: z.enum(Object.keys(URUN_DURUMLARI) as [keyof typeof URUN_DURUMLARI], {
    error: "Ürünün durumunu seç.",
  }),
  gorseller: z
    .array(z.string().max(500))
    .min(1, "En az bir fotoğraf ekle.")
    .max(8, "En fazla 8 fotoğraf eklenebilir.")
    .refine((l) => new Set(l).size === l.length, "Aynı fotoğraf iki kez eklenmiş."),
});
export type IlanFormGirdisi = z.input<typeof ilanSemasi>;

export const teklifSemasi = z.object({
  tutar: tutarAlani("Teklif", false),
  mesaj: istegeBagliMetin(500, "Mesaj en fazla 500 karakter olabilir."),
});

// Türkiye 2016'dan beri yaz saati uygulamıyor: yerel saat her zaman UTC+3
const TURKIYE_OFSETI = "+03:00";

export const kabulSemasi = z.object({
  bulusmaNoktasiId: kimlik("Buluşma noktası seç."),
  bulusmaZamani: z
    .string({ error: "Buluşma zamanını seç." })
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Buluşma zamanını seç.")
    .transform((s) => new Date(`${s}:00${TURKIYE_OFSETI}`))
    .refine((d) => !Number.isNaN(d.getTime()), "Buluşma zamanı geçersiz.")
    .refine((d) => d.getTime() > Date.now() + 5 * 60 * 1000, "Buluşma zamanı en az birkaç dakika sonrası olmalı.")
    .refine(
      (d) => d.getTime() < Date.now() + 30 * 24 * 60 * 60 * 1000,
      "Buluşma en fazla 30 gün sonrası için ayarlanabilir.",
    ),
});

export const degerlendirmeSemasi = z.object({
  puan: z.coerce
    .number({ error: "1 ile 5 arasında bir puan seç." })
    .int("1 ile 5 arasında bir puan seç.")
    .min(1, "1 ile 5 arasında bir puan seç.")
    .max(5, "1 ile 5 arasında bir puan seç."),
  yorum: istegeBagliMetin(500, "Yorum en fazla 500 karakter olabilir."),
});

export const sikayetSemasi = z.object({
  sebep: z.enum(Object.keys(SIKAYET_SEBEPLERI) as [keyof typeof SIKAYET_SEBEPLERI], { error: "Bir sebep seç." }),
  aciklama: istegeBagliMetin(500, "Açıklama en fazla 500 karakter olabilir."),
});

/** URL'deki arama parametreleri; bozuk değerler hata vermez, yok sayılır (paylaşılan bağlantılar kırılmasın) */
export const aramaSemasi = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((s) => s || null),
  uni: z
    .union([z.literal("tum"), z.coerce.number().int().positive()])
    .optional()
    .catch(undefined),
  kategori: z.coerce.number().int().positive().optional().catch(undefined),
  min: z
    .string()
    .optional()
    .catch(undefined)
    .transform((s) => (s ? fiyatAyristir(s) : null)),
  max: z
    .string()
    .optional()
    .catch(undefined)
    .transform((s) => (s ? fiyatAyristir(s) : null)),
  sirala: z.enum(["yeni", "fiyat_artan", "fiyat_azalan"]).catch("yeni").default("yeni"),
  sayfa: z.coerce.number().int().min(1).max(1000).catch(1).default(1),
});
export type AramaGirdisi = z.input<typeof aramaSemasi>;
export type Arama = z.output<typeof aramaSemasi>;

export const universiteSemasi = z.object({
  ad: z.string().trim().min(3, "Üniversite adı en az 3 karakter olmalı.").max(150),
  sehir: z.string().trim().min(2, "Şehir gir.").max(60),
  epostaAlanAdi: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)*\.edu\.tr$/, "Alan adı ör. siirt.edu.tr biçiminde olmalı."),
});

export const kategoriSemasi = z.object({
  ad: z.string().trim().min(2, "Kategori adı en az 2 karakter olmalı.").max(60),
  ustKategoriId: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .or(z.literal("").transform(() => undefined))
    .transform((v) => v ?? null),
});

export const bulusmaNoktasiSemasi = z.object({
  universiteId: kimlik("Üniversite seç."),
  ad: z.string().trim().min(3, "Nokta adı en az 3 karakter olmalı.").max(100),
  aciklama: istegeBagliMetin(255, "Açıklama en fazla 255 karakter olabilir."),
});
