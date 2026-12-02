"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sayfa içi sekmeler: her sekme ayrı adres (paylaşılabilir, geri tuşu çalışır) */
export function SekmeMenusu({
  sekmeler,
  etiket,
}: {
  sekmeler: { href: string; ad: string; tam?: boolean }[];
  etiket: string;
}) {
  const yol = usePathname();
  return (
    <nav aria-label={etiket} className="-mx-4 mb-6 overflow-x-auto border-b border-stone-200 px-4">
      <ul className="flex gap-1">
        {sekmeler.map((s) => {
          const aktif = s.tam ? yol === s.href : yol === s.href || yol.startsWith(s.href + "/");
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={aktif ? "page" : undefined}
                className={`-mb-px block border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap ${aktif ? "border-marka-700 text-marka-800" : "border-transparent text-stone-600 hover:border-stone-300 hover:text-stone-900"}`}
              >
                {s.ad}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
