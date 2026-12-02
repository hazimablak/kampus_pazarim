import Link from "next/link";
import { redirect } from "next/navigation";
import { aktifKullanici } from "@/server/auth/istek";
import { SifreSifirlama } from "@/components/SifreSifirlama";

export const metadata = { title: "Şifremi unuttum" };

export default async function SifremiUnuttum() {
  if (await aktifKullanici()) redirect("/hesabim/ayarlar#sifre-degistir");
  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-bold">Şifremi unuttum</h1>
      <p className="mt-1 mb-5 text-sm text-stone-600">E-posta adresine bir kod gönderelim, yeni şifreni belirle.</p>
      <SifreSifirlama />
      <p className="mt-5 text-center text-sm text-stone-600">
        Hatırladın mı?{" "}
        <Link href="/giris" className="font-medium text-marka-700 hover:underline">
          Giriş yap
        </Link>
      </p>
    </div>
  );
}
