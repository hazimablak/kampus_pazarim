import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { aktifKullanici } from "@/server/auth/istek";
import { cikisAksiyon } from "@/app/actions/auth";

export const metadata: Metadata = {
  title: { default: "Kampüs Pazarım", template: "%s · Kampüs Pazarım" },
  description: "Kampüsünde al, sat, pazarlık yap. Kargo yok, belirsizlik yok.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

async function UstMenu() {
  // Veritabanına ulaşılamazsa menü misafir olarak görünür; sayfa yine açılır
  const k = await aktifKullanici().catch(() => null);
  return (
    <header className="border-b border-stone-200 bg-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <Link href="/" className="mr-auto text-lg font-bold tracking-tight text-indigo-800">
          Kampüs Pazarım
        </Link>
        {k ? (
          <>
            <Link href="/hesabim" className="text-sm text-stone-700 hover:text-indigo-700">
              {k.adSoyad.split(" ")[0]}
              {k.rol === "admin" && <span className="ml-1 text-xs text-amber-700">(yönetici)</span>}
            </Link>
            <form action={cikisAksiyon}>
              <button className="text-sm text-stone-500 hover:text-stone-800">Çıkış</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/giris" className="text-sm text-stone-700 hover:text-indigo-700">
              Giriş
            </Link>
            <Link
              href="/kayit"
              className="rounded-lg bg-indigo-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-800"
            >
              Kayıt ol
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen">
        <UstMenu />
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
