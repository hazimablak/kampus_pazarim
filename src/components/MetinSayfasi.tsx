/** Uzun metin sayfaları (gizlilik, koşullar, rehber) için okunaklı düzen */
export function MetinSayfasi({
  baslik,
  guncelleme,
  children,
}: {
  baslik: string;
  guncelleme?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-stone-900">{baslik}</h1>
      {guncelleme && <p className="mt-2 text-sm text-stone-500">Son güncelleme: {guncelleme}</p>}
      <div className="mt-8 space-y-4 leading-relaxed text-stone-700 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-stone-900 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-stone-900 [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}

/** İletişim adresi ortam değişkeninden (NEXT_PUBLIC_ILETISIM_EPOSTA); tanımlı değilse şikâyet/ayarlar yolu gösterilir */
export function Iletisim() {
  const eposta = process.env.NEXT_PUBLIC_ILETISIM_EPOSTA;
  return eposta ? (
    <a href={`mailto:${eposta}`} className="font-medium text-marka-700 underline">
      {eposta}
    </a>
  ) : (
    <span>uygulama içindeki şikâyet formu</span>
  );
}
