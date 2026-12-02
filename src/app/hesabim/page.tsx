import Link from "next/link";
import { ChevronRight, Heart, Package, Plus, Settings, ShoppingBag, Tag } from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { ilanlarim, favorilerim } from "@/server/servisler/ilan";
import { alimSatimlarim, tekliflerim } from "@/server/servisler/teklif";
import { Avatar, Kart, KampusRozeti, LinkButon, Uyari } from "@/components/ui";
import { fiyat, tarihSaat } from "@/lib/format";

export const metadata = { title: "Hesabım" };

export default async function Hesabim() {
  const k = await girisZorunlu("/hesabim");
  const a = await aktor();
  const [ilanlar, teklifler, islemler, favoriler] = await Promise.all([
    ilanlarim(a),
    tekliflerim(a),
    alimSatimlarim(a),
    favorilerim(a),
  ]);
  const bekleyenBulusmalar = islemler.filter((i) => i.islem_durum === "bekliyor");
  const yanitBekleyen = teklifler.gelenler.filter((t) => t.durum === "beklemede").length;
  const degerlendirilecek = islemler.filter((i) => i.islem_durum === "tamamlandi" && !i.degerlendirdim);
  const alanAdi = k.eposta.split("@")[1] ?? "";

  const kutular = [
    {
      href: "/hesabim/ilanlar",
      ad: "Satıştaki ilanlarım",
      deger: ilanlar.filter((i) => i.durum === "aktif").length,
      ikon: Package,
    },
    { href: "/hesabim/teklifler", ad: "Yanıt bekleyen teklif", deger: yanitBekleyen, ikon: Tag },
    { href: "/hesabim/alim-satim", ad: "Ayarlanmış buluşma", deger: bekleyenBulusmalar.length, ikon: ShoppingBag },
    { href: "/hesabim/favoriler", ad: "Favori", deger: favoriler.length, ikon: Heart },
  ];

  return (
    <div className="space-y-6">
      <Kart className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar ad={k.adSoyad} id={k.id} boyut="buyuk" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-stone-900">{k.adSoyad}</h1>
          <p className="text-sm text-stone-600">{k.universiteAdi}</p>
          <div className="mt-2">
            <KampusRozeti alanAdi={alanAdi} dogrulandi={k.ogrenciDogrulandi} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButon href={`/kullanici/${k.id}`} tur="ikincil">
            Profilimi gör
          </LinkButon>
          <LinkButon href="/ilan/yeni">
            <Plus className="size-4" aria-hidden /> İlan ver
          </LinkButon>
        </div>
      </Kart>

      {bekleyenBulusmalar.map((i) => (
        <Uyari key={i.islem_id} tur="uyari" baslik={`Buluşma: ${i.baslik}`}>
          {tarihSaat(i.bulusma_zamani)} · {i.bulusma_noktasi ?? "nokta belirtilmedi"} · {fiyat(i.satis_fiyati)}.{" "}
          <Link href={`/ilan/${i.ilan_id}#surec`} className="font-medium underline">
            Ayrıntılar
          </Link>
        </Uyari>
      ))}
      {degerlendirilecek.map((i) => (
        <Uyari key={i.islem_id} baslik="Değerlendirme bekliyor">
          {i.baslik} alım-satımını değerlendir; puanlar kampüsteki güveni artırır.{" "}
          <Link href={`/ilan/${i.ilan_id}#surec`} className="font-medium underline">
            Şimdi değerlendir
          </Link>
        </Uyari>
      ))}

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kutular.map(({ href, ad, deger, ikon: Ikon }) => (
          <li key={href}>
            <Link
              href={href}
              className="block rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-stone-300 hover:shadow-sm"
            >
              <Ikon className="size-5 text-marka-700" aria-hidden />
              <p className="rakam mt-3 text-2xl font-bold text-stone-900">{deger}</p>
              <p className="text-sm text-stone-600">{ad}</p>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href="/hesabim/ayarlar"
        className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-sm font-medium text-stone-800 hover:bg-stone-50"
      >
        <span className="flex items-center gap-3">
          <Settings className="size-5 text-stone-500" aria-hidden /> Şifre, oturumlar, engellenenler ve hesap silme
        </span>
        <ChevronRight className="size-4 text-stone-400" aria-hidden />
      </Link>
    </div>
  );
}
