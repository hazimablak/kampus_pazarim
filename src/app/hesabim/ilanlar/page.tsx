import { Eye, Heart, PackageOpen, Plus, Tag } from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { ilanlarim } from "@/server/servisler/ilan";
import { IlanIzgarasi, IlanKarti } from "@/components/IlanKarti";
import { BosDurum, LinkButon, SayfaBasligi, Uyari } from "@/components/ui";

export const metadata = { title: "İlanlarım" };

export default async function Ilanlarim({ searchParams }: { searchParams: Promise<{ silindi?: string }> }) {
  await girisZorunlu("/hesabim/ilanlar");
  const [liste, sp] = await Promise.all([ilanlarim(await aktor()), searchParams]);

  return (
    <div>
      <SayfaBasligi baslik="İlanlarım" aciklama={`${liste.length} ilan`}>
        <LinkButon href="/ilan/yeni">
          <Plus className="size-4" aria-hidden /> Yeni ilan
        </LinkButon>
      </SayfaBasligi>
      {sp.silindi && (
        <Uyari tur="basari" className="mb-6">
          İlan ve fotoğrafları silindi.
        </Uyari>
      )}
      {liste.length ? (
        <IlanIzgarasi>
          {liste.map((i) => (
            <IlanKarti
              key={i.id}
              ilan={i}
              girisli
              ek={
                <div className="flex items-center gap-3 text-xs text-stone-600">
                  <span className="flex items-center gap-1" title="Görüntülenme">
                    <Eye className="size-3.5" aria-hidden />
                    <span className="sr-only">Görüntülenme:</span> {i.goruntulenme_sayisi}
                  </span>
                  <span className="flex items-center gap-1" title="Favori">
                    <Heart className="size-3.5" aria-hidden />
                    <span className="sr-only">Favori:</span> {i.favori_sayisi}
                  </span>
                  {i.bekleyen_teklif > 0 && (
                    <span className="flex items-center gap-1 font-semibold text-marka-800">
                      <Tag className="size-3.5" aria-hidden /> {i.bekleyen_teklif} teklif
                    </span>
                  )}
                </div>
              }
            />
          ))}
        </IlanIzgarasi>
      ) : (
        <BosDurum
          ikon={<PackageOpen className="size-6" aria-hidden />}
          baslik="Henüz ilanın yok"
          aciklama="Kullanmadığın ders kitabı, lamba ya da kulaklık başka bir öğrencinin işine yarar."
        >
          <LinkButon href="/ilan/yeni">İlk ilanını ver</LinkButon>
        </BosDurum>
      )}
    </div>
  );
}
