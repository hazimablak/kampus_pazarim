"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, ImagePlus, LoaderCircle, TriangleAlert, X } from "lucide-react";

const EN_FAZLA = 8;
const EN_UZUN_KENAR = 1600;

type Gorsel = {
  anahtar: string;
  url: string | null; // yüklenince dolar
  onizleme: string; // yerel önizleme (blob:) ya da kayıtlı adres
  hata?: string;
};

/**
 * Fotoğrafı tarayıcıda küçültüp yeniden kodlar: telefon fotoğrafları 5-10 MB'tan ~200 KB'a iner ve
 * yeniden kodlama konum (EXIF/GPS) bilgisini de siler — öğrencinin yurt odasının konumu ilanda görünmesin.
 */
async function kucult(dosya: File): Promise<Blob> {
  const bitmap = await createImageBitmap(dosya, { imageOrientation: "from-image" });
  const oran = Math.min(1, EN_UZUN_KENAR / Math.max(bitmap.width, bitmap.height));
  const tuval = document.createElement("canvas");
  tuval.width = Math.round(bitmap.width * oran);
  tuval.height = Math.round(bitmap.height * oran);
  const ctx = tuval.getContext("2d");
  if (!ctx) throw new Error("Tarayıcı görseli işleyemedi.");
  ctx.drawImage(bitmap, 0, 0, tuval.width, tuval.height);
  bitmap.close();
  const blob = (tur: string, kalite: number) => new Promise<Blob | null>((coz) => tuval.toBlob(coz, tur, kalite));
  // WebP desteklemeyen tarayıcı PNG döndürür; o zaman JPEG'e geç
  const webp = await blob("image/webp", 0.82);
  if (webp?.type === "image/webp") return webp;
  const jpeg = await blob("image/jpeg", 0.85);
  if (!jpeg) throw new Error("Görsel dönüştürülemedi.");
  return jpeg;
}

async function yukle(blob: Blob): Promise<string> {
  const fd = new FormData();
  fd.append("dosya", blob, "gorsel");
  const yanit = await fetch("/api/yukleme", { method: "POST", body: fd });
  const govde = (await yanit.json().catch(() => null)) as { url?: string; hata?: { mesaj: string } } | null;
  if (!yanit.ok || !govde?.url) throw new Error(govde?.hata?.mesaj ?? "Yükleme başarısız oldu.");
  return govde.url;
}

export function GorselYukleyici({
  baslangic = [],
  onYukleniyor,
}: {
  baslangic?: string[];
  onYukleniyor?: (yukleniyor: boolean) => void;
}) {
  const [gorseller, setGorseller] = useState<Gorsel[]>(() =>
    baslangic.map((url) => ({ anahtar: url, url, onizleme: url })),
  );
  const girdi = useRef<HTMLInputElement>(null);
  const kamera = useRef<HTMLInputElement>(null);
  const kimlik = useId();
  const kameraKimlik = useId();
  const yukleniyor = gorseller.some((g) => !g.url && !g.hata);

  useEffect(() => onYukleniyor?.(yukleniyor), [yukleniyor, onYukleniyor]);

  const guncelle = (anahtar: string, degisiklik: Partial<Gorsel>) =>
    setGorseller((l) => l.map((g) => (g.anahtar === anahtar ? { ...g, ...degisiklik } : g)));

  function dosyalarSecildi(liste: FileList | null) {
    if (!liste) return;
    const bos = EN_FAZLA - gorseller.length;
    const secilen = [...liste].slice(0, bos);
    const yeniler = secilen.map((dosya) => ({
      dosya,
      g: { anahtar: crypto.randomUUID(), url: null, onizleme: URL.createObjectURL(dosya) } as Gorsel,
    }));
    setGorseller((l) => [...l, ...yeniler.map((y) => y.g)]);
    for (const { dosya, g } of yeniler) {
      kucult(dosya)
        .then(yukle)
        .then((url) => guncelle(g.anahtar, { url }))
        .catch((e: Error) =>
          guncelle(g.anahtar, {
            hata: e.message.includes("decode") || e.name === "InvalidStateError" ? "Bu dosya açılamadı." : e.message,
          }),
        );
    }
    if (girdi.current) girdi.current.value = "";
    if (kamera.current) kamera.current.value = "";
  }

  const tasi = (i: number, yon: -1 | 1) =>
    setGorseller((l) => {
      const k = [...l];
      [k[i], k[i + yon]] = [k[i + yon]!, k[i]!];
      return k;
    });

  return (
    <div>
      {/* Forma yalnızca yüklenmiş adresler gider, ekrandaki sırayla. İlk fotoğraf kapak olur. */}
      {gorseller.map((g) => g.url && <input key={g.anahtar} type="hidden" name="gorseller" value={g.url} />)}

      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {gorseller.map((g, i) => (
          <li key={g.anahtar} className="group relative aspect-square overflow-hidden rounded-xl bg-stone-100">
            <Image src={g.onizleme} alt={`Fotoğraf ${i + 1}`} fill sizes="200px" className="object-cover" />
            {i === 0 && !g.hata && (
              <span className="absolute bottom-1.5 left-1.5 rounded-md bg-stone-900/75 px-1.5 py-0.5 text-[11px] font-medium text-white">
                Kapak
              </span>
            )}
            {!g.url && !g.hata && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                <LoaderCircle className="size-6 animate-spin text-marka-700" aria-label="Yükleniyor" />
              </div>
            )}
            {g.hata && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-50/95 p-2 text-center text-xs text-red-800">
                <TriangleAlert className="size-5" aria-hidden />
                {g.hata}
              </div>
            )}
            <div className="absolute top-1.5 right-1.5 flex gap-1">
              <button
                type="button"
                onClick={() => setGorseller((l) => l.filter((x) => x.anahtar !== g.anahtar))}
                className="flex size-7 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow hover:bg-white"
                aria-label={`Fotoğraf ${i + 1}'i kaldır`}
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            {g.url && gorseller.length > 1 && (
              <div className="absolute right-1.5 bottom-1.5 flex gap-1">
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => tasi(i, -1)}
                    className="flex size-7 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow hover:bg-white"
                    aria-label={`Fotoğraf ${i + 1}'i öne al`}
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                )}
                {i < gorseller.length - 1 && (
                  <button
                    type="button"
                    onClick={() => tasi(i, 1)}
                    className="flex size-7 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow hover:bg-white"
                    aria-label={`Fotoğraf ${i + 1}'i arkaya al`}
                  >
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
        {gorseller.length < EN_FAZLA && (
          <li>
            <label
              htmlFor={kimlik}
              className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 bg-white text-center text-xs font-medium text-stone-600 transition hover:border-marka-500 hover:bg-marka-50 hover:text-marka-800"
            >
              <ImagePlus className="size-6" aria-hidden />
              Galeriden ekle
              <span className="font-normal text-stone-500">
                {gorseller.length}/{EN_FAZLA}
              </span>
            </label>
            <input
              ref={girdi}
              id={kimlik}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => dosyalarSecildi(e.target.files)}
            />
          </li>
        )}
        {gorseller.length < EN_FAZLA && (
          // Telefonda doğrudan arka kamerayı açar; masaüstünde kamera girdisi anlamsız olduğundan gizli
          <li className="hidden pointer-coarse:block">
            <label
              htmlFor={kameraKimlik}
              className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 bg-white text-center text-xs font-medium text-stone-600 transition hover:border-marka-500 hover:bg-marka-50 hover:text-marka-800"
            >
              <Camera className="size-6" aria-hidden />
              Fotoğraf çek
            </label>
            <input
              ref={kamera}
              id={kameraKimlik}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => dosyalarSecildi(e.target.files)}
            />
          </li>
        )}
      </ul>
    </div>
  );
}
