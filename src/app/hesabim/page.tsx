import { aktor, girisZorunlu, oturumTokeni } from "@/server/auth/istek";
import { oturumlarim } from "@/server/servisler/auth";
import { cikisAksiyon, tumOturumlariKapatAksiyon } from "@/app/actions/auth";

export const metadata = { title: "Hesabım" };

const tarih = (d: Date) =>
  new Date(d).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

/** "Mozilla/5.0 (Windows NT 10.0…) … Chrome/…" → "Chrome · Windows" gibi okunur bir özet */
function cihazAdi(ua: string | null): string {
  if (!ua) return "Bilinmeyen cihaz";
  const tarayici = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Tarayıcı";
  const sistem = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return sistem ? `${tarayici} · ${sistem}` : tarayici;
}

export default async function Hesabim() {
  const k = await girisZorunlu("/hesabim");
  const liste = await oturumlarim(await aktor(), (await oturumTokeni())!);

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <section>
        <h1 className="text-2xl font-bold">Hesabım</h1>
        <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-y-2 rounded-xl border border-stone-200 bg-white p-4 text-sm">
          <dt className="text-stone-500">Ad soyad</dt>
          <dd>{k.adSoyad}</dd>
          <dt className="text-stone-500">E-posta</dt>
          <dd>{k.eposta}</dd>
          <dt className="text-stone-500">Kampüs</dt>
          <dd>{k.universiteAdi}</dd>
          <dt className="text-stone-500">Rol</dt>
          <dd>{k.rol === "admin" ? "Yönetici" : "Öğrenci"}</dd>
        </dl>
      </section>

      <section>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">Açık oturumlar</h2>
          <form action={tumOturumlariKapatAksiyon}>
            <button className="text-sm font-medium text-red-700 hover:underline">Tüm cihazlardan çık</button>
          </form>
        </div>
        <p className="mt-1 text-sm text-stone-600">Tanımadığın bir cihaz görürsen tüm cihazlardan çıkış yap.</p>
        <ul className="mt-3 divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
          {liste.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">
                  {cihazAdi(o.kullanici_araci)}
                  {o.bu_cihaz && (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                      bu cihaz
                    </span>
                  )}
                </p>
                <p className="text-xs text-stone-500">Giriş: {tarih(o.olusturma_tarihi)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form action={cikisAksiyon}>
        <button className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm hover:bg-stone-100">
          Çıkış yap
        </button>
      </form>
    </div>
  );
}
