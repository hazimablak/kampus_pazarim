import {
  Bell,
  CalendarCheck,
  CheckCheck,
  CircleX,
  PackageCheck,
  RotateCcw,
  ShieldAlert,
  Star,
  Tag,
} from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { bildirimlerim, type BildirimSatiri, type BildirimTuru } from "@/server/servisler/bildirim";
import { bildirimeGitAksiyon, tumunuOkunduSayAksiyon } from "@/app/actions/pazar";
import { BosDurum, Kart, SayfaBasligi, butonSinifi } from "@/components/ui";
import { fiyat, goreliZaman, kisaAd } from "@/lib/format";

export const metadata = { title: "Bildirimler" };

const IKON: Record<BildirimTuru, typeof Bell> = {
  yeni_teklif: Tag,
  teklif_kabul: CalendarCheck,
  teklif_red: CircleX,
  islem_iptal: CircleX,
  ilan_tekrar_satista: RotateCcw,
  islem_tamamlandi: PackageCheck,
  degerlendirme_hatirlatma: Star,
  ilan_kaldirildi: ShieldAlert,
};

/** Bildirim metni tabloda tutulmaz; türünden ve ilgili kayıttan burada üretilir (ilan başlığı hep güncel) */
function metin(b: BildirimSatiri): React.ReactNode {
  const ilan = <strong className="font-semibold text-stone-900">{b.ilan_baslik ?? "Silinmiş ilan"}</strong>;
  const kisi = b.karsi_taraf ? kisaAd(b.karsi_taraf) : "Karşı taraf";
  const tutar = b.teklif_tutar ? fiyat(b.teklif_tutar) : "";
  switch (b.tur) {
    case "yeni_teklif":
      return (
        <>
          {kisi}, {ilan} ilanına <strong className="font-semibold text-stone-900">{tutar}</strong> teklif verdi.
        </>
      );
    case "teklif_kabul":
      return <>{ilan} için teklifin kabul edildi! Buluşma yeri ve saatine bak.</>;
    case "teklif_red":
      return (
        <>
          {ilan} için {tutar} teklifin kabul edilmedi.
        </>
      );
    case "islem_iptal":
      return (
        <>
          {kisi}, {ilan} buluşmasını iptal etti. İlan tekrar satışta.
        </>
      );
    case "ilan_tekrar_satista":
      return <>{ilan} tekrar satışta. İstersen yeniden teklif verebilirsin.</>;
    case "islem_tamamlandi":
      return <>{ilan} teslim edildi olarak işaretlendi.</>;
    case "degerlendirme_hatirlatma":
      return (
        <>
          {ilan} alım-satımında {kisi} adlı kişiyi değerlendirmeyi unutma.
        </>
      );
    case "ilan_kaldirildi":
      return <>{ilan} kullanım koşullarına aykırı bulunduğu için yönetici tarafından kaldırıldı.</>;
  }
}

function hedef(b: BildirimSatiri): string {
  if (!b.ilan_id) return "/bildirimler";
  return b.tur === "yeni_teklif" || b.tur === "teklif_kabul" ? `/ilan/${b.ilan_id}#surec` : `/ilan/${b.ilan_id}`;
}

export default async function Bildirimler() {
  await girisZorunlu("/bildirimler");
  const liste = await bildirimlerim(await aktor());
  const okunmamis = liste.filter((b) => !b.okundu).length;

  return (
    <div className="mx-auto max-w-2xl">
      <SayfaBasligi baslik="Bildirimler" aciklama={okunmamis ? `${okunmamis} okunmamış bildirim` : "Hepsini okudun."}>
        {okunmamis > 0 && (
          <form action={tumunuOkunduSayAksiyon}>
            <button className={butonSinifi("ikincil", "orta")}>
              <CheckCheck className="size-4" aria-hidden /> Tümünü okundu say
            </button>
          </form>
        )}
      </SayfaBasligi>

      {liste.length ? (
        <Kart className="overflow-hidden">
          <ul className="divide-y divide-stone-100">
            {liste.map((b) => {
              const Ikon = IKON[b.tur];
              return (
                <li key={b.id}>
                  <form action={bildirimeGitAksiyon.bind(null, Number(b.id), hedef(b))}>
                    <button
                      className={`flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-stone-50 ${b.okundu ? "" : "bg-marka-50/50"}`}
                    >
                      <span
                        className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${b.okundu ? "bg-stone-100 text-stone-500" : "bg-marka-100 text-marka-800"}`}
                      >
                        <Ikon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-stone-700">{metin(b)}</span>
                        <span className="mt-1 block text-xs text-stone-500">{goreliZaman(b.olusturma_tarihi)}</span>
                      </span>
                      {!b.okundu && (
                        <span className="mt-2 size-2.5 shrink-0 rounded-full bg-sakiz-500">
                          <span className="sr-only">okunmadı</span>
                        </span>
                      )}
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        </Kart>
      ) : (
        <BosDurum
          ikon={<Bell className="size-6" aria-hidden />}
          baslik="Henüz bildirimin yok"
          aciklama="Teklif geldiğinde, teklifin kabul edildiğinde ya da buluşma değiştiğinde burada göreceksin."
        />
      )}
      <p className="mt-4 text-center text-xs text-stone-500">Son 50 bildirim gösterilir.</p>
    </div>
  );
}
