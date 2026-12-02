"use client";

import { useRef, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { butonSinifi } from "@/components/ui";

type Secenek = { id: number; ad: string };
type Kategori = Secenek & { ust_kategori_id: number | null };

const secimSinifi =
  "h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900 focus:border-marka-600 focus:ring-4 focus:ring-marka-600/15 focus:outline-none sm:text-sm";

/**
 * Arama filtreleri. Düz bir GET formu: adres çubuğunda durur, paylaşılabilir, JavaScript'siz de çalışır.
 * Seçim kutuları değişince form kendiliğinden gönderilir.
 */
export function FiltreFormu({
  q,
  uni,
  kategori,
  min,
  max,
  sirala,
  universiteler,
  kategoriler,
}: {
  q: string | null;
  uni: number | null;
  kategori: number | null;
  min: number | null;
  max: number | null;
  sirala: string;
  universiteler: Secenek[];
  kategoriler: Kategori[];
}) {
  const form = useRef<HTMLFormElement>(null);
  const gonder = () => form.current?.requestSubmit();
  const anaKategoriler = kategoriler.filter((k) => k.ust_kategori_id === null);

  return (
    <form ref={form} action="/" className="space-y-4">
      {q && <input type="hidden" name="q" value={q} />}
      <input type="hidden" name="sirala" value={sirala} />
      <div>
        <label htmlFor="f-uni" className="mb-1.5 block text-sm font-medium text-stone-800">
          Kampüs
        </label>
        <select id="f-uni" name="uni" defaultValue={uni ?? "tum"} onChange={gonder} className={secimSinifi}>
          <option value="tum">Tüm kampüsler</option>
          {universiteler.map((u) => (
            <option key={u.id} value={u.id}>
              {u.ad}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-kategori" className="mb-1.5 block text-sm font-medium text-stone-800">
          Kategori
        </label>
        <select id="f-kategori" name="kategori" defaultValue={kategori ?? ""} onChange={gonder} className={secimSinifi}>
          <option value="">Tüm kategoriler</option>
          {anaKategoriler.map((a) => {
            const altlar = kategoriler.filter((k) => k.ust_kategori_id === a.id);
            return (
              <optgroup key={a.id} label={a.ad}>
                <option value={a.id}>Tüm {a.ad.toLocaleLowerCase("tr-TR")}</option>
                {altlar.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.ad}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>
      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-stone-800">Fiyat (₺)</legend>
        <div className="flex items-center gap-2">
          <input
            name="min"
            inputMode="decimal"
            defaultValue={min ?? ""}
            placeholder="En az"
            aria-label="En az fiyat"
            className={secimSinifi}
          />
          <span className="text-stone-400">–</span>
          <input
            name="max"
            inputMode="decimal"
            defaultValue={max ?? ""}
            placeholder="En çok"
            aria-label="En çok fiyat"
            className={secimSinifi}
          />
        </div>
      </fieldset>
      <button className={butonSinifi("ikincil", "orta", "w-full")}>
        <SlidersHorizontal className="size-4" aria-hidden /> Filtrele
      </button>
    </form>
  );
}

/** Sonuç başlığındaki sıralama seçimi; diğer filtreleri gizli alanlarla korur */
export function SiralamaFormu({ parametreler, sirala }: { parametreler: Record<string, string>; sirala: string }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action="/" className="flex items-center gap-2">
      {Object.entries(parametreler).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label htmlFor="sirala" className="text-sm text-stone-600">
        Sırala
      </label>
      <select
        id="sirala"
        name="sirala"
        defaultValue={sirala}
        onChange={() => form.current?.requestSubmit()}
        className="h-9 rounded-lg border border-stone-300 bg-white px-2 text-sm focus:border-marka-600 focus:outline-none"
      >
        <option value="yeni">En yeni</option>
        <option value="fiyat_artan">Fiyat: düşükten yükseğe</option>
        <option value="fiyat_azalan">Fiyat: yüksekten düşüğe</option>
      </select>
      <noscript>
        <button className="text-sm">Uygula</button>
      </noscript>
    </form>
  );
}

/** Telefonda açılıp kapanan, masaüstünde hep açık filtre kutusu */
export function FiltrePaneli({ children, etkinSayisi }: { children: React.ReactNode; etkinSayisi: number }) {
  const [acik, setAcik] = useState(false);
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <button
        type="button"
        onClick={() => setAcik((a) => !a)}
        aria-expanded={acik}
        className="flex w-full items-center justify-between text-sm font-semibold text-stone-900 lg:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden /> Filtreler
          {etkinSayisi > 0 && (
            <span className="rounded-full bg-marka-700 px-1.5 text-xs leading-5 text-white">{etkinSayisi}</span>
          )}
        </span>
        <ChevronDown className={`size-4 transition ${acik ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div className={`${acik ? "mt-4 block" : "hidden"} lg:mt-0 lg:block`}>{children}</div>
    </div>
  );
}
