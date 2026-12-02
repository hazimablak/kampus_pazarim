"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import type { AksiyonSonucu } from "@/app/actions/sonuc";
import { butonSinifi, type ButonBoyutu, type ButonTuru } from "@/components/ui";

/**
 * Formu olmayan tek tıklık işlem (kaldır, reddet, tamamla…). Geri alınamayan işlemlerde `onay` verilirse
 * ilk tıklamada yerinde "Emin misin?" sorulur (tarayıcının engelleyici onay penceresi yerine).
 */
export function AksiyonButonu({
  aksiyon,
  children,
  tur = "ikincil",
  boyut = "orta",
  onay,
  onayEtiketi = "Evet, devam et",
  className = "",
}: {
  aksiyon: () => Promise<AksiyonSonucu | void>;
  children: React.ReactNode;
  tur?: ButonTuru;
  boyut?: ButonBoyutu;
  onay?: string;
  onayEtiketi?: string;
  className?: string;
}) {
  const [bekliyor, baslat] = useTransition();
  const [soruyor, setSoruyor] = useState(false);
  const [sonuc, setSonuc] = useState<AksiyonSonucu>({});

  const calistir = () =>
    baslat(async () => {
      setSoruyor(false);
      const s = await aksiyon();
      setSonuc(s ?? {});
    });

  return (
    <div className={className}>
      {soruyor ? (
        <div role="alertdialog" aria-label={onay} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm text-amber-900">{onay}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={calistir}
              className={butonSinifi(tur === "tehlike" ? "tehlikeDolu" : "ana", "kucuk")}
              autoFocus
            >
              {onayEtiketi}
            </button>
            <button type="button" onClick={() => setSoruyor(false)} className={butonSinifi("ikincil", "kucuk")}>
              Vazgeç
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={bekliyor}
          aria-busy={bekliyor}
          onClick={() => (onay ? setSoruyor(true) : calistir())}
          className={butonSinifi(tur, boyut, "w-full")}
        >
          {bekliyor && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {children}
        </button>
      )}
      {sonuc.hata && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {sonuc.hata}
        </p>
      )}
      {sonuc.mesaj && (
        <p role="status" className="mt-2 text-sm text-emerald-800">
          {sonuc.mesaj}
        </p>
      )}
    </div>
  );
}
