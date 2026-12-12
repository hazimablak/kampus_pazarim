import Image from "next/image";
import Link from "next/link";
import { ImageOff, MapPin } from "lucide-react";
import { fiyat, goreliZaman, ILAN_DURUMLARI, URUN_DURUMLARI, type IlanDurumu, type UrunDurumu } from "@/lib/format";
import { FavoriButonu } from "@/components/FavoriButonu";
import { Rozet, type RozetRengi } from "@/components/ui";

export type KartVerisi = {
  id: number;
  baslik: string;
  fiyat: string;
  urun_durumu: UrunDurumu;
  durum: IlanDurumu;
  olusturma_tarihi: Date;
  kapak_url: string | null;
  universite_adi: string;
  /** Etiketli örnek ilan (açılış dönemi): kartta "Örnek ilan" yazar */
  ornek?: boolean;
};

const DURUM_RENGI: Record<IlanDurumu, RozetRengi> = {
  aktif: "yesil",
  rezerve: "amber",
  satildi: "gri",
  kaldirildi: "gri",
  engellendi: "kirmizi",
};

export function IlanKarti({
  ilan,
  favori,
  girisli,
  ek,
}: {
  ilan: KartVerisi;
  /** Verilirse kalp düğmesi gösterilir */
  favori?: boolean;
  girisli: boolean;
  /** Kartın altına eklenecek bilgi (ör. bekleyen teklif sayısı) */
  ek?: React.ReactNode;
}) {
  const kampus = ilan.universite_adi.replace(/ Üniversitesi$/, "");
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs transition hover:border-stone-300 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-stone-100">
        {ilan.kapak_url ? (
          <Image
            src={ilan.kapak_url}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-stone-400">
            <ImageOff className="size-8" aria-hidden />
          </div>
        )}
        {ilan.ornek && (
          <span className="absolute top-2 left-2 rounded-full bg-murekkep/90 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
            Örnek ilan
          </span>
        )}
        {ilan.durum !== "aktif" && (
          <Rozet renk={DURUM_RENGI[ilan.durum]} className="absolute top-2 left-2 shadow-sm">
            {ILAN_DURUMLARI[ilan.durum]}
          </Rozet>
        )}
        {favori !== undefined && !ilan.ornek && (
          <div className="absolute top-2 right-2 z-10">
            <FavoriButonu ilanId={ilan.id} favoride={favori} girisli={girisli} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="rakam text-lg font-bold text-stone-900">{fiyat(ilan.fiyat)}</p>
        <h2 className="line-clamp-2 text-sm leading-snug text-stone-800">
          {/* Tüm kart tıklanabilir: bağlantının görünmez alanı kartı kaplar */}
          <Link href={`/ilan/${ilan.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {ilan.baslik}
          </Link>
        </h2>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-stone-500">
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{kampus}</span>
          </span>
          <span className="shrink-0">{goreliZaman(ilan.olusturma_tarihi)}</span>
        </div>
        <p className="sr-only">{URUN_DURUMLARI[ilan.urun_durumu]}</p>
        {ek && <div className="relative z-10 mt-2 border-t border-stone-100 pt-2">{ek}</div>}
      </div>
    </article>
  );
}

export function IlanIzgarasi({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{children}</div>;
}
