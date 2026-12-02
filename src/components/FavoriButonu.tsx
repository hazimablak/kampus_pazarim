"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { favoriAksiyon } from "@/app/actions/pazar";

/** Kalp: anında değişir (iyimser), sunucu reddederse eski haline döner. Misafiri girişe yollar. */
export function FavoriButonu({
  ilanId,
  favoride,
  girisli,
  buyuk = false,
}: {
  ilanId: number;
  favoride: boolean;
  girisli: boolean;
  buyuk?: boolean;
}) {
  const [gercek, setGercek] = useState(favoride);
  const [gorunen, setGorunen] = useOptimistic(gercek);
  const [, baslat] = useTransition();
  const [hata, setHata] = useState<string>();

  const sinif = buyuk
    ? "flex h-10 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-800 hover:bg-stone-50"
    : "flex size-9 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow-sm backdrop-blur hover:bg-white";
  const ikon = (
    <Heart className={`size-5 ${gorunen ? "fill-rose-500 text-rose-500" : ""}`} aria-hidden strokeWidth={2} />
  );

  if (!girisli) {
    return (
      <Link href={`/giris?sonra=/ilan/${ilanId}`} className={sinif} aria-label="Favorilere eklemek için giriş yap">
        {ikon}
        {buyuk && "Favorile"}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-pressed={gorunen}
        aria-label={gorunen ? "Favorilerden çıkar" : "Favorilere ekle"}
        title={hata}
        className={sinif}
        onClick={(e) => {
          e.preventDefault(); // kartın içindeyken bağlantıya gitmesin
          e.stopPropagation();
          const yeni = !gorunen;
          baslat(async () => {
            setGorunen(yeni);
            const s = await favoriAksiyon(ilanId, yeni);
            if (s.hata) setHata(s.hata);
            else setGercek(yeni);
          });
        }}
      >
        {ikon}
        {buyuk && (gorunen ? "Favorilerde" : "Favorile")}
      </button>
      {hata && buyuk && (
        <p role="alert" className="text-sm text-red-700">
          {hata}
        </p>
      )}
    </>
  );
}
