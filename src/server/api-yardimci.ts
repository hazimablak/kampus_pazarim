import "server-only";
import { NextResponse } from "next/server";
import { OTURUM_CEREZI } from "@/server/auth/token";
import type { Aktor } from "@/server/auth/yetki";
import { HTTP_DURUMU, pgHatasiCevir, UygulamaHatasi } from "@/server/hatalar";
import { aktoreCevir, oturumuCoz, type IstekBaglami } from "@/server/servisler/auth";

// REST uçları için ortak yardımcılar (PROJE_PLANI.md §8). Uçlar ince kalır: istek → servis → JSON.
// Oturum çerezi Request'in kendisinden okunur (next/headers değil): uçlar Next.js dışında, testte de çağrılabilir.

// ---------------------------------------------------------------- Hata ve CSRF

export function hataCevabi(e: unknown): NextResponse {
  const h = pgHatasiCevir(e);
  return NextResponse.json(
    { hata: { kod: h.kod, mesaj: h.message, ...(h.alanlar ? { alanlar: h.alanlar } : {}) } },
    { status: HTTP_DURUMU[h.kod] },
  );
}

/**
 * CSRF: değiştiren isteklerde Origin başlığı varsa sitenin kendi adresi olmalı.
 * Postman gibi araçlar Origin göndermez; tarayıcı gönderir. Oturum çerezi zaten sameSite=lax.
 */
export function originKontrol(istek: Request): void {
  const origin = istek.headers.get("origin");
  if (!origin) return;
  const host = istek.headers.get("x-forwarded-host") ?? istek.headers.get("host") ?? new URL(istek.url).host;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new UygulamaHatasi("YETKI_YOK", "İstek kaynağı geçersiz.");
  }
  if (!host || originHost !== host) throw new UygulamaHatasi("YETKI_YOK", "Bu istek başka bir siteden geldi.");
}

// ---------------------------------------------------------------- Cevaplar

/** Veritabanı alan adları (snake_case) → JSON alan adları (camelCase); Date ISO metnine çevrilir */
export function deveDuzeni(deger: unknown): unknown {
  if (Array.isArray(deger)) return deger.map(deveDuzeni);
  if (deger instanceof Date) return deger.toISOString();
  if (deger instanceof Set) return [...deger].map(deveDuzeni);
  if (deger && typeof deger === "object") {
    return Object.fromEntries(
      Object.entries(deger).map(([k, v]) => [
        k.replace(/_([a-z0-9])/g, (_, h: string) => h.toUpperCase()),
        deveDuzeni(v),
      ]),
    );
  }
  return deger;
}

/** 200 (veya verilen durum) + { veri } */
export function veri(v: unknown, durum = 200): NextResponse {
  return NextResponse.json({ veri: deveDuzeni(v) }, { status: durum });
}

/** Sayfalı liste: { veri, sayfa, sayfaBoyutu, toplam } */
export function liste(
  v: unknown[],
  s: { sayfa: number; sayfaBoyutu: number; toplam: number } & Record<string, number>,
): NextResponse {
  return NextResponse.json({ veri: deveDuzeni(v), ...s });
}

/** 201 Created + Location başlığı */
export function olusturuldu(v: unknown, konum: string): NextResponse {
  return NextResponse.json({ veri: deveDuzeni(v) }, { status: 201, headers: { Location: konum } });
}

/** 204 No Content */
export function bos(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

// ---------------------------------------------------------------- Girdi

const EN_BUYUK_GOVDE = 64 * 1024;

/** JSON gövdeyi okur. Gövde yoksa {}; JSON değilse, bozuksa ya da çok büyükse 400. */
export async function govdeOku(istek: Request): Promise<Record<string, unknown>> {
  const metin = await istek.text();
  if (!metin.trim()) return {};
  if (!(istek.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    throw new UygulamaHatasi("DOGRULAMA", "Gövde JSON olmalı (Content-Type: application/json).");
  }
  if (metin.length > EN_BUYUK_GOVDE) throw new UygulamaHatasi("DOGRULAMA", "İstek gövdesi çok büyük.");
  let deger: unknown;
  try {
    deger = JSON.parse(metin);
  } catch {
    throw new UygulamaHatasi("DOGRULAMA", "Gövde geçerli bir JSON değil.");
  }
  if (!deger || typeof deger !== "object" || Array.isArray(deger)) {
    throw new UygulamaHatasi("DOGRULAMA", "Gövde bir JSON nesnesi olmalı.");
  }
  return deger as Record<string, unknown>;
}

/** URL sorgu parametreleri düz nesne olarak */
export function sorguParametreleri(istek: Request): Record<string, string> {
  return Object.fromEntries(new URL(istek.url).searchParams);
}

/** Yoldaki kimlik: pozitif tam sayı değilse kayıt yokmuş gibi 404 */
export function kimlik(deger: string | undefined, ad = "Kayıt"): number {
  const n = Number(deger);
  if (!deger || !/^\d+$/.test(deger) || !Number.isSafeInteger(n) || n <= 0) {
    throw new UygulamaHatasi("BULUNAMADI", `${ad} bulunamadı.`);
  }
  return n;
}

function cerezOku(istek: Request, ad: string): string | null {
  for (const parca of (istek.headers.get("cookie") ?? "").split(";")) {
    const [anahtar, ...deger] = parca.trim().split("=");
    if (anahtar === ad) return decodeURIComponent(deger.join("="));
  }
  return null;
}

// ---------------------------------------------------------------- Oturum çerezi

const CEREZ_OMRU_SN = 400 * 24 * 60 * 60; // gerçek süreyi veritabanı belirler (30 gün, kullanıldıkça uzar)

export function oturumCereziEkle(yanit: NextResponse, token: string): NextResponse {
  yanit.cookies.set(OTURUM_CEREZI, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CEREZ_OMRU_SN,
  });
  return yanit;
}

export function oturumCereziniSil(yanit: NextResponse): NextResponse {
  yanit.cookies.set(OTURUM_CEREZI, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return yanit;
}

// ---------------------------------------------------------------- Uç sarmalayıcı

export type ApiBaglami = {
  istek: Request;
  aktor: Aktor;
  /** Çerezdeki ham token (çıkış ve şifre değiştirmede gerekir) */
  token: string | null;
  /** Yol parametresi ([id] gibi) */
  yol: Record<string, string>;
  /** Hız sınırı ve oturum kaydı için */
  baglam: IstekBaglami;
};

type Parametreler = Record<string, string | string[] | undefined>;

/**
 * Her ucun ortak iskeleti: CSRF kontrolü (değiştiren isteklerde) → oturumu çöz → işle → hata olursa §8 biçiminde cevap.
 * Yetki kontrolü burada değil, çağrılan serviste.
 */
export function uc(isle: (b: ApiBaglami) => Promise<Response>) {
  return async (istek: Request, ctx: { params: Promise<unknown> }): Promise<Response> => {
    try {
      if (!["GET", "HEAD", "OPTIONS"].includes(istek.method)) originKontrol(istek);
      const ham = ((await ctx?.params) ?? {}) as Parametreler;
      const yol = Object.fromEntries(
        Object.entries(ham).map(([k, v]) => [k, Array.isArray(v) ? v.join("/") : (v ?? "")]),
      );
      const token = cerezOku(istek, OTURUM_CEREZI);
      const aktor = aktoreCevir(await oturumuCoz(token));
      const ip =
        istek.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || istek.headers.get("x-real-ip") || "bilinmiyor";
      return await isle({ istek, aktor, token, yol, baglam: { ip, kullaniciAraci: istek.headers.get("user-agent") } });
    } catch (e) {
      return hataCevabi(e);
    }
  };
}
