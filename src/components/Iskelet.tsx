// Yükleniyor iskeletleri: sayfa sunucuda hazırlanırken içeriğin şeklini gösterir (düzen kaymaz).
// Ekran okuyucuya tek bir "Yükleniyor" duyurulur; gri kutular aria-hidden.

function Kutu({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-stone-200/70 motion-reduce:animate-none ${className}`} />;
}

function Duyuru() {
  return (
    <p role="status" className="sr-only">
      Yükleniyor…
    </p>
  );
}

export function KartIskeleti() {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white" aria-hidden>
      <Kutu className="aspect-[4/3] rounded-none" />
      <div className="space-y-2 p-3">
        <Kutu className="h-4 w-3/4" />
        <Kutu className="h-5 w-1/3" />
        <Kutu className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function IlanListesiIskeleti() {
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <Duyuru />
      <div className="hidden space-y-3 lg:block" aria-hidden>
        <Kutu className="h-10" />
        <Kutu className="h-10" />
        <Kutu className="h-10" />
        <Kutu className="h-24" />
      </div>
      <div>
        <div className="mb-4 space-y-2" aria-hidden>
          <Kutu className="h-6 w-48" />
          <Kutu className="h-4 w-32" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <KartIskeleti key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SayfaIskeleti() {
  return (
    <div className="space-y-4">
      <Duyuru />
      <div className="space-y-4" aria-hidden>
        <Kutu className="h-7 w-56" />
        <Kutu className="h-10 w-full max-w-md" />
        <Kutu className="h-20 rounded-2xl" />
        <Kutu className="h-20 rounded-2xl" />
        <Kutu className="h-20 rounded-2xl" />
      </div>
    </div>
  );
}
