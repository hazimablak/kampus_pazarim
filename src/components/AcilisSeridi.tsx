import { Sparkles } from "lucide-react";

// "Yeni açıldı" şeridi: az ilanı "kimse kullanmıyor" değil "yeni ve erken" olarak anlatır.
// Sayılar gerçek; 100 öğrenciye ulaşınca şerit kendiliğinden kalkar.

const HEDEF = 100;
const SITE = "https://bedesten.marifetlabs.com";

export function AcilisSeridi({ ogrenci, ilan, girisli }: { ogrenci: number; ilan: number; girisli: boolean }) {
  if (ogrenci >= HEDEF) return null;
  const oran = Math.max(4, Math.round((ogrenci / HEDEF) * 100));
  const davet = `Kampüste ikinci el al-sat için Bedesten açıldı; öğrenciden öğrenciye, kargo yok. İlk 100 öğrenciden biri ol: ${SITE}`;
  return (
    <section
      aria-label="Bedesten yeni açıldı"
      className="flex flex-col gap-4 rounded-2xl border border-marka-200 bg-marka-50 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-murekkep text-marka-300">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-stone-900">
          Bedesten Siirt&apos;te yeni açıldı: ilk {HEDEF} öğrenciden biri ol.
        </p>
        <p className="mt-0.5 text-sm text-stone-700">
          Şu an <span className="rakam font-semibold">{ogrenci}</span> öğrenci katıldı,{" "}
          <span className="rakam font-semibold">{ilan}</span> ilan satışta.{" "}
          {girisli
            ? "Çevrendekilere haber ver, çarşı büyüsün."
            : "İlan az, görünürlük çok: ilk ilanlar hemen öne çıkar."}
        </p>
        <div
          className="mt-2 h-2 max-w-sm overflow-hidden rounded-full bg-white ring-1 ring-marka-200"
          role="progressbar"
          aria-label="İlk 100 öğrenci"
          aria-valuemin={0}
          aria-valuemax={HEDEF}
          aria-valuenow={ogrenci}
        >
          <div className="h-full rounded-full bg-marka-500" style={{ width: `${oran}%` }} />
        </div>
      </div>
      {girisli && (
        <a
          href={`https://wa.me/?text=${encodeURIComponent(davet)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-murekkep px-4 text-sm font-medium text-white hover:bg-stone-800"
        >
          WhatsApp&apos;ta paylaş
        </a>
      )}
    </section>
  );
}
