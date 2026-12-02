"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";
import { LoaderCircle } from "lucide-react";
import type { AksiyonSonucu } from "@/app/actions/sonuc";
import { butonSinifi, type ButonBoyutu, type ButonTuru } from "@/components/ui";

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
        <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {durum.hata}
        </p>
      )}
      {durum.mesaj && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {durum.mesaj}
        </p>
      )}
    </form>
  );
}

export function GonderButonu({
  children,
  tur = "ana",
  boyut = "orta",
  className = "",
  devreDisi = false,
}: {
  children: React.ReactNode;
  tur?: ButonTuru;
  boyut?: ButonBoyutu;
  className?: string;
  /** Ör. fotoğraflar yüklenirken gönderimi engellemek için */
  devreDisi?: boolean;
}) {
  const bekliyor = useContext(BekliyorBaglami);
  return (
    <button
      type="submit"
      disabled={bekliyor || devreDisi}
      aria-busy={bekliyor}
      className={butonSinifi(tur, boyut, `${bekliyor ? "cursor-wait" : ""} ${className}`)}
    >
      {bekliyor && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Etiket + alan + (varsa) sunucudan gelen alan hatası */
export function Alan({
  ad,
  etiket,
  ipucu,
  kimlik,
  children,
}: {
  ad: string;
  etiket: string;
  ipucu?: string;
  /** Aynı sayfada aynı adlı birden çok alan varsa (ör. yönetim listeleri) etiketin bağlanacağı benzersiz id */
  kimlik?: string;
  children: React.ReactNode;
}) {
  const hata = useContext(AlanHatalariBaglami)?.[ad];
  return (
    <div>
      <label htmlFor={kimlik ?? ad} className="mb-1.5 block text-sm font-medium text-stone-800">
        {etiket}
      </label>
      {children}
      {hata ? (
        <p id={`${kimlik ?? ad}-hata`} role="alert" className="mt-1.5 text-sm text-red-700">
          {hata}
        </p>
      ) : (
        ipucu && <p className="mt-1.5 text-xs text-stone-500">{ipucu}</p>
      )}
    </div>
  );
}

// Alan stilleri ayrı (istemci olmayan) dosyada: sunucu bileşenleri de aynı sınıf adlarını kullanabilsin
export { girdiSinifi, metinAlaniSinifi } from "@/components/stiller";
