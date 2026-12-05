import Link from "next/link";
import { BadgeCheck, CircleCheck, Mail, School } from "lucide-react";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import { guvenliDonusYolu } from "@/server/dogrulama/auth";
import { dogrulamaDurumu, islemYapabilir } from "@/server/servisler/dogrulama";
import {
  epostaDogrulaAksiyon,
  epostaKoduGonderAksiyon,
  ogrenciDogrulaAksiyon,
  ogrenciKoduGonderAksiyon,
} from "@/app/actions/dogrulama";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi } from "@/components/stiller";
import { KodGirdisi } from "@/components/KodGirdisi";
import { Kart, LinkButon, Uyari } from "@/components/ui";

export const metadata = { title: "Hesabını doğrula" };

/** 6 haneli kod kutusu: telefonda sayı klavyesi açılır, SMS/e-posta kodu otomatik önerilir */
function KodAlani({ kimlik }: { kimlik: string }) {
  return (
    <Alan ad="kod" kimlik={kimlik} etiket="6 haneli kod">
      <KodGirdisi id={kimlik} />
    </Alan>
  );
}

function Adim({
  no,
  tamam,
  ikon: Ikon,
  baslik,
  children,
}: {
  no: number;
  tamam: boolean;
  ikon: typeof Mail;
  baslik: string;
  children: React.ReactNode;
}) {
  return (
    <Kart className={`p-5 sm:p-6 ${tamam ? "border-emerald-200 bg-emerald-50/40" : ""}`}>
      <div className="flex items-start gap-4">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tamam ? "bg-emerald-100 text-emerald-700" : "bg-marka-100 text-marka-800"}`}
        >
          {tamam ? <CircleCheck className="size-5" aria-hidden /> : <Ikon className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-stone-900">
            <span className="sr-only">Adım {no}: </span>
            {baslik}
          </h2>
          <div className="mt-2 text-sm text-stone-700">{children}</div>
        </div>
      </div>
    </Kart>
  );
}

export default async function Dogrula({
  searchParams,
}: {
  searchParams: Promise<{ sonra?: string; yeni?: string; adres?: string }>;
}) {
  const sp = await searchParams;
  const sonra = guvenliDonusYolu(sp.sonra);
  await girisZorunlu(`/dogrula${sp.sonra ? `?sonra=${encodeURIComponent(sonra)}` : ""}`);
  const d = await dogrulamaDurumu(await aktor());
  const okulKoduBekliyor = !!d.ogrenciKoduAdresi && !sp.adres;
  const hazir = islemYapabilir(d);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="mb-2">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          {sp.yeni ? "Hoş geldin! Son bir adım" : "Hesabını doğrula"}
        </h1>
        <p className="mt-1 text-stone-600">
          İlan ve teklif vermeden önce e-posta adresini bir kez doğrula. Okul e-postanı da doğrularsan ilanlarında
          “Doğrulanmış öğrenci” rozeti çıkar; alıcılar rozetli satıcıya daha çok güvenir.
        </p>
      </div>

      {hazir && (
        <Uyari tur="basari" baslik={d.ogrenciDogrulandi ? "Hazırsın! Doğrulanmış öğrencisin." : "Hazırsın!"}>
          {d.ogrenciDogrulandi
            ? "Artık ilan ve teklif verebilirsin; profilinde “Doğrulanmış öğrenci” rozeti görünür."
            : "Artık ilan ve teklif verebilirsin. İstersen aşağıdan okul e-postanı da doğrula, rozet kazan."}
          <div className="mt-3">
            <LinkButon href={sonra} boyut="kucuk">
              Devam et
            </LinkButon>
          </div>
        </Uyari>
      )}

      <Adim no={1} tamam={d.epostaDogrulandi} ikon={Mail} baslik="E-posta adresini doğrula">
        {d.epostaDogrulandi ? (
          <p className="break-words">{d.eposta} doğrulandı. Şifreni unutursan kod bu adrese gelir.</p>
        ) : (
          <>
            <p>
              <strong className="break-all">{d.eposta}</strong> adresine 6 haneli bir kod gönderdik. Gelmediyse Gereksiz
              (spam) klasörüne bak.
            </p>
            <AksiyonFormu action={epostaDogrulaAksiyon.bind(null, sonra)} className="mt-4 space-y-3">
              <KodAlani kimlik="eposta-kod" />
              <GonderButonu>Doğrula</GonderButonu>
            </AksiyonFormu>
            <div className="mt-3 max-w-xs">
              <AksiyonButonu aksiyon={epostaKoduGonderAksiyon} tur="sessiz" boyut="kucuk">
                Kodu tekrar gönder
              </AksiyonButonu>
            </div>
          </>
        )}
      </Adim>

      <Adim no={2} tamam={d.ogrenciDogrulandi} ikon={School} baslik="Öğrenci rozeti al (isteğe bağlı)">
        {d.ogrenciDogrulandi ? (
          <p className="flex items-center gap-1.5">
            <BadgeCheck className="size-4 shrink-0 text-marka-700" aria-hidden />
            <span className="break-all">{d.ogrenciEposta} ile doğrulandı.</span>
          </p>
        ) : d.kayitAdresiOkulAdresi && !d.epostaDogrulandi ? (
          <p>
            Okul e-postanla kayıt oldun: yukarıdaki kodu girince öğrenciliğin de doğrulanır, başka bir şey gerekmez.
          </p>
        ) : okulKoduBekliyor ? (
          <>
            <p>
              <strong className="break-all">{d.ogrenciKoduAdresi}</strong> adresine kod gönderdik.
            </p>
            <AksiyonFormu action={ogrenciDogrulaAksiyon.bind(null, sonra)} className="mt-4 space-y-3">
              <KodAlani kimlik="ogrenci-kod" />
              <GonderButonu>Öğrenciliğimi doğrula</GonderButonu>
            </AksiyonFormu>
            <p className="mt-3">
              <Link
                href={`/dogrula?adres=1&sonra=${encodeURIComponent(sonra)}`}
                className="text-marka-700 hover:underline"
              >
                Kod gelmedi ya da farklı adres yazacağım
              </Link>
            </p>
          </>
        ) : (
          <>
            <p>
              {d.universiteAdi} okul e-posta adresini yaz, gelen kodu gir; bu kadar. Okul adresin{" "}
              <strong>yalnızca bir kez</strong> kullanılır ve kimseye gösterilmez. Girişte kullanmak zorunda değilsin.
            </p>
            <AksiyonFormu action={ogrenciKoduGonderAksiyon} className="mt-4 space-y-3">
              <Alan ad="ogrenciEposta" etiket="Okul e-postan">
                <input
                  id="ogrenciEposta"
                  name="ogrenciEposta"
                  type="email"
                  autoComplete="off"
                  placeholder={`ad.soyad@ogr.${d.alanAdi}`}
                  className={girdiSinifi}
                />
              </Alan>
              <GonderButonu>Kod gönder</GonderButonu>
            </AksiyonFormu>
            <details className="mt-4 rounded-xl bg-stone-50 p-3">
              <summary className="cursor-pointer font-medium text-stone-800">Okul e-postama nasıl girerim?</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-600">
                <li>
                  Öğrenci e-postan üniversiteye kayıt olurken açılır; çoğu zaman öğrenci numaran ya da adın soyadındır.
                </li>
                <li>
                  Çoğu üniversitede Outlook (outlook.office.com) ya da Gmail üzerinden, öğrenci bilgi sistemi şifrenle
                  girilir.
                </li>
                <li>Hatırlamıyorsan üniversitenin bilgi işlem daire başkanlığının sayfasına bak ya da onlara sor.</li>
              </ul>
            </details>
          </>
        )}
      </Adim>

      {!hazir && (
        <p className="pt-2 text-center text-sm text-stone-600">
          Şimdi uğraşmak istemiyor musun?{" "}
          <Link href={sonra} className="font-medium text-marka-700 hover:underline">
            Şimdilik geç ve ilanlara göz at
          </Link>
          . İlan ya da teklif vermek istediğinde tekrar sorarız.
        </p>
      )}
    </div>
  );
}
