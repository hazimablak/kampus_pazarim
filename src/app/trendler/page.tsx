import { ChartNoAxesColumnIncreasing, Flame } from "lucide-react";
import { aktor as aktorAl } from "@/server/auth/istek";
import { aramaSecenekleri, populerIlanlar, trendKategoriler } from "@/server/servisler/ilan";
import { IlanIzgarasi, IlanKarti } from "@/components/IlanKarti";
import { BosDurum, Kart, SayfaBasligi, butonSinifi } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Trendler",
  description: "Kampüste bu hafta en çok ilgi gören ilanlar ve kategoriler.",
};

export default async function Trendler({ searchParams }: { searchParams: Promise<{ uni?: string }> }) {
  const a = await aktorAl();
  const { universiteler } = await aramaSecenekleri();
  const istenen = (await searchParams).uni;
  // Girişliyse varsayılan kendi kampüsü; "tum" ile hepsi
  const uniId = istenen === "tum" ? null : istenen && Number(istenen) > 0 ? Number(istenen) : (a?.universiteId ?? null);
  const [populer, trend] = await Promise.all([populerIlanlar(uniId, 10), trendKategoriler(uniId)]);

  // Üniversite bazında grupla (sorgu zaten üniversite + ana kategori GROUP BY yapıyor)
  const gruplar = new Map<string, typeof trend>();
  for (const t of trend) gruplar.set(t.universite_adi, [...(gruplar.get(t.universite_adi) ?? []), t]);

  return (
    <div className="space-y-8">
      <SayfaBasligi
        baslik="Trendler"
        aciklama="Son 7 günde en çok ilgi görenler (aynı kişinin tekrar bakışları sayılmaz)."
      >
        <form className="flex items-center gap-2">
          <label htmlFor="t-uni" className="sr-only">
            Kampüs
          </label>
          <select
            id="t-uni"
            name="uni"
            defaultValue={uniId ?? "tum"}
            className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm focus:border-marka-600 focus:outline-none"
          >
            <option value="tum">Tüm kampüsler</option>
            {universiteler.map((u) => (
              <option key={u.id} value={u.id}>
                {u.ad}
              </option>
            ))}
          </select>
          <button className={butonSinifi("ikincil", "orta")}>Göster</button>
        </form>
      </SayfaBasligi>

      <section aria-labelledby="populer-baslik">
        <h2 id="populer-baslik" className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900">
          <Flame className="size-5 text-amber-600" aria-hidden /> En çok ilgi gören 10 ilan
        </h2>
        {populer.length ? (
          <IlanIzgarasi>
            {populer.map((i, n) => (
              <IlanKarti
                key={i.id}
                ilan={i}
                girisli={!!a}
                ek={
                  <p className="flex items-center justify-between text-xs text-stone-600">
                    <span className="font-semibold text-stone-900">#{n + 1}</span>
                    <span>
                      {i.goruntulenme} görüntülenme · {i.favori} favori
                    </span>
                  </p>
                }
              />
            ))}
          </IlanIzgarasi>
        ) : (
          <BosDurum baslik="Bu hafta henüz yeterli veri yok" aciklama="İlanlar görüntülendikçe burada sıralanır." />
        )}
      </section>

      <section aria-labelledby="kategori-baslik">
        <h2 id="kategori-baslik" className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900">
          <ChartNoAxesColumnIncreasing className="size-5 text-marka-700" aria-hidden /> Kampüslere göre trend
          kategoriler
        </h2>
        {gruplar.size ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[...gruplar].map(([uni, satirlar]) => {
              const enCok = Math.max(...satirlar.map((s) => s.goruntulenme));
              return (
                <Kart key={uni} className="p-5">
                  <h3 className="mb-4 font-semibold text-stone-900">{uni}</h3>
                  <ol className="space-y-3">
                    {satirlar.map((s) => (
                      <li key={s.kategori_id}>
                        <div className="mb-1 flex justify-between gap-2 text-sm">
                          <span className="text-stone-800">{s.kategori_adi}</span>
                          <span className="rakam text-stone-600">
                            {s.goruntulenme} görüntülenme · {s.ilan_sayisi} ilan
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-stone-100" aria-hidden>
                          <div
                            className="h-full rounded-full bg-marka-600"
                            style={{ width: `${Math.max(4, (s.goruntulenme / enCok) * 100)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ol>
                </Kart>
              );
            })}
          </div>
        ) : (
          <BosDurum baslik="Bu hafta henüz yeterli veri yok" />
        )}
      </section>
    </div>
  );
}
