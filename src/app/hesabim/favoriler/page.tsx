import { Heart } from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { favorilerim } from "@/server/servisler/ilan";
import { IlanIzgarasi, IlanKarti } from "@/components/IlanKarti";
import { BosDurum, LinkButon, SayfaBasligi } from "@/components/ui";

export const metadata = { title: "Favorilerim" };

export default async function Favorilerim() {
  await girisZorunlu("/hesabim/favoriler");
  const liste = await favorilerim(await aktor());
  return (
    <div>
      <SayfaBasligi
        baslik="Favorilerim"
        aciklama="Eklediğin sırayla. Rezerve ve satılan ilanlar rozetle gösterilir; yayından kalkanlar tekrar yayınlanınca geri gelir."
      />
      {liste.length ? (
        <IlanIzgarasi>
          {liste.map((i) => (
            <IlanKarti key={i.id} ilan={i} girisli favori />
          ))}
        </IlanIzgarasi>
      ) : (
        <BosDurum
          ikon={<Heart className="size-6" aria-hidden />}
          baslik="Favori ilanın yok"
          aciklama="Beğendiğin ilanlardaki kalbe dokun; burada toplansın."
        >
          <LinkButon href="/">İlanlara göz at</LinkButon>
        </BosDurum>
      )}
    </div>
  );
}
