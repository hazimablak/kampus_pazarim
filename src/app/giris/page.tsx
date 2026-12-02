import Link from "next/link";
import { redirect } from "next/navigation";
import { aktifKullanici } from "@/server/auth/istek";
import { guvenliDonusYolu } from "@/server/dogrulama/auth";
import { girisAksiyon } from "@/app/actions/auth";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi } from "@/components/stiller";

export const metadata = { title: "Giriş yap" };

export default async function GirisSayfasi({ searchParams }: { searchParams: Promise<{ sonra?: string }> }) {
  const sonra = guvenliDonusYolu((await searchParams).sonra);
  if (await aktifKullanici()) redirect(sonra);

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-bold">Giriş yap</h1>
      <AksiyonFormu action={girisAksiyon} className="mt-5 space-y-4">
        <input type="hidden" name="sonra" value={sonra} />
        <Alan ad="eposta" etiket="E-posta">
          <input id="eposta" name="eposta" type="email" required autoComplete="email" className={girdiSinifi} />
        </Alan>
        <div className="-mb-1 flex justify-end">
          <Link href="/sifremi-unuttum" className="text-sm font-medium text-marka-700 hover:underline">
            Şifremi unuttum
          </Link>
        </div>
        <Alan ad="sifre" etiket="Şifre">
          <input
            id="sifre"
            name="sifre"
            type="password"
            required
            autoComplete="current-password"
            className={girdiSinifi}
          />
        </Alan>
        <GonderButonu className="w-full">Giriş yap</GonderButonu>
      </AksiyonFormu>
      <p className="mt-5 text-center text-sm text-stone-600">
        Hesabın yok mu?{" "}
        <Link href="/kayit" className="font-medium text-marka-700 hover:underline">
          Kayıt ol
        </Link>
      </p>
    </div>
  );
}
