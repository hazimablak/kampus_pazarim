"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aktor, oturumCereziSil, oturumTokeni } from "@/server/auth/istek";
import { formNesnesi } from "@/server/dogrulama/ortak";
import { guvenliDonusYolu } from "@/server/dogrulama/auth";
import * as ilan from "@/server/servisler/ilan";
import * as teklif from "@/server/servisler/teklif";
import * as hesap from "@/server/servisler/hesap";
import { okunduSay } from "@/server/servisler/bildirim";
import { hataSonucu, type AksiyonSonucu } from "./sonuc";

// İnce adaptörler: form → servis → sayfayı tazele / yönlendir. İş kuralı yok (PROJE_PLANI.md §5.1 kural 1).
// Kimlikler (ilan/teklif id) bind ile gelir; istemci bunları değiştirebilir, bu yüzden her biri serviste yetkiyle
// yeniden doğrulanır (sahibi mi, tarafı mı, yönetici mi).

const kimlik = (deger: unknown) => Number(deger);

// ---------------------------------------------------------------- İlan

function ilanFormu(fd: FormData) {
  return { ...formNesnesi(fd), gorseller: fd.getAll("gorseller").filter((g) => typeof g === "string") };
}

export async function ilanOlusturAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  let id: number;
  try {
    ({ id } = await ilan.ilanOlustur(await aktor(), ilanFormu(fd)));
  } catch (e) {
    return hataSonucu(e);
  }
  redirect(`/ilan/${id}?yeni=1`);
}

export async function ilanDuzenleAksiyon(ilanId: number, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await ilan.ilanDuzenle(await aktor(), kimlik(ilanId), ilanFormu(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  redirect(`/ilan/${ilanId}`);
}

export async function ilanKaldirAksiyon(ilanId: number): Promise<AksiyonSonucu> {
  try {
    await ilan.ilanKaldir(await aktor(), kimlik(ilanId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  return { mesaj: "İlan yayından kaldırıldı. İstediğin zaman tekrar yayınlayabilirsin." };
}

export async function ilanYayinlaAksiyon(ilanId: number): Promise<AksiyonSonucu> {
  try {
    await ilan.ilanYayinla(await aktor(), kimlik(ilanId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  return { mesaj: "İlan tekrar yayında." };
}

export async function ilanSilAksiyon(ilanId: number): Promise<AksiyonSonucu> {
  try {
    await ilan.ilanSil(await aktor(), kimlik(ilanId));
  } catch (e) {
    return hataSonucu(e);
  }
  redirect("/hesabim/ilanlar?silindi=1");
}

export async function ilanEngelleAksiyon(ilanId: number): Promise<AksiyonSonucu> {
  try {
    await ilan.ilanEngelle(await aktor(), kimlik(ilanId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  return { mesaj: "İlan engellendi; satıcıya bildirildi." };
}

export async function favoriAksiyon(ilanId: number, favori: boolean): Promise<AksiyonSonucu> {
  try {
    await ilan.favoriAyarla(await aktor(), kimlik(ilanId), favori);
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath("/hesabim/favoriler");
  return {};
}

// ---------------------------------------------------------------- Teklif ve işlem

export async function teklifVerAksiyon(ilanId: number, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await teklif.teklifVer(await aktor(), kimlik(ilanId), formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  return { mesaj: "Teklifin satıcıya iletildi. Yanıt verdiğinde bildirim alacaksın." };
}

export async function teklifGeriCekAksiyon(teklifId: number, ilanId: number): Promise<AksiyonSonucu> {
  try {
    await teklif.teklifGeriCek(await aktor(), kimlik(teklifId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  revalidatePath("/hesabim/teklifler");
  return { mesaj: "Teklifin geri çekildi." };
}

export async function teklifReddetAksiyon(teklifId: number, ilanId: number): Promise<AksiyonSonucu> {
  try {
    await teklif.teklifReddet(await aktor(), kimlik(teklifId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  revalidatePath("/hesabim/teklifler");
  return { mesaj: "Teklif reddedildi." };
}

export async function teklifKabulAksiyon(
  teklifId: number,
  ilanId: number,
  _: AksiyonSonucu,
  fd: FormData,
): Promise<AksiyonSonucu> {
  try {
    await teklif.teklifKabulEt(await aktor(), kimlik(teklifId), formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  redirect(`/ilan/${ilanId}?kabul=1#surec`);
}

export async function islemTamamlaAksiyon(islemId: number, ilanId: number): Promise<AksiyonSonucu> {
  try {
    await teklif.islemiTamamla(await aktor(), kimlik(islemId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  revalidatePath("/hesabim/alim-satim");
  return { mesaj: "Teslim edildi olarak işaretlendi. Şimdi karşı tarafı değerlendirebilirsin." };
}

export async function islemIptalAksiyon(islemId: number, ilanId: number): Promise<AksiyonSonucu> {
  try {
    await teklif.islemiIptalEt(await aktor(), kimlik(islemId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  revalidatePath("/hesabim/alim-satim");
  return { mesaj: "Buluşma iptal edildi; ilan tekrar satışta." };
}

export async function degerlendirAksiyon(
  islemId: number,
  ilanId: number,
  _: AksiyonSonucu,
  fd: FormData,
): Promise<AksiyonSonucu> {
  try {
    await teklif.degerlendir(await aktor(), kimlik(islemId), formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath(`/ilan/${ilanId}`);
  revalidatePath("/hesabim/alim-satim");
  return { mesaj: "Değerlendirmen kaydedildi. Teşekkürler!" };
}

// ---------------------------------------------------------------- Bildirim

export async function tumunuOkunduSayAksiyon(): Promise<void> {
  await okunduSay(await aktor(), null);
  revalidatePath("/", "layout");
}

/** Bildirime tıklanınca: okundu işaretle, ilgili sayfaya git */
export async function bildirimeGitAksiyon(bildirimId: number, hedef: string): Promise<void> {
  await okunduSay(await aktor(), [kimlik(bildirimId)]);
  redirect(guvenliDonusYolu(hedef));
}

// ---------------------------------------------------------------- Hesap, engel, şikâyet

export async function sifreDegistirAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    const { kapatilan } = await hesap.sifreDegistir(await aktor(), formNesnesi(fd), (await oturumTokeni()) ?? "");
    return {
      mesaj: kapatilan
        ? `Şifren değişti. Güvenliğin için diğer ${kapatilan} cihazdaki oturum kapatıldı.`
        : "Şifren değişti.",
    };
  } catch (e) {
    return hataSonucu(e);
  }
}

export async function hesabiSilAksiyon(_: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await hesap.hesabiSil(await aktor(), formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  await oturumCereziSil();
  redirect("/hesap-silme?tamam=1");
}

export async function engelleAksiyon(kullaniciId: number): Promise<AksiyonSonucu> {
  try {
    await hesap.kullaniciyiEngelle(await aktor(), kimlik(kullaniciId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath("/", "layout");
  return { mesaj: "Kullanıcı engellendi. Artık ilanlarını görmeyecek, birbirinize teklif veremeyeceksiniz." };
}

export async function engelKaldirAksiyon(kullaniciId: number): Promise<AksiyonSonucu> {
  try {
    await hesap.engeliKaldir(await aktor(), kimlik(kullaniciId));
  } catch (e) {
    return hataSonucu(e);
  }
  revalidatePath("/", "layout");
  return { mesaj: "Engel kaldırıldı." };
}

export async function ilanSikayetAksiyon(ilanId: number, _: AksiyonSonucu, fd: FormData): Promise<AksiyonSonucu> {
  try {
    await hesap.sikayetEt(await aktor(), { ilanId: kimlik(ilanId) }, formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  return { mesaj: "Şikâyetin yöneticilere iletildi. Teşekkürler; kampüsü birlikte güvenli tutuyoruz." };
}

export async function kullaniciSikayetAksiyon(
  kullaniciId: number,
  _: AksiyonSonucu,
  fd: FormData,
): Promise<AksiyonSonucu> {
  try {
    await hesap.sikayetEt(await aktor(), { kullaniciId: kimlik(kullaniciId) }, formNesnesi(fd));
  } catch (e) {
    return hataSonucu(e);
  }
  return { mesaj: "Şikâyetin yöneticilere iletildi. Teşekkürler; kampüsü birlikte güvenli tutuyoruz." };
}
