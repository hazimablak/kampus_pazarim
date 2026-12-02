import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { UygulamaHatasi } from "@/server/hatalar";

// Görsel dosya deposu. Canlıda Vercel Blob; yerel geliştirmede public/yuklemeler; testte bellek.
// Servisler yalnızca bu arayüzü bilir (PROJE_PLANI.md §10: "Vercel Blob testlerde sahte uygulanır").

export type GorselTuru = "image/jpeg" | "image/png" | "image/webp";
const UZANTI: Record<GorselTuru, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

type Surucu = {
  kaydet(ad: string, veri: Buffer, tur: GorselTuru): Promise<string>;
  sil(urller: string[]): Promise<void>;
  /** Bu sürücünün ürettiği bir adres mi? İlan formundan gelen adresler buna göre kabul edilir */
  bizimMi(url: string): boolean;
};

const BLOB_ADRESI = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/ilanlar\/[A-Za-z0-9._-]+$/;
const YEREL_ADRES = /^\/yuklemeler\/[A-Za-z0-9._-]+$/;
// Demo verisindeki örnek görseller uygulamayla birlikte gelen sabit dosyalardır (public/demo)
const DEMO_ADRESI = /^\/demo\/[A-Za-z0-9._-]+$/;

const blobSurucusu: Surucu = {
  async kaydet(ad, veri, tur) {
    const { put } = await import("@vercel/blob");
    const sonuc = await put(`ilanlar/${ad}`, veri, {
      access: "public",
      contentType: tur,
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 365, // içerik değişmez (her yüklemenin adı yeni)
    });
    return sonuc.url;
  },
  async sil(urller) {
    const silinecek = urller.filter((u) => BLOB_ADRESI.test(u));
    if (!silinecek.length) return;
    const { del } = await import("@vercel/blob");
    await del(silinecek);
  },
  bizimMi: (url) => BLOB_ADRESI.test(url),
};

const YEREL_KLASOR = path.join(process.cwd(), "public", "yuklemeler");
const yerelSurucu: Surucu = {
  async kaydet(ad, veri) {
    await mkdir(YEREL_KLASOR, { recursive: true });
    await writeFile(path.join(YEREL_KLASOR, ad), veri);
    return `/yuklemeler/${ad}`;
  },
  async sil(urller) {
    for (const u of urller.filter((x) => YEREL_ADRES.test(x))) {
      await unlink(path.join(YEREL_KLASOR, path.basename(u))).catch(() => undefined);
    }
  },
  bizimMi: (url) => YEREL_ADRES.test(url),
};

const bellek = new Map<string, Buffer>();
const bellekSurucusu: Surucu = {
  async kaydet(ad, veri) {
    bellek.set(ad, veri);
    return `/yuklemeler/${ad}`;
  },
  async sil(urller) {
    for (const u of urller) bellek.delete(path.basename(u));
  },
  bizimMi: (url) => YEREL_ADRES.test(url) && bellek.has(path.basename(url)),
};

function surucu(): Surucu {
  if (process.env.DEPOLAMA === "bellek") return bellekSurucusu;
  if (process.env.BLOB_READ_WRITE_TOKEN) return blobSurucusu;
  if (process.env.NODE_ENV !== "production") return yerelSurucu;
  throw new UygulamaHatasi("SUNUCU", "Görsel yükleme şu an kullanılamıyor. Lütfen daha sonra tekrar dene.");
}

export const EN_BUYUK_GORSEL = 4 * 1024 * 1024; // istemci zaten küçültüp gönderiyor; Vercel gövde sınırı 4.5 MB

/** Dosyanın gerçek türünü ilk baytlarından anlar; tarayıcının söylediği türe güvenilmez */
export function gorselTuruBul(veri: Buffer): GorselTuru | null {
  if (veri.length >= 3 && veri[0] === 0xff && veri[1] === 0xd8 && veri[2] === 0xff) return "image/jpeg";
  if (veri.length >= 8 && veri.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (veri.length >= 12 && veri.toString("ascii", 0, 4) === "RIFF" && veri.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function gorselKaydet(veri: Buffer): Promise<string> {
  if (veri.length === 0) throw new UygulamaHatasi("DOGRULAMA", "Dosya boş.");
  if (veri.length > EN_BUYUK_GORSEL) throw new UygulamaHatasi("DOGRULAMA", "Görsel en fazla 4 MB olabilir.");
  const tur = gorselTuruBul(veri);
  if (!tur) throw new UygulamaHatasi("DOGRULAMA", "Yalnızca JPEG, PNG veya WebP görsel yüklenebilir.");
  // Tahmin edilemeyen ad: başkasının yüklemesinin adresi bulunamaz, aynı ad çakışmaz
  return surucu().kaydet(`${randomUUID()}.${UZANTI[tur]}`, veri, tur);
}

/** Silme başarısız olsa bile kullanıcı işlemi bozulmasın: sadece loglanır */
export async function gorselleriKaldir(urller: string[]): Promise<void> {
  if (!urller.length) return;
  try {
    await surucu().sil(urller);
  } catch (hata) {
    console.error("Görseller dosya deposundan silinemedi:", hata);
  }
}

export function gorselAdresiGecerliMi(url: string): boolean {
  if (DEMO_ADRESI.test(url)) return true;
  try {
    return surucu().bizimMi(url);
  } catch {
    return false;
  }
}
