"use client";

import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

/** Üst menüdeki arama: ana sayfadaki listeye ?q= ile gider; o sayfadaysak mevcut aramayı gösterir */
export function AramaKutusu({ className = "" }: { className?: string }) {
  const q = useSearchParams().get("q") ?? "";
  return (
    <form action="/" role="search" className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400"
        aria-hidden
      />
      <input
        key={q}
        name="q"
        type="search"
        defaultValue={q}
        maxLength={100}
        placeholder="Kitap, laptop, buzdolabı ara…"
        aria-label="İlanlarda ara"
        enterKeyHint="search"
        className="h-10 w-full rounded-full border border-stone-300 bg-stone-50 pr-4 pl-10 text-base text-stone-900 placeholder:text-stone-500 focus:border-marka-600 focus:bg-white focus:ring-4 focus:ring-marka-600/15 focus:outline-none sm:text-sm"
      />
    </form>
  );
}
