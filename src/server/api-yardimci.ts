import "server-only";
import { NextResponse } from "next/server";
import { HTTP_DURUMU, pgHatasiCevir, UygulamaHatasi } from "@/server/hatalar";

// REST uçları için ortak yardımcılar (PROJE_PLANI.md §8). Uçlar ince kalır: girdi → servis → cevap.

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
  const host = istek.headers.get("x-forwarded-host") ?? istek.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new UygulamaHatasi("YETKI_YOK", "İstek kaynağı geçersiz.");
  }
  if (!host || originHost !== host) throw new UygulamaHatasi("YETKI_YOK", "Bu istek başka bir siteden geldi.");
}
