"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";

export function Galeri({ gorseller, baslik }: { gorseller: string[]; baslik: string }) {
  const [i, setI] = useState(0);
  if (!gorseller.length) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
        <ImageOff className="size-10" aria-hidden />
      </div>
    );
  }
  const git = (yeni: number) => setI((yeni + gorseller.length) % gorseller.length);
  const ok =
    "absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-800 shadow hover:bg-white";

  return (
    <div>
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100"
        role="region"
        aria-roledescription="fotoğraf galerisi"
        aria-label={baslik}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") git(i - 1);
          if (e.key === "ArrowRight") git(i + 1);
        }}
      >
        <Image
          src={gorseller[i]!}
          alt={`${baslik} — fotoğraf ${i + 1}/${gorseller.length}`}
          fill
          priority
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="object-contain"
        />
        {gorseller.length > 1 && (
          <>
            <button type="button" onClick={() => git(i - 1)} className={`${ok} left-3`} aria-label="Önceki fotoğraf">
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button type="button" onClick={() => git(i + 1)} className={`${ok} right-3`} aria-label="Sonraki fotoğraf">
              <ChevronRight className="size-5" aria-hidden />
            </button>
            <span className="rakam absolute right-3 bottom-3 rounded-full bg-stone-900/70 px-2.5 py-1 text-xs font-medium text-white">
              {i + 1}/{gorseller.length}
            </span>
          </>
        )}
      </div>
      {gorseller.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {gorseller.map((g, n) => (
            <li key={g} className="shrink-0">
              <button
                type="button"
                onClick={() => setI(n)}
                aria-label={`Fotoğraf ${n + 1}`}
                aria-current={n === i}
                className={`relative block size-16 overflow-hidden rounded-xl ring-2 transition sm:size-20 ${n === i ? "ring-marka-600" : "ring-transparent opacity-70 hover:opacity-100"}`}
              >
                <Image src={g} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
