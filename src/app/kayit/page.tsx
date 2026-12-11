import Link from "next/link";
import { redirect } from "next/navigation";
import { aktifKullanici } from "@/server/auth/istek";
import { kayitUniversiteleri } from "@/server/servisler/auth";
import { kayitAksiyon } from "@/app/actions/auth";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi } from "@/components/stiller";

export const metadata = { title: "Kayıt ol" };

export default async function KayitSayfasi() {
  if (await aktifKullanici()) redirect("/");
  const unis = await kayitUniversiteleri();

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-bold">Kayıt ol</h1>
      <p className="mt-1 text-sm text-stone-600">
        Her gün kullandığın e-postayla kayıt ol; adresine gelen kodu girince ilan ve teklif verebilirsin. Okul e-postası
        şart değil, istersen sonra doğrulayıp öğrenci rozeti alırsın.
      </p>
      <AksiyonFormu action={kayitAksiyon} className="mt-5 space-y-4">
        <Alan ad="adSoyad" etiket="Ad soyad">
          <input
            id="adSoyad"
            name="adSoyad"
            required
            minLength={3}
            maxLength={100}
            autoComplete="name"
            className={girdiSinifi}
          />
        </Alan>
        <Alan ad="universiteId" etiket="Üniversiten">
          <select id="universiteId" name="universiteId" required defaultValue="" className={girdiSinifi}>
            <option value="" disabled>
              Seç…
            </option>
            {unis.map((u) => (
              <option key={u.id} value={u.id}>
                {u.ad}
              </option>
            ))}
          </select>
        </Alan>
        <Alan
          ad="eposta"
          etiket="E-posta"
          ipucu="Gmail gibi kişisel adresin olabilir. Okul adresini yazarsan öğrenci rozetini de aynı kodla alırsın."
        >
          <input
            id="eposta"
            name="eposta"
            type="email"
            required
            autoComplete="email"
            placeholder="ornek@gmail.com"
            className={girdiSinifi}
          />
        </Alan>
        <Alan ad="sifre" etiket="Şifre" ipucu="En az 8 karakter; en az bir harf ve bir rakam.">
          <input
            id="sifre"
            name="sifre"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={girdiSinifi}
          />
        </Alan>
        <GonderButonu className="w-full">Hesap oluştur</GonderButonu>
      </AksiyonFormu>
      <p className="mt-5 text-center text-sm text-stone-600">
        Zaten üye misin?{" "}
        <Link href="/giris" className="font-medium text-marka-700 hover:underline">
          Giriş yap
        </Link>
      </p>
    </div>
  );
}
