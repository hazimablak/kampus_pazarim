import "server-only";
import { transaction } from "@/server/db";
import { sifreDogrula, sifreHashle } from "@/server/auth/sifre";
import { OTURUM_SURESI_GUN, UZATMA_ESIGI_GUN, tokenOzeti, yeniToken } from "@/server/auth/token";
import { aktorGerekli, type Aktor, type GirisliAktor } from "@/server/auth/yetki";
import { universite } from "@/server/depolar/katalog";
import { epostaIleKullanici, kullaniciOlustur } from "@/server/depolar/kullanici";
import {
  gecerliOturum,
  kullanicininOturumlari,
  kullanicininOturumlariniSil,
  oturumEkle,
  oturumSil,
  oturumUzat,
  suresiDolanlariSil,
  type OturumOzeti,
} from "@/server/depolar/oturum";
import { sayacArtir, sayacSifirla } from "@/server/depolar/hiz-siniri";
import { dogrula } from "@/server/dogrulama/ortak";
import { girisSemasi, kayitSemasi } from "@/server/dogrulama/auth";
import { UygulamaHatasi, pgHatasiCevir } from "@/server/hatalar";
import { SINIRLAR, kontrolEt, sayVeKontrolEt } from "@/server/hiz-siniri";

// Kimlik servisi (PROJE_PLANI.md §7.1, §9.2). Çerezle ilgilenmez: token üretir/alır.
// Böylece aynı servis hem server action'lardan hem REST uçlarından hem de testlerden çağrılır.

/** İsteğin geldiği yer: hız sınırı ve "oturumlarım" listesi için */
export type IstekBaglami = { ip: string; kullaniciAraci: string | null };

export type AktifKullanici = {
  id: number;
  rol: "ogrenci" | "admin";
  universiteId: number;
  adSoyad: string;
  eposta: string;
  universiteAdi: string;
};

/** Alan adı kuralı veritabanında da trigger ile korunuyor; burada kullanıcıya daha net mesaj vermek için önce bakıyoruz */
function epostaUniversiteyeAitMi(eposta: string, alanAdi: string): boolean {
  const alan = eposta.split("@")[1] ?? "";
  return alan === alanAdi || alan.endsWith("." + alanAdi);
}

export async function kayitOl(girdi: unknown, baglam: IstekBaglami): Promise<{ token: string }> {
  await sayVeKontrolEt(`kayit-ip:${baglam.ip}`, SINIRLAR.kayitIp);
  const v = dogrula(kayitSemasi, girdi);

  const uni = await universite(v.universiteId);
  if (!uni) throw new UygulamaHatasi("DOGRULAMA", "Üniversite bulunamadı.", { universiteId: "Üniversite seç." });
  if (!epostaUniversiteyeAitMi(v.eposta, uni.eposta_alan_adi)) {
    const mesaj = `${uni.ad} için e-posta adresin @${uni.eposta_alan_adi} ile bitmeli.`;
    throw new UygulamaHatasi("DOGRULAMA", mesaj, { eposta: mesaj });
  }

  const sifreHash = await sifreHashle(v.sifre);
  const token = yeniToken();
  try {
    // Kullanıcı ve ilk oturumu birlikte: biri başarısız olursa ikisi de olmaz
    await transaction(async (db) => {
      const k = await kullaniciOlustur(
        { universiteId: v.universiteId, adSoyad: v.adSoyad, eposta: v.eposta, sifreHash },
        db,
      );
      await oturumEkle(
        {
          kullaniciId: k.id,
          tokenOzeti: tokenOzeti(token),
          sureGun: OTURUM_SURESI_GUN,
          kullaniciAraci: baglam.kullaniciAraci,
        },
        db,
      );
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
  return { token };
}

const GIRIS_HATASI = "E-posta veya şifre hatalı.";

export async function girisYap(girdi: unknown, baglam: IstekBaglami): Promise<{ token: string }> {
  await sayVeKontrolEt(`giris-ip:${baglam.ip}`, SINIRLAR.girisIp);
  const v = dogrula(girisSemasi, girdi);
  const epostaAnahtari = `giris-eposta:${v.eposta}`;
  await kontrolEt(epostaAnahtari, SINIRLAR.girisEposta);

  const k = await epostaIleKullanici(v.eposta);
  const dogru = await sifreDogrula(v.sifre, k?.sifre_hash ?? null);

  // Hangisinin yanlış olduğunu söylemiyoruz: kayıtlı e-postalar tahmin edilemesin
  if (!k || !dogru) {
    await sayacArtir(epostaAnahtari, SINIRLAR.girisEposta.pencereSaniye);
    throw new UygulamaHatasi("DOGRULAMA", GIRIS_HATASI);
  }
  if (!k.aktif_mi) throw new UygulamaHatasi("YETKI_YOK", "Hesabın askıya alınmış. Yöneticiyle iletişime geç.");

  const token = yeniToken();
  await transaction(async (db) => {
    await suresiDolanlariSil(k.id, db);
    await oturumEkle(
      {
        kullaniciId: k.id,
        tokenOzeti: tokenOzeti(token),
        sureGun: OTURUM_SURESI_GUN,
        kullaniciAraci: baglam.kullaniciAraci,
      },
      db,
    );
  });
  await sayacSifirla(epostaAnahtari);
  return { token };
}

/** Çerezdeki token'dan aktif kullanıcıyı bulur; geçersiz/süresi dolmuş/askıdaysa null. Gerekirse süreyi uzatır. */
export async function oturumuCoz(token: string | undefined | null): Promise<AktifKullanici | null> {
  if (!token || token.length > 100) return null;
  const o = await gecerliOturum(tokenOzeti(token), UZATMA_ESIGI_GUN);
  if (!o) return null;
  if (o.uzatilmali) await oturumUzat(o.oturum_id, OTURUM_SURESI_GUN);
  return {
    id: o.kullanici_id,
    rol: o.rol,
    universiteId: o.universite_id,
    adSoyad: o.ad_soyad,
    eposta: o.eposta,
    universiteAdi: o.universite_adi,
  };
}

export function aktoreCevir(k: AktifKullanici | null): Aktor {
  return k ? { id: k.id, rol: k.rol, universiteId: k.universiteId } : null;
}

export async function cikisYap(token: string | undefined | null): Promise<void> {
  if (token) await oturumSil(tokenOzeti(token));
}

export async function tumOturumlariKapat(aktor: Aktor): Promise<{ kapatilan: number }> {
  const a: GirisliAktor = aktorGerekli(aktor);
  return { kapatilan: await kullanicininOturumlariniSil(a.id) };
}

export async function oturumlarim(aktor: Aktor, buToken: string): Promise<OturumOzeti[]> {
  const a = aktorGerekli(aktor);
  return kullanicininOturumlari(a.id, tokenOzeti(buToken));
}
