import Image from "next/image";
import Link from "next/link";
import { CalendarClock, ImageOff, MapPin, ShoppingBag } from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { alimSatimlarim } from "@/server/servisler/teklif";
import { BosDurum, Kart, Rozet, SayfaBasligi } from "@/components/ui";
import { fiyat, ISLEM_DURUMLARI, kisaAd, tarih, tarihSaat } from "@/lib/format";

export const metadata = { title: "Alım-satımlarım" };

export default async function AlimSatim() {
  const k = await girisZorunlu("/hesabim/alim-satim");
  const liste = await alimSatimlarim(await aktor());

  return (
    <div>
      <SayfaBasligi
        baslik="Alım-satımlarım"
        aciklama="Kabul edilen teklifler: ayarlanan buluşmalar ve geçmiş alışverişlerin."
      />
      {liste.length ? (
        <div className="space-y-3">
          {liste.map((i) => {
            const saticiyim = i.satici_id === k.id;
            const karsi = saticiyim ? i.alici_ad : i.satici_ad;
            return (
              <Kart key={i.islem_id} className="p-4">
                <Link href={`/ilan/${i.ilan_id}#surec`} className="flex gap-4">
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    {i.kapak_url ? (
                      <Image src={i.kapak_url} alt="" fill sizes="80px" className="object-cover" />
                    ) : (
                      <ImageOff className="m-7 size-6 text-stone-400" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <Rozet renk={saticiyim ? "marka" : "mavi"}>{saticiyim ? "Satış" : "Alış"}</Rozet>
                      <Rozet
                        renk={i.islem_durum === "bekliyor" ? "amber" : i.islem_durum === "tamamlandi" ? "yesil" : "gri"}
                      >
                        {ISLEM_DURUMLARI[i.islem_durum]}
                      </Rozet>
                      {i.islem_durum === "tamamlandi" && !i.degerlendirdim && <Rozet renk="kirmizi">Değerlendir</Rozet>}
                    </span>
                    <span className="mt-1 block truncate font-medium text-stone-900">{i.baslik}</span>
                    <span className="block text-sm text-stone-600">
                      {saticiyim ? "Alıcı" : "Satıcı"}: {kisaAd(karsi)} ·{" "}
                      <span className="rakam font-semibold text-stone-900">{fiyat(i.satis_fiyati)}</span>
                    </span>
                    {i.islem_durum === "bekliyor" ? (
                      <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-amber-900">
                        <span className="flex items-center gap-1">
                          <CalendarClock className="size-4" aria-hidden /> {tarihSaat(i.bulusma_zamani)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="size-4" aria-hidden /> {i.bulusma_noktasi ?? "Nokta belirtilmedi"}
                        </span>
                      </span>
                    ) : (
                      i.sonuclanma_tarihi && (
                        <span className="mt-1 block text-xs text-stone-500">{tarih(i.sonuclanma_tarihi)}</span>
                      )
                    )}
                  </span>
                </Link>
              </Kart>
            );
          })}
        </div>
      ) : (
        <BosDurum
          ikon={<ShoppingBag className="size-6" aria-hidden />}
          baslik="Henüz alım-satımın yok"
          aciklama="Bir teklifin kabul edildiğinde ya da sen bir teklifi kabul ettiğinde buluşma burada görünür."
        />
      )}
    </div>
  );
}
