"use server";

import { redirect } from "next/navigation";
import { aktor, istekBaglami, oturumCereziSil, oturumCereziYaz, oturumTokeni } from "@/server/auth/istek";
import { guvenliDonusYolu } from "@/server/dogrulama/auth";
import { formNesnesi } from "@/server/dogrulama/ortak";
import * as auth from "@/server/servisler/auth";
import { hataSonucu, type AksiyonSonucu } from "./sonuc";

// İnce adaptörler: formu al → servisi çağır → çerezi yaz → yönlendir (PROJE_PLANI.md §5.1)

export async function kayitAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    const { token } = await auth.kayitOl(formNesnesi(fd), await istekBaglami());
    await oturumCereziYaz(token);
  } catch (e) {
    return hataSonucu(e);
  }
  redirect("/dogrula?yeni=1"); // redirect try dışında: Next.js yönlendirmeyi hata fırlatarak yapar
}

export async function girisAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  const veri = formNesnesi(fd);
  try {
    const { token } = await auth.girisYap(veri, await istekBaglami());
    await oturumCereziYaz(token);
  } catch (e) {
    return hataSonucu(e);
  }
  redirect(guvenliDonusYolu(veri.sonra));
}

export async function cikisAksiyon(): Promise<void> {
  await auth.cikisYap(await oturumTokeni());
  await oturumCereziSil();
  redirect("/");
}

export async function tumOturumlariKapatAksiyon(): Promise<void> {
  await auth.tumOturumlariKapat(await aktor());
  await oturumCereziSil();
  redirect("/giris");
}
