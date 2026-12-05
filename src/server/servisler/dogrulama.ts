import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { transaction } from "@/server/db";
import { aktorGerekli, type Aktor } from "@/server/auth/yetki";
import { sifreHashle } from "@/server/auth/sifre";
import { OTURUM_SURESI_GUN, tokenOzeti, yeniToken } from "@/server/auth/token";
import * as depo from "@/server/depolar/dogrulama";
import * as kullanici from "@/server/depolar/kullanici";
import { kullanicininOturumlariniSil, oturumEkle } from "@/server/depolar/oturum";
import { dogrula } from "@/server/dogrulama/ortak";
import { sifreKurali } from "@/server/dogrulama/auth";
import { epostaGonder, kodEpostasi } from "@/server/eposta";
import { UygulamaHatasi, pgHatasi, pgHatasiCevir } from "@/server/hatalar";
import { SINIRLAR, sayVeKontrolEt } from "@/server/hiz-siniri";

// E-posta ve öğrenci doğrulaması, şifre sıfırlama.
//  - Giriş adresi (Gmail olabilir) kayıttan hemen sonra kodla doğrulanır.
//  - Okul adresi isteğe bağlı, bir kez kodla doğrulanır → "doğrulanmış öğrenci" rozeti (ilan ve teklif için giriş
//    adresinin doğrulanması yeter; bkz. hesapDogrulanmisGerekli).
//    Kayıtta okul adresi yazıldıysa tek kod ikisini birden doğrular.
//  - Kodlar 6 haneli, 15 dakika geçerli, en fazla 5 deneme; yalnızca en son gönderilen kod çalışır.

const KOD_DAKIKA = 15;
const EN_FAZLA_DENEME = 5;

function yeniKod(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Kod özeti kullanıcıya ve amaca bağlı: aynı kod başka hesapta ya da başka amaçla işe yaramaz */
function kodOzeti(kullaniciId: number, amac: depo.KodAmaci, kod: string): string {
  return createHash("sha256").update(`${kullaniciId}:${amac}:${kod}`).digest("hex");
}

function ayniMi(a: string, b: string): boolean {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

const kodSemasi = z.object({
  kod: z
    .string({ error: "Kodu gir." })
    .transform((s) => s.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Kod 6 haneli bir sayı olmalı.")),
});

const NEDEN: Record<depo.KodAmaci, string> = {
  eposta: "E-posta adresini doğrulamak",
  ogrenci: "Öğrenci olduğunu doğrulamak",
  sifre: "Şifreni sıfırlamak",
};

async function kodUretVeGonder(v: { kullaniciId: number; ad: string; amac: depo.KodAmaci; eposta: string }) {
  // Aynı adrese ve aynı kullanıcıya sınırsız kod gönderilemesin (e-posta bombardımanı ve maliyet)
  await sayVeKontrolEt(`kod-kullanici:${v.kullaniciId}`, SINIRLAR.kodKullanici);
  await sayVeKontrolEt(`kod-eposta:${v.eposta.toLowerCase()}`, SINIRLAR.kodEposta);
  const kod = yeniKod();
  await depo.kodEkle({
    kullaniciId: v.kullaniciId,
    amac: v.amac,
    eposta: v.eposta,
    kodHash: kodOzeti(v.kullaniciId, v.amac, kod),
    dakika: KOD_DAKIKA,
  });
  await epostaGonder(kodEpostasi(v.eposta, v.ad.split(" ")[0] ?? v.ad, kod, NEDEN[v.amac], KOD_DAKIKA));
}

type KontrolSonucu = { tamam: true; eposta: string } | { tamam: false; mesaj: string };

/**
 * Girilen kodu en son kodla karşılaştırır. Yanlış deneme sayacı transaction dışına taşmasın diye sonuç
 * döndürülür; hata transaction bittikten sonra fırlatılır (yoksa ROLLBACK sayacı da geri alır).
 */
async function kodKontrol(
  kullaniciId: number,
  amac: depo.KodAmaci,
  kod: string,
  basarida: (eposta: string, db: Parameters<Parameters<typeof transaction>[0]>[0]) => Promise<void>,
): Promise<string> {
  const sonuc = await transaction(async (db): Promise<KontrolSonucu> => {
    const k = await depo.sonKod(kullaniciId, amac, db);
    if (!k || !k.gecerli || k.deneme >= EN_FAZLA_DENEME) {
      return { tamam: false, mesaj: "Kodun süresi dolmuş ya da kullanılmış. Yeni kod iste." };
    }
    if (!ayniMi(k.kod_hash, kodOzeti(kullaniciId, amac, kod))) {
      const deneme = await depo.denemeArtir(k.id, db);
      const kalan = EN_FAZLA_DENEME - deneme;
      return {
        tamam: false,
        mesaj:
          kalan > 0 ? `Kod hatalı. ${kalan} deneme hakkın kaldı.` : "Kod hatalı. Deneme hakkın bitti; yeni kod iste.",
      };
    }
    await depo.kodKullanildi(k.id, db);
    await basarida(k.eposta, db);
    return { tamam: true, eposta: k.eposta };
  });
  if (!sonuc.tamam) throw new UygulamaHatasi("DOGRULAMA", sonuc.mesaj, { kod: sonuc.mesaj });
  return sonuc.eposta;
}

async function bilgi(id: number) {
  const b = await kullanici.dogrulamaBilgisi(id);
  if (!b) throw new UygulamaHatasi("OTURUM_YOK", "Bu işlem için giriş yapmalısın.");
  return b;
}

/** Kayıt adresi bu üniversitenin okul adresiyse aynı kod öğrenciliği de doğrular */
function kayitAdresiOkulAdresiMi(b: kullanici.DogrulamaBilgisi): boolean {
  const alan = b.eposta.split("@")[1]?.toLowerCase() ?? "";
  return alan === b.eposta_alan_adi || alan.endsWith("." + b.eposta_alan_adi);
}

// ---------------------------------------------------------------- Durum

export async function dogrulamaDurumu(aktor: Aktor) {
  const a = aktorGerekli(aktor);
  const b = await bilgi(a.id);
  const [epostaKoduAdresi, ogrenciKoduAdresi] = await Promise.all([
    depo.bekleyenKodAdresi(a.id, "eposta"),
    depo.bekleyenKodAdresi(a.id, "ogrenci"),
  ]);
  return {
    eposta: b.eposta,
    epostaDogrulandi: !!b.eposta_dogrulama_tarihi,
    ogrenciEposta: b.ogrenci_dogrulama_tarihi ? b.ogrenci_eposta : null,
    ogrenciDogrulandi: !!b.ogrenci_dogrulama_tarihi,
    kayitAdresiOkulAdresi: kayitAdresiOkulAdresiMi(b),
    universiteAdi: b.universite_adi,
    alanAdi: b.eposta_alan_adi,
    epostaKoduBekliyor: !!epostaKoduAdresi,
    ogrenciKoduAdresi,
  };
}

/**
 * İlan ve teklif kapısı: e-postası (giriş adresi ya da okul adresi) kodla doğrulanmış hesap.
 * Açılış döneminde okul e-postası şart değil (çoğu öğrenci kullanmıyor); öğrenci doğrulaması isteğe bağlı ve
 * ilanda "Doğrulanmış öğrenci" rozeti olarak görünür. Karar: PROJE_PLANI "Faz 3c"; kullanıcı çoğalınca yeniden bakılır.
 */
export async function hesapDogrulanmisGerekli(aktor: Aktor, islem: string): Promise<void> {
  const a = aktorGerekli(aktor);
  if (!(await kullanici.hesapDogrulandiMi(a.id))) {
    throw new UygulamaHatasi("YETKI_YOK", `${islem} için önce e-posta adresini doğrulamalısın.`);
  }
}

/** Arayüzde aynı kapı (oturumdaki bayraklardan) */
export const islemYapabilir = (k: { epostaDogrulandi: boolean; ogrenciDogrulandi: boolean }): boolean =>
  k.epostaDogrulandi || k.ogrenciDogrulandi;

// ---------------------------------------------------------------- Giriş adresi

/** Kayıttan hemen sonra çağrılır (aktör henüz çerezde değil) */
export async function kayitKoduGonder(kullaniciId: number): Promise<void> {
  const b = await bilgi(kullaniciId);
  await kodUretVeGonder({ kullaniciId, ad: b.ad_soyad, amac: "eposta", eposta: b.eposta });
}

export async function epostaKoduGonder(aktor: Aktor): Promise<{ eposta: string }> {
  const a = aktorGerekli(aktor);
  const b = await bilgi(a.id);
  if (b.eposta_dogrulama_tarihi) throw new UygulamaHatasi("CAKISMA", "E-posta adresin zaten doğrulanmış.");
  await kodUretVeGonder({ kullaniciId: a.id, ad: b.ad_soyad, amac: "eposta", eposta: b.eposta });
  return { eposta: b.eposta };
}

export async function epostaDogrula(aktor: Aktor, girdi: unknown): Promise<{ ogrenciDeDogrulandi: boolean }> {
  const a = aktorGerekli(aktor);
  const { kod } = dogrula(kodSemasi, girdi);
  const b = await bilgi(a.id);
  let ogrenciDeDogrulandi = false;
  try {
    await kodKontrol(a.id, "eposta", kod, async (eposta, db) => {
      await kullanici.epostaDogrulandiYaz(a.id, db);
      // Okul adresiyle kayıt olduysa ve bu okul adresi başka hesapta yoksa: öğrenci de doğrulandı
      if (
        kayitAdresiOkulAdresiMi(b) &&
        !b.ogrenci_dogrulama_tarihi &&
        !(await kullanici.ogrenciEpostasiBaskasindaMi(a.id, eposta))
      ) {
        await kullanici.ogrenciDogrulandiYaz(a.id, eposta, db);
        ogrenciDeDogrulandi = true;
      }
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
  return { ogrenciDeDogrulandi };
}

// ---------------------------------------------------------------- Okul adresi

const ogrenciEpostaSemasi = z.object({
  ogrenciEposta: z.string().trim().toLowerCase().max(150).pipe(z.email("Geçerli bir okul e-posta adresi gir.")),
});

export async function ogrenciKoduGonder(aktor: Aktor, girdi: unknown): Promise<{ eposta: string }> {
  const a = aktorGerekli(aktor);
  const { ogrenciEposta } = dogrula(ogrenciEpostaSemasi, girdi);
  const b = await bilgi(a.id);
  if (b.ogrenci_dogrulama_tarihi) throw new UygulamaHatasi("CAKISMA", "Öğrenciliğin zaten doğrulanmış.");
  const alan = ogrenciEposta.split("@")[1] ?? "";
  if (!(alan === b.eposta_alan_adi || alan.endsWith("." + b.eposta_alan_adi))) {
    const mesaj = `${b.universite_adi} için okul adresin @${b.eposta_alan_adi} ile bitmeli (ör. ad.soyad@ogr.${b.eposta_alan_adi}).`;
    throw new UygulamaHatasi("DOGRULAMA", mesaj, { ogrenciEposta: mesaj });
  }
  if (await kullanici.ogrenciEpostasiBaskasindaMi(a.id, ogrenciEposta)) {
    const mesaj = "Bu okul adresi başka bir hesapta kullanılıyor. O hesap senin değilse bize şikâyet formundan yaz.";
    throw new UygulamaHatasi("CAKISMA", mesaj, { ogrenciEposta: mesaj });
  }
  await kodUretVeGonder({ kullaniciId: a.id, ad: b.ad_soyad, amac: "ogrenci", eposta: ogrenciEposta });
  return { eposta: ogrenciEposta };
}

export async function ogrenciDogrula(aktor: Aktor, girdi: unknown): Promise<void> {
  const a = aktorGerekli(aktor);
  const { kod } = dogrula(kodSemasi, girdi);
  try {
    await kodKontrol(a.id, "ogrenci", kod, async (eposta, db) => {
      // Kod hangi adrese gittiyse o adres doğrulanır (arada başka adres yazılsa bile)
      await kullanici.ogrenciDogrulandiYaz(a.id, eposta, db);
    });
  } catch (e) {
    if (pgHatasi(e)?.code === "23505")
      throw new UygulamaHatasi("CAKISMA", "Bu okul adresi başka bir hesapta doğrulanmış.");
    throw pgHatasiCevir(e);
  }
}

// ---------------------------------------------------------------- Şifre sıfırlama

const sifirlamaIstegiSemasi = z.object({
  eposta: z.string().trim().toLowerCase().max(150).pipe(z.email("Geçerli bir e-posta adresi gir.")),
});

/**
 * Kod gönderir. Adres kayıtlı olsun olmasın aynı cevap döner: kimin üye olduğu bu formdan öğrenilemesin.
 */
export async function sifreKoduGonder(girdi: unknown, baglam: { ip: string }): Promise<void> {
  await sayVeKontrolEt(`sifre-ip:${baglam.ip}`, SINIRLAR.sifreSifirlamaIp);
  const { eposta } = dogrula(sifirlamaIstegiSemasi, girdi);
  const k = await kullanici.sifirlanacakHesap(eposta);
  if (!k || !k.aktif_mi) return;
  await kodUretVeGonder({ kullaniciId: k.id, ad: k.ad_soyad, amac: "sifre", eposta });
}

const sifreSifirlaSemasi = z
  .object({
    eposta: z.string().trim().toLowerCase().max(150).pipe(z.email("Geçerli bir e-posta adresi gir.")),
    kod: z
      .string({ error: "Kodu gir." })
      .transform((s) => s.replace(/\s/g, ""))
      .pipe(z.string().regex(/^\d{6}$/, "Kod 6 haneli bir sayı olmalı.")),
    yeniSifre: sifreKurali,
    yeniSifreTekrar: z.string(),
  })
  .refine((v) => v.yeniSifre === v.yeniSifreTekrar, {
    message: "Yeni şifreler aynı değil.",
    path: ["yeniSifreTekrar"],
  });

/** Kod doğruysa şifre değişir, tüm eski oturumlar kapanır, bu cihazda yeni oturum açılır */
export async function sifreSifirla(
  girdi: unknown,
  baglam: { ip: string; kullaniciAraci: string | null },
): Promise<{ token: string }> {
  await sayVeKontrolEt(`sifre-ip:${baglam.ip}`, SINIRLAR.sifreSifirlamaIp);
  const v = dogrula(sifreSifirlaSemasi, girdi);
  const k = await kullanici.sifirlanacakHesap(v.eposta);
  const genelHata = "Kod hatalı ya da süresi dolmuş. Yeni kod iste.";
  if (!k || !k.aktif_mi) throw new UygulamaHatasi("DOGRULAMA", genelHata, { kod: genelHata });

  const hash = await sifreHashle(v.yeniSifre);
  const token = yeniToken();
  await kodKontrol(k.id, "sifre", v.kod, async (eposta, db) => {
    // Kod başka adrese gittiyse (ör. önce okul, sonra kişisel adres yazıldı) bu adres için geçerli değil
    if (eposta.toLowerCase() !== v.eposta) throw new UygulamaHatasi("DOGRULAMA", genelHata, { kod: genelHata });
    await kullanici.sifreGuncelle(k.id, hash, db);
    await kullanicininOturumlariniSil(k.id, db);
    await oturumEkle(
      {
        kullaniciId: k.id,
        tokenOzeti: tokenOzeti(token),
        sureGun: OTURUM_SURESI_GUN,
        kullaniciAraci: baglam.kullaniciAraci,
      },
      db,
    );
    // Koda ulaşabildiğine göre bu adres onun: giriş adresiyse doğrulanmış say
    const b = await kullanici.dogrulamaBilgisi(k.id, db);
    if (b && b.eposta.toLowerCase() === eposta.toLowerCase()) await kullanici.epostaDogrulandiYaz(k.id, db);
  });
  return { token };
}
