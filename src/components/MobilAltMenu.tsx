"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Heart, House, Plus, User } from "lucide-react";

/** Telefonda başparmakla ulaşılan alt menü (Google Play sürümü de bunu kullanır). md ve üstünde gizli. */
export function MobilAltMenu({ girisli, okunmamis }: { girisli: boolean; okunmamis: number }) {
  const yol = usePathname();
  const ogeler = [
    { href: "/", ad: "Keşfet", ikon: House, aktif: yol === "/" },
    { href: "/hesabim/favoriler", ad: "Favoriler", ikon: Heart, aktif: yol.startsWith("/hesabim/favoriler") },
    { href: "/ilan/yeni", ad: "İlan ver", ikon: Plus, aktif: yol === "/ilan/yeni", ana: true },
    { href: "/bildirimler", ad: "Bildirimler", ikon: Bell, aktif: yol.startsWith("/bildirimler"), sayi: okunmamis },
    {
      href: girisli ? "/hesabim" : "/giris",
      ad: girisli ? "Hesabım" : "Giriş",
      ikon: User,
      aktif: yol.startsWith("/hesabim") && !yol.startsWith("/hesabim/favoriler"),
    },
  ];

  return (
    <nav
      aria-label="Alt menü"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid h-16 grid-cols-5">
        {ogeler.map(({ href, ad, ikon: Ikon, aktif, ana, sayi }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={aktif ? "page" : undefined}
              className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${aktif ? "text-murekkep" : "text-stone-500"}`}
            >
              {ana ? (
                <span className="flex size-9 items-center justify-center rounded-full bg-marka-300 text-murekkep shadow-sm ring-1 ring-marka-600/30">
                  <Ikon className="size-5" aria-hidden />
                </span>
              ) : (
                <span className="relative">
                  <Ikon className={`size-6 ${aktif ? "stroke-[2.25]" : ""}`} aria-hidden />
                  {!!sayi && (
                    <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-sakiz-700 px-1 text-center text-[10px] leading-4 text-white">
                      {sayi > 9 ? "9+" : sayi}
                    </span>
                  )}
                </span>
              )}
              <span>{ad}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
