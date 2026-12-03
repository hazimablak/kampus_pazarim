import Link from "next/link";
import { BadgeCheck, School, Star } from "lucide-react";
import { basHarfler } from "@/lib/format";

// Ortak arayüz parçaları. Sunucu bileşeni olarak da istemci bileşeni olarak da kullanılabilir (hook yok).

const BUTON_TURLERI = {
  ana: "bg-marka-300 text-murekkep shadow-sm ring-1 ring-marka-600/30 ring-inset hover:bg-marka-400 active:bg-marka-500",
  ikincil: "border border-stone-300 bg-white text-stone-800 shadow-sm hover:bg-stone-50 active:bg-stone-100",
  sessiz: "text-stone-700 hover:bg-stone-100 active:bg-stone-200",
  tehlike: "border border-red-200 bg-white text-red-700 hover:bg-red-50 active:bg-red-100",
  tehlikeDolu: "bg-red-700 text-white shadow-sm hover:bg-red-800",
  // Koyu zemin (ör. ana sayfa karşılama kutusu) üzerinde beyaz buton
  beyaz: "bg-white text-murekkep shadow-sm hover:bg-stone-100 active:bg-stone-200",
  koyuSessiz: "text-white hover:bg-white/10 active:bg-white/20",
} as const;
const BUTON_BOYUTLARI = {
  kucuk: "h-8 gap-1.5 rounded-lg px-3 text-sm",
  orta: "h-10 gap-2 rounded-xl px-4 text-sm",
  buyuk: "h-12 gap-2 rounded-xl px-5 text-base",
} as const;
export type ButonTuru = keyof typeof BUTON_TURLERI;
export type ButonBoyutu = keyof typeof BUTON_BOYUTLARI;

export function butonSinifi(tur: ButonTuru = "ana", boyut: ButonBoyutu = "orta", ek = ""): string {
  return `inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-colors select-none disabled:cursor-not-allowed disabled:opacity-60 ${BUTON_TURLERI[tur]} ${BUTON_BOYUTLARI[boyut]} ${ek}`;
}

export function LinkButon({
  href,
  tur,
  boyut,
  className = "",
  children,
}: {
  href: string;
  tur?: ButonTuru;
  boyut?: ButonBoyutu;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={butonSinifi(tur, boyut, className)}>
      {children}
    </Link>
  );
}

export function Kart({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-stone-200 bg-white shadow-xs ${className}`}>{children}</div>;
}

const ROZET_RENKLERI = {
  gri: "bg-stone-100 text-stone-700 ring-stone-200",
  marka: "bg-marka-50 text-marka-800 ring-marka-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  kirmizi: "bg-red-50 text-red-700 ring-red-200",
  yesil: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  mavi: "bg-sky-50 text-sky-800 ring-sky-200",
} as const;
export type RozetRengi = keyof typeof ROZET_RENKLERI;

export function Rozet({
  renk = "gri",
  children,
  className = "",
}: {
  renk?: RozetRengi;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${ROZET_RENKLERI[renk]} ${className}`}
    >
      {children}
    </span>
  );
}

const UYARI_RENKLERI = {
  bilgi: "border-sky-200 bg-sky-50 text-sky-900",
  basari: "border-emerald-200 bg-emerald-50 text-emerald-900",
  uyari: "border-amber-200 bg-amber-50 text-amber-900",
  hata: "border-red-200 bg-red-50 text-red-900",
} as const;

export function Uyari({
  tur = "bilgi",
  baslik,
  children,
  className = "",
}: {
  tur?: keyof typeof UYARI_RENKLERI;
  baslik?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tur === "hata" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm ${UYARI_RENKLERI[tur]} ${className}`}
    >
      {baslik && <p className="font-semibold">{baslik}</p>}
      {children && <div className={baslik ? "mt-1" : ""}>{children}</div>}
    </div>
  );
}

export function BosDurum({
  ikon,
  baslik,
  aciklama,
  children,
}: {
  ikon?: React.ReactNode;
  baslik: string;
  aciklama?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
      {ikon && (
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-100 text-stone-500">
          {ikon}
        </div>
      )}
      <p className="font-semibold text-stone-900">{baslik}</p>
      {aciklama && <p className="mt-1 max-w-sm text-sm text-stone-600">{aciklama}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function SayfaBasligi({
  baslik,
  aciklama,
  children,
}: {
  baslik: string;
  aciklama?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">{baslik}</h1>
        {aciklama && <p className="mt-1 text-stone-600">{aciklama}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Ad baş harflerinden avatar; renk kullanıcı kimliğinden türetilir, her yerde aynı kalır */
const AVATAR_RENKLERI = [
  "bg-marka-100 text-marka-800",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800",
  "bg-violet-100 text-violet-800",
  "bg-lime-100 text-lime-800",
];
export function Avatar({ ad, id, boyut = "orta" }: { ad: string; id: number; boyut?: "kucuk" | "orta" | "buyuk" }) {
  const olcu = { kucuk: "size-8 text-xs", orta: "size-10 text-sm", buyuk: "size-16 text-xl" }[boyut];
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${olcu} ${AVATAR_RENKLERI[id % AVATAR_RENKLERI.length]}`}
    >
      {basHarfler(ad)}
    </span>
  );
}

/** "★ 4,8 (12)" — değerlendirme yoksa "Henüz değerlendirme yok" */
export function PuanGostergesi({
  ortalama,
  sayi,
  kucuk = false,
}: {
  ortalama: number | string | null;
  sayi: number;
  kucuk?: boolean;
}) {
  if (!sayi || ortalama === null) {
    return <span className={`text-stone-500 ${kucuk ? "text-xs" : "text-sm"}`}>Henüz değerlendirme yok</span>;
  }
  const deger = Number(ortalama).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <span
      className={`inline-flex items-center gap-1 ${kucuk ? "text-xs" : "text-sm"}`}
      aria-label={`5 üzerinden ${deger} puan, ${sayi} değerlendirme`}
    >
      <Star className={`${kucuk ? "size-3.5" : "size-4"} fill-amber-400 text-amber-400`} aria-hidden />
      <span className="font-semibold text-stone-900">{deger}</span>
      <span className="text-stone-500">({sayi})</span>
    </span>
  );
}

/**
 * Öğrenci rozeti: yalnızca okul e-postası kodla doğrulanmışsa "Doğrulanmış öğrenci" der.
 * Doğrulanmamış hesaba yanlış güven vermeyiz.
 */
export function KampusRozeti({ alanAdi, dogrulandi }: { alanAdi: string; dogrulandi: boolean }) {
  return dogrulandi ? (
    <span title={`@${alanAdi} okul e-postasıyla doğrulandı`}>
      <Rozet renk="marka">
        <BadgeCheck className="size-3.5" aria-hidden />
        Doğrulanmış öğrenci
      </Rozet>
    </span>
  ) : (
    <span title="Okul e-postası henüz doğrulanmadı">
      <Rozet>
        <School className="size-3.5" aria-hidden />
        Doğrulanmamış
      </Rozet>
    </span>
  );
}
