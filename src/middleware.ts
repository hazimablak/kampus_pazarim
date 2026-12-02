import { NextResponse, type NextRequest } from "next/server";

// İlk savunma hattı: korunan sayfalara oturum çerezi olmadan gelen ziyaretçiyi giriş sayfasına yollar.
// Edge'de veritabanı yok; çerezin GEÇERLİ olup olmadığını sayfa/servis kontrol eder (PROJE_PLANI.md §9.2).
const OTURUM_CEREZI = "oturum";

export function middleware(req: NextRequest) {
  if (req.cookies.has(OTURUM_CEREZI)) return NextResponse.next();
  const url = new URL("/giris", req.url);
  url.searchParams.set("sonra", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/hesabim/:path*", "/ilan/yeni", "/ilan/:id/duzenle", "/admin/:path*", "/bildirimler/:path*"],
};
