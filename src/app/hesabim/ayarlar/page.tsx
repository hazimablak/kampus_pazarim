import Link from "next/link";
import { KeyRound, LogOut, MonitorSmartphone, Trash2, UserX } from "lucide-react";
import { aktor, girisZorunlu, oturumTokeni } from "@/server/auth/istek";
import { oturumlarim } from "@/server/servisler/auth";
import { engellediklerim } from "@/server/servisler/hesap";
import { cikisAksiyon, tumOturumlariKapatAksiyon } from "@/app/actions/auth";
import { engelKaldirAksiyon, hesabiSilAksiyon, sifreDegistirAksiyon } from "@/app/actions/pazar";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi } from "@/components/stiller";
import { Kart, Rozet, butonSinifi } from "@/components/ui";
import { goreliZaman, kisaAd, tarih } from "@/lib/format";

export const metadata = { title: "Hesap ayarları" };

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

function Bolum({
  id,
  ikon: Ikon,
  baslik,
  aciklama,
  children,
  tehlike = false,
}: {
  id: string;
  ikon: typeof KeyRound;
  baslik: string;
  aciklama?: string;
  children: React.ReactNode;
  tehlike?: boolean;
}) {
  return (
    <Kart className={`scroll-mt-24 p-5 sm:p-6 ${tehlike ? "border-red-200" : ""}`}>
      <section id={id} aria-labelledby={`${id}-baslik`}>
        <h2
          id={`${id}-baslik`}
          className={`flex items-center gap-2 text-lg font-semibold ${tehlike ? "text-red-800" : "text-stone-900"}`}
        >
          <Ikon className="size-5" aria-hidden /> {baslik}
        </h2>
        {aciklama && <p className="mt-1 text-sm text-stone-600">{aciklama}</p>}
        <div className="mt-5">{children}</div>
      </section>
    </Kart>
  );
}

export default async function Ayarlar() {
  const k = await girisZorunlu("/hesabim/ayarlar");
  const a = await aktor();
  const [oturumlar, engelliler] = await Promise.all([oturumlarim(a, (await oturumTokeni())!), engellediklerim(a)]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Kart className="p-5 sm:p-6">
        <h1 className="text-lg font-semibold text-stone-900">Hesap bilgileri</h1>
        <dl className="mt-4 grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
          <dt className="text-stone-500">Ad soyad</dt>
          <dd className="text-stone-900">{k.adSoyad}</dd>
          <dt className="text-stone-500">E-posta</dt>
          <dd className="break-all text-stone-900">{k.eposta}</dd>
          <dt className="text-stone-500">Kampüs</dt>
          <dd className="text-stone-900">{k.universiteAdi}</dd>
          <dt className="text-stone-500">Rol</dt>
          <dd className="text-stone-900">{k.rol === "admin" ? "Yönetici" : "Öğrenci"}</dd>
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          {k.epostaDogrulandi ? (
            <Rozet renk="yesil">E-posta doğrulandı</Rozet>
          ) : (
            <Rozet renk="amber">E-posta doğrulanmadı</Rozet>
          )}
          {k.ogrenciDogrulandi ? (
            <Rozet renk="marka">Doğrulanmış öğrenci</Rozet>
          ) : (
            <Rozet renk="amber">Öğrencilik doğrulanmadı</Rozet>
          )}
          {(!k.epostaDogrulandi || !k.ogrenciDogrulandi) && (
            <Link href="/dogrula?sonra=/hesabim/ayarlar" className="font-medium text-marka-700 hover:underline">
              Doğrula
            </Link>
          )}
        </div>
        <p className="mt-4 text-xs text-stone-500">
          E-posta adresin başka kullanıcılara gösterilmez. Profilinde adın “{kisaAd(k.adSoyad)}” olarak görünür.
        </p>
      </Kart>

      <Bolum
        id="sifre-degistir"
        ikon={KeyRound}
        baslik="Şifre değiştir"
        aciklama="Şifren değişince diğer cihazlardaki oturumların kapanır."
      >
        <AksiyonFormu action={sifreDegistirAksiyon} className="space-y-4">
          <Alan ad="mevcutSifre" etiket="Mevcut şifre">
            <input
              id="mevcutSifre"
              name="mevcutSifre"
              type="password"
              required
              autoComplete="current-password"
              className={girdiSinifi}
            />
          </Alan>
          <Alan ad="yeniSifre" etiket="Yeni şifre" ipucu="En az 8 karakter; en az bir harf ve bir rakam.">
            <input
              id="yeniSifre"
              name="yeniSifre"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className={girdiSinifi}
            />
          </Alan>
          <Alan ad="yeniSifreTekrar" etiket="Yeni şifre (tekrar)">
            <input
              id="yeniSifreTekrar"
              name="yeniSifreTekrar"
              type="password"
              required
              autoComplete="new-password"
              className={girdiSinifi}
            />
          </Alan>
          <GonderButonu>Şifreyi değiştir</GonderButonu>
        </AksiyonFormu>
      </Bolum>

      <Bolum
        id="oturumlar"
        ikon={MonitorSmartphone}
        baslik="Açık oturumlar"
        aciklama="Tanımadığın bir cihaz görürsen tüm cihazlardan çıkış yap ve şifreni değiştir."
      >
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
          {oturumlar.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium text-stone-900">
                  {cihazAdi(o.kullanici_araci)}
                  {o.bu_cihaz && (
                    <Rozet renk="yesil" className="ml-2">
                      bu cihaz
                    </Rozet>
                  )}
                </p>
                <p className="text-xs text-stone-500">
                  Giriş: {tarih(o.olusturma_tarihi)} ({goreliZaman(o.olusturma_tarihi)})
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={tumOturumlariKapatAksiyon}>
            <button className={butonSinifi("tehlike", "orta")}>Tüm cihazlardan çık</button>
          </form>
          <form action={cikisAksiyon}>
            <button className={butonSinifi("ikincil", "orta")}>
              <LogOut className="size-4" aria-hidden /> Bu cihazdan çık
            </button>
          </form>
        </div>
      </Bolum>

      <Bolum
        id="engellenenler"
        ikon={UserX}
        baslik="Engellediğin kullanıcılar"
        aciklama="Engellediğin kişilerin ilanlarını görmezsin; birbirinize teklif veremezsiniz."
      >
        {engelliler.length ? (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
            {engelliler.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <Link href={`/kullanici/${e.id}`} className="font-medium text-stone-900 hover:underline">
                    {kisaAd(e.ad_soyad)}
                  </Link>
                  <span className="block text-xs text-stone-500">{goreliZaman(e.olusturma_tarihi)} engellendi</span>
                </span>
                <AksiyonButonu aksiyon={engelKaldirAksiyon.bind(null, e.id)} boyut="kucuk">
                  Engeli kaldır
                </AksiyonButonu>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone-600">
            Engellediğin kimse yok. Bir kullanıcının profilinden engelleyebilirsin.
          </p>
        )}
      </Bolum>

      <Bolum
        id="hesap-sil"
        ikon={Trash2}
        baslik="Hesabı sil"
        tehlike
        aciklama="Hesabın kalıcı olarak silinir ve geri getirilemez."
      >
        <ul className="mb-5 list-disc space-y-1 pl-5 text-sm text-stone-700">
          <li>Adın, e-posta adresin ve şifren silinir; aynı e-postayla yeniden kayıt olabilirsin.</li>
          <li>Alım-satım geçmişi olmayan ilanların ve fotoğrafları silinir; diğerleri yayından kalkar.</li>
          <li>Bekleyen tekliflerin geri çekilir; ilanlarına gelen teklifler reddedilir.</li>
          <li>
            Tamamlanmış alım-satımlar ve yorumlar, karşı tarafın geçmişi olduğu için “Silinmiş Kullanıcı” adıyla kalır.
          </li>
        </ul>
        <AksiyonFormu action={hesabiSilAksiyon} className="space-y-4">
          <Alan ad="sifre" etiket="Onaylamak için şifreni gir">
            <input
              id="sifre"
              name="sifre"
              type="password"
              required
              autoComplete="current-password"
              className={girdiSinifi}
            />
          </Alan>
          <Alan ad="onay" etiket="Onay">
            <label className="flex items-start gap-3 text-sm text-stone-700">
              <input id="onay" type="checkbox" name="onay" value="evet" className="mt-0.5 size-4 accent-red-700" />
              Hesabımın ve yukarıdaki verilerin kalıcı olarak silineceğini anlıyorum.
            </label>
          </Alan>
          <GonderButonu tur="tehlikeDolu">Hesabımı kalıcı olarak sil</GonderButonu>
        </AksiyonFormu>
      </Bolum>
    </div>
  );
}
