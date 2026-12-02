import "server-only";
import { randomBytes } from "node:crypto";
import { transaction } from "@/server/db";
import { aktorGerekli, type Aktor } from "@/server/auth/yetki";
import { sifreDogrula, sifreHashle } from "@/server/auth/sifre";
import { tokenOzeti } from "@/server/auth/token";
import * as kullanici from "@/server/depolar/kullanici";
import * as ilanDeposu from "@/server/depolar/ilan";
import { digerOturumlariSil } from "@/server/depolar/oturum";
import { bildirimleriEkle } from "@/server/depolar/bildirim";
import {
  alicininTeklifleriniGeriCek,
  devamEdenIslemVarMi,
  hakkindakiYorumlar,
  ilanTeklifleriniReddet,
} from "@/server/depolar/teklif";
import { sikayetEkle } from "@/server/depolar/sikayet";
import { gorselleriKaldir } from "@/server/depolama";
import { dogrula } from "@/server/dogrulama/ortak";
import { hesapSilSemasi, sifreDegistirSemasi } from "@/server/dogrulama/auth";
import { sikayetSemasi } from "@/server/dogrulama/pazar";
import { UygulamaHatasi, pgHatasiCevir } from "@/server/hatalar";
import { SINIRLAR, kontrolEt, sayVeKontrolEt } from "@/server/hiz-siniri";
import { sayacArtir } from "@/server/depolar/hiz-siniri";

// Profil, şifre, hesap silme, engelleme ve şikâyet. Google Play'in kullanıcı içerikli uygulamalardan
// istedikleri (uygulama içinden hesap silme, engelleme, şikâyet) bu dosyadadır.

// ---------------------------------------------------------------- Profil

export async function profilGoruntule(aktor: Aktor, id: number) {
  const p = Number.isSafeInteger(id) && id > 0 ? await kullanici.profil(id) : null;
  // Askıdaki hesabın profili yalnızca yöneticiye görünür
  if (!p || (!p.aktif_mi && aktor?.rol !== "admin")) throw new UygulamaHatasi("BULUNAMADI", "Kullanıcı bulunamadı.");
  const kendisi = aktor?.id === id;
  const engel =
    aktor && !kendisi ? await kullanici.engelDurumu(aktor.id, id) : { benEngelledim: false, beniEngelledi: false };
  const gizle = engel.benEngelledim || engel.beniEngelledi;
  const [yorumlar, ilanlar] = await Promise.all([
    hakkindakiYorumlar(id, 10),
    gizle ? [] : ilanDeposu.aktifIlanlari(id),
  ]);
  return { profil: p, yorumlar, ilanlar, kendisi, engel };
}

// ---------------------------------------------------------------- Mevcut şifreyle onay

/** Şifre değiştirme ve hesap silme mevcut şifreyi ister; yanlış denemeler sayılır (kaba kuvvete karşı) */
async function mevcutSifreyiDogrula(kullaniciId: number, sifre: string, alan: string): Promise<void> {
  const anahtar = `sifre:${kullaniciId}`;
  await kontrolEt(anahtar, SINIRLAR.sifre);
  const hash = await kullanici.sifreHashiGetir(kullaniciId);
  if (!(await sifreDogrula(sifre, hash))) {
    await sayacArtir(anahtar, SINIRLAR.sifre.pencereSaniye);
    throw new UygulamaHatasi("DOGRULAMA", "Şifre hatalı.", { [alan]: "Şifre hatalı." });
  }
}

/** Şifre değişince bu cihaz dışındaki tüm oturumlar kapanır: şifresi çalınan kişi saldırganı dışarı atar */
export async function sifreDegistir(aktor: Aktor, girdi: unknown, buToken: string): Promise<{ kapatilan: number }> {
  const a = aktorGerekli(aktor);
  const v = dogrula(sifreDegistirSemasi, girdi);
  await mevcutSifreyiDogrula(a.id, v.mevcutSifre, "mevcutSifre");
  const hash = await sifreHashle(v.yeniSifre);
  return transaction(async (db) => {
    await kullanici.sifreGuncelle(a.id, hash, db);
    return { kapatilan: await digerOturumlariSil(a.id, tokenOzeti(buToken), db) };
  });
}

/**
 * Hesap silme (Google Play şartı). Devam eden buluşma varsa önce sonuçlanmalı.
 * - Bekleyen tekliflerim geri çekilir; ilanlarıma gelen bekleyen teklifler reddedilir ve sahiplerine haber verilir.
 * - Alım-satım geçmişi olmayan ilanlarım ve fotoğrafları silinir; geçmişi olanlar yayından kalkar.
 * - Ad, e-posta, şifre anonimleşir; oturum, favori, bildirim, engel kayıtları silinir.
 * - Tamamlanmış alım-satımlar ve değerlendirmeler "Silinmiş Kullanıcı" adıyla karşı tarafın geçmişinde kalır.
 */
export async function hesabiSil(aktor: Aktor, girdi: unknown): Promise<void> {
  const a = aktorGerekli(aktor);
  const v = dogrula(hesapSilSemasi, girdi);
  await mevcutSifreyiDogrula(a.id, v.sifre, "sifre");
  if (await devamEdenIslemVarMi(a.id)) {
    throw new UygulamaHatasi(
      "CAKISMA",
      "Ayarlanmış bir buluşman var. Hesabını silmeden önce Alım-satımlarım'dan teslim edildi ya da iptal olarak işaretle.",
    );
  }
  const rastgeleHash = await sifreHashle(randomBytes(32).toString("base64url"));
  const silinecekGorseller: string[] = [];

  try {
    await transaction(async (db) => {
      await alicininTeklifleriniGeriCek(a.id, db);
      for (const il of await ilanDeposu.saticininIlanlariniKilitle(a.id, db)) {
        const reddedilenler = await ilanTeklifleriniReddet(il.id, db);
        if (il.gecmis) {
          if (il.durum === "aktif") await ilanDeposu.ilanDurumuYaz(il.id, "kaldirildi", db);
          await bildirimleriEkle(
            reddedilenler.map((t) => ({
              kullaniciId: t.alici_id,
              tur: "teklif_red" as const,
              ilanId: il.id,
              teklifId: t.id,
            })),
            db,
          );
        } else {
          // Geçmişi olmayan ilan tamamen silinir; teklifleri de CASCADE ile gider, bildirim gerekmez
          silinecekGorseller.push(...(await ilanDeposu.gorselleriSil(il.id, db)));
          await ilanDeposu.ilanSil(il.id, a.id, db);
        }
      }
      await kullanici.kisiselKayitlariSil(a.id, db);
      await kullanici.hesabiAnonimlestir(a.id, rastgeleHash, db);
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
  await gorselleriKaldir(silinecekGorseller);
}

// ---------------------------------------------------------------- Engelleme

export async function kullaniciyiEngelle(aktor: Aktor, hedefId: number): Promise<void> {
  const a = aktorGerekli(aktor);
  if (hedefId === a.id) throw new UygulamaHatasi("DOGRULAMA", "Kendini engelleyemezsin.");
  const hedef = await kullanici.profil(hedefId);
  if (!hedef) throw new UygulamaHatasi("BULUNAMADI", "Kullanıcı bulunamadı.");
  await kullanici.engelle(a.id, hedefId);
}

export async function engeliKaldir(aktor: Aktor, hedefId: number): Promise<void> {
  await kullanici.engeliKaldir(aktorGerekli(aktor).id, hedefId);
}

export async function engellediklerim(aktor: Aktor) {
  return kullanici.engellediklerim(aktorGerekli(aktor).id);
}

// ---------------------------------------------------------------- Şikâyet

export async function sikayetEt(
  aktor: Aktor,
  hedef: { ilanId: number } | { kullaniciId: number },
  girdi: unknown,
): Promise<void> {
  const a = aktorGerekli(aktor);
  const v = dogrula(sikayetSemasi, girdi);
  await sayVeKontrolEt(`sikayet:${a.id}`, SINIRLAR.sikayet);
  try {
    await sikayetEkle({
      sikayetEdenId: a.id,
      ilanId: "ilanId" in hedef ? hedef.ilanId : null,
      sikayetEdilenId: "kullaniciId" in hedef ? hedef.kullaniciId : null,
      sebep: v.sebep,
      aciklama: v.aciklama,
    });
  } catch (e) {
    const h = e as { code?: string };
    if (h.code === "23503") throw new UygulamaHatasi("BULUNAMADI", "Şikâyet edilecek kayıt bulunamadı.");
    throw pgHatasiCevir(e);
  }
}
