"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Heart, LogOut, Package, Settings, Shield, ShoppingBag, Tag, User } from "lucide-react";
import { Avatar } from "@/components/ui";

type Props = {
  id: number;
  adSoyad: string;
  eposta: string;
  admin: boolean;
  cikis: () => Promise<void>;
};

/** Sağ üstteki hesap menüsü. Dışarı tıklayınca, Esc'e basınca veya sayfa değişince kapanır. */
export function KullaniciMenusu({ id, adSoyad, eposta, admin, cikis }: Props) {
  const [acik, setAcik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  const dugme = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const yol = usePathname();

  useEffect(() => setAcik(false), [yol]);

  useEffect(() => {
    if (!acik) return;
    const disari = (e: MouseEvent) => {
      if (!kutu.current?.contains(e.target as Node)) setAcik(false);
    };
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAcik(false);
        dugme.current?.focus();
      }
    };
    document.addEventListener("mousedown", disari);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("mousedown", disari);
      document.removeEventListener("keydown", tus);
    };
  }, [acik]);

  const oge = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-700 hover:bg-stone-100";

  return (
    <div ref={kutu} className="relative">
      <button
        ref={dugme}
        type="button"
        onClick={() => setAcik((a) => !a)}
        aria-expanded={acik}
        aria-controls={menuId}
        aria-label="Hesap menüsü"
        className="flex items-center gap-1 rounded-full p-0.5 hover:bg-stone-100 sm:pr-2"
      >
        <Avatar ad={adSoyad} id={id} boyut="kucuk" />
        <ChevronDown className="hidden size-4 text-stone-500 sm:block" aria-hidden />
      </button>
      {acik && (
        <div
          id={menuId}
          className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg"
        >
          <div className="border-b border-stone-100 px-3 pt-2 pb-3">
            <p className="truncate text-sm font-semibold text-stone-900">{adSoyad}</p>
            <p className="truncate text-xs text-stone-500">{eposta}</p>
          </div>
          <nav className="py-1">
            <Link href={`/kullanici/${id}`} className={oge}>
              <User className="size-4" aria-hidden /> Profilim
            </Link>
            <Link href="/hesabim/ilanlar" className={oge}>
              <Package className="size-4" aria-hidden /> İlanlarım
            </Link>
            <Link href="/hesabim/teklifler" className={oge}>
              <Tag className="size-4" aria-hidden /> Tekliflerim
            </Link>
            <Link href="/hesabim/alim-satim" className={oge}>
              <ShoppingBag className="size-4" aria-hidden /> Alım-satımlarım
            </Link>
            <Link href="/hesabim/favoriler" className={oge}>
              <Heart className="size-4" aria-hidden /> Favorilerim
            </Link>
            <Link href="/hesabim/ayarlar" className={oge}>
              <Settings className="size-4" aria-hidden /> Hesap ayarları
            </Link>
            {admin && (
              <Link href="/admin" className={`${oge} text-marka-800`}>
                <Shield className="size-4" aria-hidden /> Yönetim paneli
              </Link>
            )}
          </nav>
          <form action={cikis} className="border-t border-stone-100 pt-1">
            <button className={`${oge} w-full`}>
              <LogOut className="size-4" aria-hidden /> Çıkış yap
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
