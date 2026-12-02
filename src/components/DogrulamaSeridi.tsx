"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck } from "lucide-react";

/** Doğrulanmamış kullanıcıya üstte ince, kapatılması gerekmeyen bir hatırlatma (doğrulama sayfasında gizli) */
export function DogrulamaSeridi() {
  const yol = usePathname();
  if (yol === "/dogrula") return null;
  return (
    <div className="border-b border-marka-200 bg-marka-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-sm">
        <p className="flex items-center gap-2 text-marka-900">
          <BadgeCheck className="size-4 shrink-0" aria-hidden />
          İlan ve teklif verebilmek için öğrenci olduğunu bir kez doğrula.
        </p>
        <Link
          href={`/dogrula?sonra=${encodeURIComponent(yol)}`}
          className="font-semibold text-marka-800 underline-offset-2 hover:underline"
        >
          Şimdi doğrula
        </Link>
      </div>
    </div>
  );
}
