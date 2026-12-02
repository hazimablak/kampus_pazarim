import Image from "next/image";
import Link from "next/link";
import { ImageOff, Tag } from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { tekliflerim } from "@/server/servisler/teklif";
import { BosDurum, Kart, Rozet, SayfaBasligi, type RozetRengi } from "@/components/ui";
import { fiyat, goreliZaman, kisaAd, TEKLIF_DURUMLARI, type TeklifDurumu } from "@/lib/format";
import type { TeklifOzeti } from "@/server/depolar/teklif";

export const metadata = { title: "Teklifler" };

const RENK: Record<TeklifDurumu, RozetRengi> = {
  beklemede: "amber",
  kabul_edildi: "yesil",
  reddedildi: "gri",
  geri_cekildi: "gri",
  iptal: "kirmizi",
};

export default async function Teklifler({ searchParams }: { searchParams: Promise<{ tur?: string }> }) {
  await girisZorunlu("/hesabim/teklifler");
  const [{ verdiklerim, gelenler }, sp] = await Promise.all([tekliflerim(await aktor()), searchParams]);
  const verdigim = sp.tur === "verdigim";
  const liste = verdigim ? verdiklerim : gelenler;

  const sekme = (aktif: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium ${aktif ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"}`;

  return (
    <div>
      <SayfaBasligi baslik="Teklifler" />
      <div className="mb-5 flex gap-2" role="tablist">
        <Link href="/hesabim/teklifler" role="tab" aria-selected={!verdigim} className={sekme(!verdigim)}>
          Gelen ({gelenler.length})
        </Link>
        <Link href="/hesabim/teklifler?tur=verdigim" role="tab" aria-selected={verdigim} className={sekme(verdigim)}>
          Verdiğim ({verdiklerim.length})
        </Link>
      </div>

      {liste.length ? (
        <Kart className="overflow-hidden">
          <ul className="divide-y divide-stone-100">
            {liste.map((t) => (
              <TeklifSatiri key={t.id} t={t} verdigim={verdigim} />
            ))}
          </ul>
        </Kart>
      ) : (
        <BosDurum
          ikon={<Tag className="size-6" aria-hidden />}
          baslik={verdigim ? "Henüz teklif vermedin" : "İlanlarına henüz teklif gelmedi"}
          aciklama={verdigim ? "Beğendiğin bir ilanın sayfasından teklif verebilirsin." : undefined}
        />
      )}
    </div>
  );
}

function TeklifSatiri({ t, verdigim }: { t: TeklifOzeti; verdigim: boolean }) {
  return (
    <li>
      <Link href={`/ilan/${t.ilan_id}#surec`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-stone-100">
          {t.kapak_url ? (
            <Image src={t.kapak_url} alt="" fill sizes="56px" className="object-cover" />
          ) : (
            <ImageOff className="m-4 size-6 text-stone-400" aria-hidden />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-stone-900">{t.ilan_baslik}</span>
          <span className="block text-xs text-stone-500">
            {verdigim ? "Satıcı" : "Alıcı"}: {kisaAd(t.karsi_taraf)} · {goreliZaman(t.olusturma_tarihi)} · ilan fiyatı{" "}
            {fiyat(t.ilan_fiyat)}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="rakam font-bold text-stone-900">{fiyat(t.tutar)}</span>
          <Rozet renk={RENK[t.durum]}>{TEKLIF_DURUMLARI[t.durum]}</Rozet>
        </span>
      </Link>
    </li>
  );
}
