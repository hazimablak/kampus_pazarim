import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Filtreleri koruyarak sayfa bağlantıları üretir: ?q=...&sayfa=N (paylaşılabilir adres) */
export function Sayfalama({
  sayfa,
  sayfaSayisi,
  yol,
  parametreler,
}: {
  sayfa: number;
  sayfaSayisi: number;
  yol: string;
  parametreler: Record<string, string | undefined>;
}) {
  if (sayfaSayisi <= 1) return null;
  const adres = (s: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(parametreler)) if (v) p.set(k, v);
    if (s > 1) p.set("sayfa", String(s));
    const q = p.toString();
    return q ? `${yol}?${q}` : yol;
  };

  // 1 … 4 5 [6] 7 8 … 20
  const goster = new Set([1, sayfaSayisi, sayfa - 1, sayfa, sayfa + 1].filter((s) => s >= 1 && s <= sayfaSayisi));
  const liste = [...goster].sort((a, b) => a - b);

  const kutu = "flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-medium";
  return (
    <nav aria-label="Sayfalar" className="mt-8 flex items-center justify-center gap-1">
      {sayfa > 1 ? (
        <Link href={adres(sayfa - 1)} className={`${kutu} text-stone-700 hover:bg-stone-100`} aria-label="Önceki sayfa">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={`${kutu} text-stone-300`} aria-hidden>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {liste.map((s, i) => (
        <span key={s} className="flex items-center gap-1">
          {i > 0 && s - liste[i - 1]! > 1 && <span className="px-1 text-stone-400">…</span>}
          {s === sayfa ? (
            <span aria-current="page" className={`${kutu} bg-marka-700 text-white`}>
              {s}
            </span>
          ) : (
            <Link href={adres(s)} className={`${kutu} text-stone-700 hover:bg-stone-100`}>
              {s}
            </Link>
          )}
        </span>
      ))}
      {sayfa < sayfaSayisi ? (
        <Link
          href={adres(sayfa + 1)}
          className={`${kutu} text-stone-700 hover:bg-stone-100`}
          aria-label="Sonraki sayfa"
        >
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={`${kutu} text-stone-300`} aria-hidden>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
