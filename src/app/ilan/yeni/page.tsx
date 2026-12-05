import { girisZorunlu } from "@/server/auth/istek";
import { aramaSecenekleri } from "@/server/servisler/ilan";
import { islemYapabilir } from "@/server/servisler/dogrulama";
import { ilanOlusturAksiyon } from "@/app/actions/pazar";
import { IlanFormu } from "@/components/IlanFormu";
import { MailCheck } from "lucide-react";
import { BosDurum, Kart, LinkButon, SayfaBasligi } from "@/components/ui";

export const metadata = { title: "İlan ver" };

export default async function YeniIlan() {
  const k = await girisZorunlu("/ilan/yeni");
  if (!islemYapabilir(k)) {
    return (
      <div className="mx-auto max-w-lg">
        <BosDurum
          ikon={<MailCheck className="size-6" aria-hidden />}
          baslik="Önce e-posta adresini doğrula"
          aciklama="İlan vermek için e-postana gelen 6 haneli kodu bir kez girmen yeterli."
        >
          <LinkButon href="/dogrula?sonra=/ilan/yeni">E-postamı doğrula</LinkButon>
        </BosDurum>
      </div>
    );
  }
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
