import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { Bell, ChartNoAxesColumnIncreasing, Plus } from "lucide-react";
import "./globals.css";
import { aktifKullanici } from "@/server/auth/istek";
import { okunmamisSayisi } from "@/server/servisler/bildirim";
import { islemYapabilir } from "@/server/servisler/dogrulama";
import { cikisAksiyon } from "@/app/actions/auth";
import { AramaKutusu } from "@/components/AramaKutusu";
import { DogrulamaSeridi } from "@/components/DogrulamaSeridi";
import { KullaniciMenusu } from "@/components/KullaniciMenusu";
import { Logo } from "@/components/Logo";
import { MobilAltMenu } from "@/components/MobilAltMenu";
import { butonSinifi } from "@/components/ui";

export const metadata: Metadata = {
  title: { default: "Bedesten — kampüsün ikinci el çarşısı", template: "%s · Bedesten" },
  description:
    "Kampüsün ikinci el çarşısı: öğrencilerden al, sat, pazarlık yap. Kargo yok, komisyon yok; kampüste güvenli bir noktada buluş.",
  applicationName: "Bedesten",
  // Paylaşım önizlemesi (WhatsApp, Instagram) için mutlak adres; Vercel üretim adresini kendisi verir
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
  openGraph: { siteName: "Bedesten", locale: "tr_TR", type: "website" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#c8f53b" };

async function oturumBilgisi() {
  // Veritabanına ulaşılamazsa menü misafir olarak görünür; sayfa yine açılır
  try {
    const k = await aktifKullanici();
    return { k, okunmamis: k ? await okunmamisSayisi(k) : 0 };
  } catch (hata) {
    unstable_rethrow(hata); // Next.js'in kendi sinyallerini (dinamik sayfa, yönlendirme) yutma
    console.error("Üst menü: oturum okunamadı", hata);
    return { k: null, okunmamis: 0 };
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { k, okunmamis } = await oturumBilgisi();

  return (
    <html lang="tr">
      <body className="flex min-h-screen flex-col">
        <a
          href="#icerik"
          className="sr-only z-50 rounded-lg bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          İçeriğe geç
        </a>
        <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6">
            <Link href="/" aria-label="bedesten ana sayfa" className="shrink-0">
              <Logo />
            </Link>
            <Suspense fallback={<div className="hidden flex-1 md:block" />}>
              <AramaKutusu className="hidden max-w-xl flex-1 md:block" />
            </Suspense>
            <nav className="ml-auto flex items-center gap-1 sm:gap-2">
              <Link
                href="/trendler"
                className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 lg:flex"
              >
                <ChartNoAxesColumnIncreasing className="size-4" aria-hidden /> Trendler
              </Link>
              {k ? (
                <>
                  <Link
                    href="/bildirimler"
                    aria-label={okunmamis ? `Bildirimler, ${okunmamis} okunmamış` : "Bildirimler"}
                    className="relative rounded-full p-2 text-stone-700 hover:bg-stone-100"
                  >
                    <Bell className="size-5" aria-hidden />
                    {okunmamis > 0 && (
                      <span className="absolute top-1 right-1 min-w-4 rounded-full bg-sakiz-700 px-1 text-center text-[10px] leading-4 font-semibold text-white">
                        {okunmamis > 9 ? "9+" : okunmamis}
                      </span>
                    )}
                  </Link>
                  {/* Telefonda "İlan ver" alt menüde; üstte tekrar etmesin */}
                  <span className="hidden md:block">
                    <Link href="/ilan/yeni" className={butonSinifi("ana", "orta")}>
                      <Plus className="size-4" aria-hidden /> İlan ver
                    </Link>
                  </span>
                  <KullaniciMenusu
                    id={k.id}
                    adSoyad={k.adSoyad}
                    eposta={k.eposta}
                    admin={k.rol === "admin"}
                    cikis={cikisAksiyon}
                  />
                </>
              ) : (
                <>
                  <Link href="/giris" className={butonSinifi("sessiz", "orta")}>
                    Giriş yap
                  </Link>
                  <span className="hidden sm:block">
                    <Link href="/kayit" className={butonSinifi("ana", "orta")}>
                      Kayıt ol
                    </Link>
                  </span>
                </>
              )}
            </nav>
          </div>
          <div className="px-4 pb-3 md:hidden">
            <Suspense fallback={<div className="h-10" />}>
              <AramaKutusu />
            </Suspense>
          </div>
        </header>
        {/* Hatırlatma öğrenciler için; yönetici paneli kullanan hesap ilan/teklif vermek zorunda değil */}
        {k && !islemYapabilir(k) && k.rol !== "admin" && <DogrulamaSeridi />}

        <main id="icerik" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-stone-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} Bedesten · <span className="whitespace-nowrap">Marifet Labs</span>
            </p>
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/guvenli-alisveris" className="hover:text-stone-900">
                Güvenli alışveriş
              </Link>
              <Link href="/trendler" className="hover:text-stone-900">
                Trendler
              </Link>
              <Link href="/gizlilik" className="hover:text-stone-900">
                Gizlilik
              </Link>
              <Link href="/kullanim-kosullari" className="hover:text-stone-900">
                Kullanım koşulları
              </Link>
              <Link href="/hesap-silme" className="hover:text-stone-900">
                Hesap silme
              </Link>
            </nav>
          </div>
        </footer>

        <MobilAltMenu girisli={!!k} okunmamis={okunmamis} />
      </body>
    </html>
  );
}
