import { genelSayilar, universiteler, type GenelSayilar, type Universite } from "@/server/depolar/katalog";

// Faz 1 geçici ana sayfası: uygulama + veritabanı zincirinin uçtan uca çalıştığını gösterir.
// Faz 3-4'te gerçek ilan listesiyle değişecek.
export const dynamic = "force-dynamic";

async function veriyiOku(): Promise<{ sayilar: GenelSayilar; unis: Universite[] } | null> {
  try {
    const [sayilar, unis] = await Promise.all([genelSayilar(), universiteler()]);
    return { sayilar, unis };
  } catch (hata) {
    console.error("Ana sayfa verisi okunamadı:", hata);
    return null;
  }
}

export default async function AnaSayfa() {
  const veri = await veriyiOku();

  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-sm font-semibold tracking-wide text-indigo-700 uppercase">Yapım aşamasında</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Kampüs Pazarım</h1>
      <p className="mt-3 text-lg text-stone-600">
        Kampüsünde al, sat, pazarlık yap. Teklifini ver; satıcı kabul edince ürün senin için ayrılır, kampüste
        belirlenen noktada buluşursunuz.
      </p>

      {veri ? (
        <section className="mt-10 space-y-6">
          <dl className="grid grid-cols-3 gap-3">
            {[
              ["Üniversite", veri.sayilar.universite],
              ["Satıştaki ilan", veri.sayilar.aktif_ilan],
              ["Kullanıcı", veri.sayilar.kullanici],
            ].map(([ad, deger]) => (
              <div key={ad} className="rounded-xl border border-stone-200 bg-white p-4">
                <dt className="text-xs text-stone-500">{ad}</dt>
                <dd className="mt-1 text-2xl font-bold">{deger}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h2 className="mb-2 text-sm font-semibold text-stone-700">Kampüsler</h2>
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
              {veri.unis.map((u) => (
                <li key={u.id} className="flex justify-between px-4 py-2 text-sm">
                  <span>{u.ad}</span>
                  <span className="text-stone-500">@{u.eposta_alan_adi}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <p role="alert" className="mt-10 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Veritabanına bağlanılamadı. Yerelde <code>npm run pg:baslat</code>, Vercel&apos;de Neon bağlantısını kontrol
          et.
        </p>
      )}
    </main>
  );
}
