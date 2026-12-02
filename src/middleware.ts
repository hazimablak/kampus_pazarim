import { NextResponse, type NextRequest } from "next/server";

// Edge'de çalışır, veritabanı yok (PROJE_PLANI.md §9.2):
// 1) Korunan sayfalara oturum çerezi olmadan gelen ziyaretçiyi giriş sayfasına yollar. Çerezin GEÇERLİ olup
//    olmadığını sayfa/servis kontrol eder.
// 2) İlan sayfalarında görüntülenme tekilleştirmesi için ziyaretçiye rastgele bir kimlik verir (kişisel veri değil).
const OTURUM_CEREZI = "oturum";
const ZIYARETCI_CEREZI = "ziyaretci";

const KORUNAN = [
  /^\/hesabim(\/|$)/,
  /^\/ilan\/yeni$/,
  /^\/ilan\/\d+\/duzenle$/,
  /^\/admin(\/|$)/,
  /^\/bildirimler(\/|$)/,
  /^\/dogrula$/,
];

export function middleware(req: NextRequest) {
  const yol = req.nextUrl.pathname;

  if (KORUNAN.some((k) => k.test(yol)) && !req.cookies.has(OTURUM_CEREZI)) {
    const url = new URL("/giris", req.url);
    url.searchParams.set("sonra", yol + req.nextUrl.search);
    return NextResponse.redirect(url);
  }

  if (/^\/ilan\/\d+$/.test(yol) && !req.cookies.has(ZIYARETCI_CEREZI)) {
    const kimlik = crypto.randomUUID();
    // Aynı istekte sayfa da görebilsin diye isteğe de ekliyoruz
    req.cookies.set(ZIYARETCI_CEREZI, kimlik);
    const yanit = NextResponse.next({ request: { headers: req.headers } });
    yanit.cookies.set(ZIYARETCI_CEREZI, kimlik, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return yanit;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/hesabim/:path*", "/ilan/:path*", "/admin/:path*", "/bildirimler/:path*", "/dogrula"],
};
