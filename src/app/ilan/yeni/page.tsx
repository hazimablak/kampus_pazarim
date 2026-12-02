import { girisZorunlu } from "@/server/auth/istek";
import { aramaSecenekleri } from "@/server/servisler/ilan";
import { ilanOlusturAksiyon } from "@/app/actions/pazar";
import { IlanFormu } from "@/components/IlanFormu";
import { Kart, SayfaBasligi } from "@/components/ui";

export const metadata = { title: "İlan ver" };

export default async function YeniIlan() {
  const k = await girisZorunlu("/ilan/yeni");
  const { kategoriler } = await aramaSecenekleri();
  return (
    <div className="mx-auto max-w-2xl">
      <SayfaBasligi
        baslik="İlan ver"
        aciklama={`İlanın ${k.universiteAdi} kampüsünde yayınlanır; buluşma da orada olur.`}
      />
      <Kart className="p-5 sm:p-6">
        <IlanFormu aksiyon={ilanOlusturAksiyon} kategoriler={kategoriler} gonderEtiketi="İlanı yayınla" />
      </Kart>
    </div>
  );
}
