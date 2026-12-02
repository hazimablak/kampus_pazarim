import { notFound, redirect } from "next/navigation";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { aramaSecenekleri, duzenlenecekIlan } from "@/server/servisler/ilan";
import { UygulamaHatasi } from "@/server/hatalar";
import { ilanDuzenleAksiyon } from "@/app/actions/pazar";
import { IlanFormu } from "@/components/IlanFormu";
import { Kart, SayfaBasligi } from "@/components/ui";

export const metadata = { title: "İlanı düzenle" };

export default async function IlanDuzenle({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  await girisZorunlu(`/ilan/${id}/duzenle`);
  let ilan;
  try {
    ilan = await duzenlenecekIlan(await aktor(), id);
  } catch (e) {
    // Başkasının ilanı ya da yok: varlığını belli etme. Satılmış/kaldırılmış: ilan sayfasına dön.
    if (e instanceof UygulamaHatasi && e.kod === "CAKISMA") redirect(`/ilan/${id}`);
    notFound();
  }
  const { kategoriler } = await aramaSecenekleri();
  return (
    <div className="mx-auto max-w-2xl">
      <SayfaBasligi baslik="İlanı düzenle" aciklama={ilan.baslik} />
      <Kart className="p-5 sm:p-6">
        <IlanFormu
          aksiyon={ilanDuzenleAksiyon.bind(null, ilan.id)}
          kategoriler={kategoriler}
          gonderEtiketi="Değişiklikleri kaydet"
          varsayilan={{
            baslik: ilan.baslik,
            aciklama: ilan.aciklama,
            fiyat: Number(ilan.fiyat).toLocaleString("tr-TR", { maximumFractionDigits: 2 }),
            kategoriId: ilan.kategori_id,
            urunDurumu: ilan.urun_durumu,
            gorseller: ilan.gorseller,
          }}
        />
      </Kart>
    </div>
  );
}
