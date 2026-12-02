"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aktor, istekBaglami, oturumCereziYaz } from "@/server/auth/istek";
import { formNesnesi } from "@/server/dogrulama/ortak";
import { guvenliDonusYolu } from "@/server/dogrulama/auth";
import * as d from "@/server/servisler/dogrulama";
import { hataSonucu, type AksiyonSonucu } from "./sonuc";

// Doğrulama akışının ince adaptörleri

export async function epostaKoduGonderAksiyon(): Promise<AksiyonSonucu> {
  try {
    const { eposta } = await d.epostaKoduGonder(await aktor());
    return { mesaj: `Yeni kodu ${eposta} adresine gönderdik.` };
  } catch (e) {
    return hataSonucu(e);
  }
}

export async function epostaDogrulaAksiyon(sonra: string, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  let ogrenci: boolean;
  try {
    ({ ogrenciDeDogrulandi: ogrenci } = await d.epostaDogrula(await aktor(), formNesnesi(fd)));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath("/", "layout");
  // Öğrencilik de doğrulandıysa iş bitti: kullanıcı kaldığı yere döner
  if (ogrenci) redirect(guvenliDonusYolu(sonra));
  return { mesaj: "E-posta adresin doğrulandı." };
}

export async function ogrenciKoduGonderAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await d.ogrenciKoduGonder(await aktor(), formNesnesi(fd));
    revalidatePath("/dogrula"); // sayfa kod kutusunu ve adresi gösterir; ayrıca mesaj gerekmez
    return {};
  } catch (e) {
    return hataSonucu(e);
  }
}

export async function ogrenciDogrulaAksiyon(sonra: string, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await d.ogrenciDogrula(await aktor(), formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath("/", "layout");
  redirect(guvenliDonusYolu(sonra));
}

export async function sifreKoduAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await d.sifreKoduGonder(formNesnesi(fd), await istekBaglami());
    return { mesaj: "Bu adres kayıtlıysa birkaç dakika içinde bir kod gelecek. Gereksiz (spam) klasörüne de bak." };
  } catch (e) {
    return hataSonucu(e);
  }
}

export async function sifreSifirlaAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    const { token } = await d.sifreSifirla(formNesnesi(fd), await istekBaglami());
    await oturumCereziYaz(token);
  } catch (e) {
    return hataSonucu(e);
  }
  redirect("/?sifre=yenilendi");
}
