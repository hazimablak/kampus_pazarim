"use server";

import { revalidatePath } from "next/cache";
import { aktor } from "@/server/auth/istek";
import { formNesnesi } from "@/server/dogrulama/ortak";
import * as admin from "@/server/servisler/admin";
import { hataSonucu, type AksiyonSonucu } from "./sonuc";

// Yönetim paneli adaptörleri. Yetki her serviste adminGerekli ile yeniden kontrol edilir.

async function calistir(fn: () => Promise<unknown>, mesaj: string, yol: string): Promise<AksiyonSonucu> {
  try {
    await fn();
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(yol);
  return { mesaj };
}

export async function kullaniciAktiflikAksiyon(id: number, aktif: boolean): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.kullaniciAktifligi(await aktor(), Number(id), aktif),
    aktif ? "Hesap yeniden etkinleştirildi." : "Hesap askıya alındı; tüm oturumları kapatıldı.",
    "/admin/kullanicilar",
  );
}

export async function sikayetAksiyon(id: number, aksiyon: admin.SikayetAksiyonu): Promise<AksiyonSonucu> {
  const mesajlar: Record<admin.SikayetAksiyonu, string> = {
    ilani_engelle: "İlan engellendi, şikâyet kapatıldı.",
    kullaniciyi_askiya_al: "Kullanıcı askıya alındı, şikâyet kapatıldı.",
    reddet: "Şikâyet reddedildi.",
  };
  return calistir(
    async () => admin.sikayetiSonuclandir(await aktor(), Number(id), aksiyon),
    mesajlar[aksiyon],
    "/admin/sikayetler",
  );
}

export async function universiteKaydetAksiyon(
  id: number | null,
  _: AksiyonSonucu,
  fd: FormData,
): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.universiteKaydet(await aktor(), id === null ? null : Number(id), formNesnesi(fd)),
    id === null ? "Üniversite eklendi." : "Üniversite güncellendi.",
    "/admin/katalog",
  );
}

export async function universiteSilAksiyon(id: number): Promise<AksiyonSonucu> {
  return calistir(async () => admin.universiteSil(await aktor(), Number(id)), "Üniversite silindi.", "/admin/katalog");
}

export async function kategoriEkleAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.kategoriEkle(await aktor(), formNesnesi(fd)),
    "Kategori eklendi.",
    "/admin/katalog",
  );
}

export async function kategoriAdiAksiyon(id: number, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.kategoriAdiDegistir(await aktor(), Number(id), fd.get("ad")),
    "Kategori adı değişti.",
    "/admin/katalog",
  );
}

export async function kategoriSilAksiyon(id: number): Promise<AksiyonSonucu> {
  return calistir(async () => admin.kategoriSil(await aktor(), Number(id)), "Kategori silindi.", "/admin/katalog");
}

export async function noktaEkleAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.bulusmaNoktasiEkle(await aktor(), formNesnesi(fd)),
    "Buluşma noktası eklendi.",
    "/admin/katalog",
  );
}

export async function noktaGuncelleAksiyon(id: number, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.bulusmaNoktasiGuncelle(await aktor(), Number(id), formNesnesi(fd)),
    "Buluşma noktası güncellendi.",
    "/admin/katalog",
  );
}

export async function noktaSilAksiyon(id: number): Promise<AksiyonSonucu> {
  return calistir(
    async () => admin.bulusmaNoktasiSil(await aktor(), Number(id)),
    "Buluşma noktası silindi.",
    "/admin/katalog",
  );
}

export async function ornekIcerigiKaldirAksiyon(): Promise<AksiyonSonucu> {
  try {
    const r = await admin.ornekIcerigiKaldir(await aktor());
    revalidatePath("/", "layout");
    return { mesaj: `${r.ilan} örnek ilan ve ${r.kullanici} örnek hesap kaldırıldı.` };
  } catch (e) {
    return hataSonucu(e);
  }
}
