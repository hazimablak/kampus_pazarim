import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { OTURUM_CEREZI } from "@/server/auth/token";
import type { Aktor } from "@/server/auth/yetki";
import { aktoreCevir, oturumuCoz, type AktifKullanici, type IstekBaglami } from "@/server/servisler/auth";

// Next.js'e özgü kısım: çerez ve istek başlıkları. Servisler bunları bilmez.

// Çerez uzun ömürlü; oturumun gerçek süresini veritabanı belirler (30 gün, kullanıldıkça uzar).
// Böylece süre uzatması çerezi yeniden yazmayı gerektirmez (Server Component'ler çerez yazamaz).
const CEREZ_OMRU_SN = 400 * 24 * 60 * 60; // tarayıcıların izin verdiği üst sınır

export async function oturumTokeni(): Promise<string | undefined> {
  return (await cookies()).get(OTURUM_CEREZI)?.value;
}

export async function oturumCereziYaz(token: string): Promise<void> {
  (await cookies()).set(OTURUM_CEREZI, token, {
    httpOnly: true, // JavaScript okuyamaz → XSS ile çalınamaz
    secure: process.env.NODE_ENV === "production", // canlıda yalnızca HTTPS
    sameSite: "lax", // başka sitelerden gelen POST isteklerinde gönderilmez (CSRF)
    path: "/",
    maxAge: CEREZ_OMRU_SN,
  });
}

export async function oturumCereziSil(): Promise<void> {
  (await cookies()).delete(OTURUM_CEREZI);
}

export async function istekBaglami(): Promise<IstekBaglami> {
  const h = await headers();
  // Vercel x-forwarded-for'u kendisi yazar; ilk adres istemcinin adresidir
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "bilinmiyor";
  return { ip, kullaniciAraci: h.get("user-agent") };
}

/** Bu istekteki aktif kullanıcı (aynı istekte tek sorgu) */
export const aktifKullanici = cache(async (): Promise<AktifKullanici | null> => oturumuCoz(await oturumTokeni()));

export const aktor = cache(async (): Promise<Aktor> => aktoreCevir(await aktifKullanici()));

/** Giriş zorunlu sayfalar için: oturum yoksa giriş sayfasına */
export async function girisZorunlu(donus: string): Promise<AktifKullanici> {
  const k = await aktifKullanici();
  if (!k) redirect(`/giris?sonra=${encodeURIComponent(donus)}`);
  return k;
}
