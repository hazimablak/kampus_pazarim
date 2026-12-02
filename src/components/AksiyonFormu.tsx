"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";
import type { AksiyonSonucu } from "@/app/actions/sonuc";

type Aksiyon = (onceki: AksiyonSonucu, fd: FormData) => Promise<AksiyonSonucu>;

const BekliyorBaglami = createContext(false);
const AlanHatalariBaglami = createContext<Record<string, string> | undefined>(undefined);

/**
 * Server action çalıştıran genel form.
 * React 19'un <form action> davranışı gönderimden sonra alanları sıfırlar; doğrulama hatasında kullanıcının
 * yazdıkları kaybolmasın diye gönderimi onSubmit ile kendimiz yapıyoruz. Başarı mesajı dönerse form temizlenir.
 */
export function AksiyonFormu({
  action,
  children,
  className,
  onay,
}: {
  action: Aksiyon;
  children: React.ReactNode;
  className?: string;
  /** Verilirse göndermeden önce onay sorulur (silme gibi geri alınamaz işlemler) */
  onay?: string;
}) {
  const [durum, formAction, bekliyor] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (durum.mesaj && !durum.hata) formRef.current?.reset();
  }, [durum]);

  return (
    <form
      ref={formRef}
      noValidate
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (bekliyor) return;
        if (onay && !window.confirm(onay)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      <BekliyorBaglami.Provider value={bekliyor}>
        <AlanHatalariBaglami.Provider value={durum.alanlar}>{children}</AlanHatalariBaglami.Provider>
      </BekliyorBaglami.Provider>
      {/* Mesaj zaten ilgili alanın altında gösteriliyorsa formun altında tekrar etme */}
      {durum.hata && !Object.values(durum.alanlar ?? {}).includes(durum.hata) && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {durum.hata}
        </p>
      )}
      {durum.mesaj && (
        <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {durum.mesaj}
        </p>
      )}
    </form>
  );
}

const STILLER = {
  ana: "bg-indigo-700 text-white hover:bg-indigo-800",
  ikincil: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
  tehlike: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
} as const;

export function GonderButonu({
  children,
  tur = "ana",
  className = "",
}: {
  children: React.ReactNode;
  tur?: keyof typeof STILLER;
  className?: string;
}) {
  const bekliyor = useContext(BekliyorBaglami);
  return (
    <button
      type="submit"
      disabled={bekliyor}
      aria-busy={bekliyor}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-wait disabled:opacity-60 ${STILLER[tur]} ${className}`}
    >
      {bekliyor ? "Bekle…" : children}
    </button>
  );
}

/** Etiket + alan + (varsa) sunucudan gelen alan hatası */
export function Alan({
  ad,
  etiket,
  ipucu,
  children,
}: {
  ad: string;
  etiket: string;
  ipucu?: string;
  children: React.ReactNode;
}) {
  const hata = useContext(AlanHatalariBaglami)?.[ad];
  return (
    <div>
      <label htmlFor={ad} className="mb-1 block text-sm font-medium text-stone-700">
        {etiket}
      </label>
      {children}
      {hata ? (
        <p id={`${ad}-hata`} role="alert" className="mt-1 text-xs text-red-700">
          {hata}
        </p>
      ) : (
        ipucu && <p className="mt-1 text-xs text-stone-500">{ipucu}</p>
      )}
    </div>
  );
}

export const girdiSinifi =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none aria-[invalid=true]:border-red-400";
