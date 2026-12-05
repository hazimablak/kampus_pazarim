import Link from "next/link";
import { Handshake, MapPinned, PackageSearch, School, TrendingUp } from "lucide-react";
import { aktor as aktorAl, aktifKullanici } from "@/server/auth/istek";
import { acilisDurumu, aramaSecenekleri, ilanAra, populerIlanlar } from "@/server/servisler/ilan";
import { AcilisSeridi } from "@/components/AcilisSeridi";
import { FiltreFormu, FiltrePaneli, SiralamaFormu } from "@/components/FiltreFormu";
import { IlanIzgarasi, IlanKarti } from "@/components/IlanKarti";
import { Maskot } from "@/components/Logo";
import { Sayfalama } from "@/components/Sayfalama";
import { BosDurum, LinkButon, Uyari } from "@/components/ui";

export const dynamic = "force-dynamic";

type Parametreler = Record<string, string | string[] | undefined>;

/** Aynı parametre birden çok kez gelirse ilkini al (?q=a&q=b) */
function duz(p: Parametreler): Record<string, string> {
  const s: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) {
    const deger = Array.isArray(v) ? v[0] : v;
    if (deger) s[k] = deger;
  }
  return s;
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Parametreler> }) {
  const q = duz(await searchParams).q;
  return q ? { title: `"${q.slice(0, 60)}" araması` } : {};
}

export default async function AnaSayfa({ searchParams }: { searchParams: Promise<Parametreler> }) {
  const p = duz(await searchParams);
  const [a, k] = await Promise.all([aktorAl(), aktifKullanici()]);
  const [sonuc, secenekler] = await Promise.all([ilanAra(a, p), aramaSecenekleri()]);
  const f = sonuc.filtre;

  // Vitrin (karşılama + popüler) yalnızca filtresiz ilk sayfada
  const filtreli = !!(f.q || f.kategoriId || f.min !== null || f.max !== null || p.uni || sonuc.sayfa > 1);
  const [populer, acilis] = filtreli
    ? [[], null]
    : await Promise.all([populerIlanlar(f.universiteId, 4), acilisDurumu()]);
  const favoriler = new Set(sonuc.favoriler);

  const kampusAdi = f.universiteId
    ? (secenekler.universiteler.find((u) => u.id === f.universiteId)?.ad ?? "Kampüs")
    : "Tüm kampüsler";
  const kategoriAdi = f.kategoriId ? secenekler.kategoriler.find((x) => x.id === f.kategoriId)?.ad : null;

  // Sayfalama ve sıralamada korunacak filtreler
  const korunan: Record<string, string> = {};
  if (f.q) korunan.q = f.q;
  if (p.uni) korunan.uni = p.uni;
  if (f.kategoriId) korunan.kategori = String(f.kategoriId);
  if (f.min !== null) korunan.min = String(f.min);
  if (f.max !== null) korunan.max = String(f.max);

  return (
    <div className="space-y-8">
      {p.sifre === "yenilendi" && (
        <Uyari tur="basari" baslik="Şifren yenilendi.">
          Giriş yaptın. Güvenliğin için diğer cihazlardaki oturumların kapatıldı.
        </Uyari>
      )}
      {!filtreli && !k && <Karsilama />}
      {acilis && <AcilisSeridi ogrenci={acilis.ogrenci} ilan={acilis.ilan} girisli={!!k} />}

      {populer.length > 0 && (
        <section aria-labelledby="populer-baslik">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 id="populer-baslik" className="flex items-center gap-2 text-lg font-semibold text-stone-900">
              <TrendingUp className="size-5 text-marka-700" aria-hidden />
              Kampüste bu hafta popüler
            </h2>
            <Link href="/trendler" className="shrink-0 text-sm font-medium text-marka-700 hover:underline">
              Tüm trendler
            </Link>
          </div>
          <IlanIzgarasi>
            {populer.map((i) => (
              <IlanKarti key={i.id} ilan={i} girisli={!!a} favori={a ? favoriler.has(i.id) : false} />
            ))}
          </IlanIzgarasi>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside>
          <FiltrePaneli
            etkinSayisi={[p.uni, f.kategoriId, f.min, f.max].filter((x) => x !== null && x !== undefined).length}
          >
            <FiltreFormu
              q={f.q}
              uni={f.universiteId}
              kategori={f.kategoriId}
              min={f.min}
              max={f.max}
              sirala={f.sirala}
              universiteler={secenekler.universiteler}
              kategoriler={secenekler.kategoriler}
            />
          </FiltrePaneli>
        </aside>

        <section aria-labelledby="sonuc-baslik">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 id="sonuc-baslik" className="text-xl font-bold tracking-tight text-stone-900">
                {f.q ? <>“{f.q}” için sonuçlar</> : (kategoriAdi ?? "Satıştaki ilanlar")}
              </h1>
              <p className="text-sm text-stone-600">
                {kampusAdi} · <span className="rakam">{sonuc.toplam.toLocaleString("tr-TR")}</span> ilan
              </p>
            </div>
            {sonuc.toplam > 1 && <SiralamaFormu parametreler={korunan} sirala={f.sirala} />}
          </div>

          {sonuc.ilanlar.length ? (
            <IlanIzgarasi>
              {sonuc.ilanlar.map((i) => (
                <IlanKarti key={i.id} ilan={i} girisli={!!a} favori={favoriler.has(i.id)} />
              ))}
            </IlanIzgarasi>
          ) : (
            <BosDurum
              ikon={<PackageSearch className="size-6" aria-hidden />}
              baslik={sonuc.toplam ? "Bu sayfada ilan yok" : "Aradığın ilan bulunamadı"}
              aciklama={
                f.universiteId
                  ? "Filtreleri gevşetmeyi ya da tüm kampüslerde aramayı dene."
                  : "Filtreleri gevşetmeyi dene. Belki de ilk ilanı sen verirsin!"
              }
            >
              <div className="flex flex-wrap justify-center gap-2">
                {f.universiteId && (
                  <LinkButon href={`/?${new URLSearchParams({ ...korunan, uni: "tum" }).toString()}`} tur="ikincil">
                    Tüm kampüslerde ara
                  </LinkButon>
                )}
                <LinkButon href="/ilan/yeni">İlan ver</LinkButon>
              </div>
            </BosDurum>
          )}

          <Sayfalama
            sayfa={sonuc.sayfa}
            sayfaSayisi={sonuc.sayfaSayisi}
            yol="/"
            parametreler={{ ...korunan, sirala: f.sirala === "yeni" ? undefined : f.sirala }}
          />
        </section>
      </div>
    </div>
  );
}

function Karsilama() {
  const maddeler = [
    {
      ikon: School,
      baslik: "Kimin öğrenci olduğu belli",
      metin: "Okul e-postasını doğrulayanın ilanında rozet görünür.",
    },
    { ikon: MapPinned, baslik: "Kampüste buluş", metin: "Satıcı, kampüsteki kalabalık bir noktayı seçer." },
    { ikon: Handshake, baslik: "Görmeden ödeme yok", metin: "Kargo yok, komisyon yok; ürünü görüp elden ödersin." },
  ];
  return (
    <section className="relative overflow-hidden rounded-3xl bg-murekkep px-6 py-10 text-white sm:px-10 sm:py-12">
      <Maskot className="pointer-events-none absolute -top-2 right-2 hidden size-56 rotate-6 md:block lg:right-10 lg:size-64" />
      <div className="max-w-2xl">
        <p className="font-baslik text-lg font-black text-marka-300">kampüsün ikinci el çarşısı</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Kampüsündeki öğrencilerden al, sat, pazarlık yap.
        </h1>
        <p className="mt-3 text-lg text-stone-300">
          Ders kitabından mini buzdolabına; mezun olanın eşyası yeni gelene. Teklifini ver, satıcı kabul edince kampüste
          buluşun.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <LinkButon href="/kayit" boyut="buyuk">
            Ücretsiz kayıt ol
          </LinkButon>
          <LinkButon href="/guvenli-alisveris" tur="koyuSessiz" boyut="buyuk">
            Nasıl çalışır?
          </LinkButon>
        </div>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-3">
        {maddeler.map(({ ikon: Ikon, baslik, metin }) => (
          <li key={baslik} className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-marka-300">
              <Ikon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-semibold">{baslik}</span>
              <span className="text-sm text-stone-300">{metin}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
