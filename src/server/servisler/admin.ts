import "server-only";
import { transaction } from "@/server/db";
import { adminGerekli, type Aktor } from "@/server/auth/yetki";
import * as katalog from "@/server/depolar/katalog";
import * as kullanici from "@/server/depolar/kullanici";
import * as sikayet from "@/server/depolar/sikayet";
import { kullanicininOturumlariniSil } from "@/server/depolar/oturum";
import { dogrula } from "@/server/dogrulama/ortak";
import { bulusmaNoktasiSemasi, kategoriSemasi, universiteSemasi } from "@/server/dogrulama/pazar";
import { UygulamaHatasi, pgHatasiCevir } from "@/server/hatalar";
import { aramaKalibi, ilanEngelleIslemi } from "@/server/servisler/ilan";

// Yönetim paneli. Her fonksiyonun ilk satırı adminGerekli: sayfa gizlense bile servis yetkisiz çağrıyı reddeder.

async function guvenli<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw pgHatasiCevir(e);
  }
}

function kimlikKontrol(id: number, ad: string): void {
  if (!Number.isSafeInteger(id) || id <= 0) throw new UygulamaHatasi("BULUNAMADI", `${ad} bulunamadı.`);
}

export async function ozet(aktor: Aktor) {
  adminGerekli(aktor);
  const [genel, universiteler] = await Promise.all([sikayet.adminOzeti(), sikayet.universiteIstatistikleri()]);
  return { genel, universiteler };
}

// ---------------------------------------------------------------- Kullanıcılar

export const KULLANICI_SAYFA_BOYUTU = 50;

export async function kullanicilar(aktor: Aktor, q: string | null, sayfa: number) {
  adminGerekli(aktor);
  const s = Math.max(1, Math.min(1000, Math.trunc(sayfa) || 1));
  const satirlar = await kullanici.kullaniciAra(
    aramaKalibi(q?.trim().slice(0, 100) || null),
    KULLANICI_SAYFA_BOYUTU,
    (s - 1) * KULLANICI_SAYFA_BOYUTU,
  );
  const toplam = satirlar[0]?.toplam ?? 0;
  return { satirlar, toplam, sayfa: s, sayfaSayisi: Math.max(1, Math.ceil(toplam / KULLANICI_SAYFA_BOYUTU)) };
}

/** Askıya alınan kullanıcının tüm oturumları aynı transaction'da silinir: bir sonraki isteği misafir olur */
export async function kullaniciAktifligi(aktor: Aktor, id: number, aktif: boolean): Promise<void> {
  const a = adminGerekli(aktor);
  kimlikKontrol(id, "Kullanıcı");
  if (id === a.id) throw new UygulamaHatasi("CAKISMA", "Kendi hesabını askıya alamazsın.");
  await guvenli(() =>
    transaction(async (db) => {
      const k = await kullanici.kullaniciRolu(id, db);
      if (!k || k.silinme_tarihi) throw new UygulamaHatasi("BULUNAMADI", "Kullanıcı bulunamadı.");
      if (k.rol === "admin") throw new UygulamaHatasi("YETKI_YOK", "Yöneticiler askıya alınamaz.");
      await kullanici.aktiflikYaz(id, aktif, db);
      if (!aktif) await kullanicininOturumlariniSil(id, db);
    }),
  );
}

// ---------------------------------------------------------------- Şikâyetler

export async function sikayetler(aktor: Aktor, durum: "acik" | "kapali") {
  adminGerekli(aktor);
  return sikayet.sikayetler(durum);
}

export type SikayetAksiyonu = "ilani_engelle" | "kullaniciyi_askiya_al" | "reddet";

/**
 * Şikâyeti sonuçlandırır. Aynı hedefe ait diğer açık şikâyetler de birlikte kapanır
 * (aynı ilanı 5 kişi şikâyet ettiyse yönetici 5 kez uğraşmasın). Hepsi tek transaction.
 */
export async function sikayetiSonuclandir(aktor: Aktor, sikayetId: number, aksiyon: SikayetAksiyonu): Promise<void> {
  const a = adminGerekli(aktor);
  kimlikKontrol(sikayetId, "Şikâyet");
  if (!["ilani_engelle", "kullaniciyi_askiya_al", "reddet"].includes(aksiyon)) {
    throw new UygulamaHatasi("DOGRULAMA", "Geçersiz işlem.");
  }
  await guvenli(() =>
    transaction(async (db) => {
      const s = await sikayet.sikayetKilitle(sikayetId, db);
      if (!s) throw new UygulamaHatasi("BULUNAMADI", "Şikâyet bulunamadı.");
      if (s.durum !== "acik") throw new UygulamaHatasi("CAKISMA", "Bu şikâyet zaten sonuçlandırılmış.");

      if (aksiyon === "ilani_engelle") {
        if (!s.ilan_id) throw new UygulamaHatasi("DOGRULAMA", "Bu şikâyet bir ilanla ilgili değil.");
        await ilanEngelleIslemi(s.ilan_id, db);
      } else if (aksiyon === "kullaniciyi_askiya_al") {
        const k = await kullanici.kullaniciRolu(s.hedef_kullanici_id, db);
        if (k?.rol === "admin") throw new UygulamaHatasi("YETKI_YOK", "Yöneticiler askıya alınamaz.");
        await kullanici.aktiflikYaz(s.hedef_kullanici_id, false, db);
        await kullanicininOturumlariniSil(s.hedef_kullanici_id, db);
      }

      const sonuc = aksiyon === "reddet" ? "reddedildi" : "islem_yapildi";
      await sikayet.hedefinSikayetleriniKapat(
        {
          // Kullanıcı askıya alındıysa onun hem kendisi hem ilanı hakkındaki şikâyetler kapanır
          ilanId: s.ilan_id,
          kullaniciId:
            aksiyon === "kullaniciyi_askiya_al" ? s.hedef_kullanici_id : s.ilan_id ? null : s.hedef_kullanici_id,
          sonuc,
          inceleyenId: a.id,
        },
        db,
      );
    }),
  );
}

// ---------------------------------------------------------------- Katalog: üniversite

export async function universiteler(aktor: Aktor) {
  adminGerekli(aktor);
  return katalog.universiteOzetleri();
}

export async function universiteKaydet(aktor: Aktor, id: number | null, girdi: unknown): Promise<{ id: number }> {
  adminGerekli(aktor);
  const v = dogrula(universiteSemasi, girdi);
  return guvenli(async () => {
    if (id === null) return { id: await katalog.universiteEkle(v) };
    kimlikKontrol(id, "Üniversite");
    const mevcut = await katalog.universite(id);
    if (!mevcut) throw new UygulamaHatasi("BULUNAMADI", "Üniversite bulunamadı.");
    // Alan adı değişirse kayıtlı kullanıcıların e-postaları kurala uymaz hale gelir
    if (mevcut.eposta_alan_adi !== v.epostaAlanAdi && (await katalog.universiteninKullanicisiVarMi(id))) {
      const mesaj = "Bu üniversitenin kayıtlı kullanıcıları var; e-posta alan adı değiştirilemez.";
      throw new UygulamaHatasi("CAKISMA", mesaj, { epostaAlanAdi: mesaj });
    }
    await katalog.universiteGuncelle(id, v);
    return { id };
  });
}

export async function universiteSil(aktor: Aktor, id: number): Promise<void> {
  adminGerekli(aktor);
  kimlikKontrol(id, "Üniversite");
  await guvenli(async () => {
    if (!(await katalog.universiteSil(id))) throw new UygulamaHatasi("BULUNAMADI", "Üniversite bulunamadı.");
  });
}

// ---------------------------------------------------------------- Örnek içerik (açılış dönemi)

/** Etiketli örnek ilanları ve hesapları kaldırır; gerçek kullanıcı ilan vermeye başlayınca bir kez kullanılır */
export async function ornekIcerigiKaldir(aktor: Aktor): Promise<{ ilan: number; kullanici: number }> {
  adminGerekli(aktor);
  return guvenli(async () => {
    const r = await katalog.ornekIcerigiKaldir();
    return { ilan: r.silinen_ilan, kullanici: r.silinen_kullanici };
  });
}

// ---------------------------------------------------------------- Katalog: kategori

export async function kategoriler(aktor: Aktor) {
  adminGerekli(aktor);
  return katalog.kategoriAgaci();
}

export async function kategoriEkle(aktor: Aktor, girdi: unknown): Promise<{ id: number }> {
  adminGerekli(aktor);
  const v = dogrula(kategoriSemasi, girdi);
  return guvenli(async () => {
    if (v.ustKategoriId !== null) {
      const ust = await katalog.kategori(v.ustKategoriId);
      if (!ust) throw new UygulamaHatasi("DOGRULAMA", "Üst kategori bulunamadı.");
      // Ağaç iki seviye: ana > alt. Alt kategorinin altına kategori açılmaz.
      if (ust.ust_kategori_id !== null)
        throw new UygulamaHatasi("DOGRULAMA", "Alt kategorinin altına kategori eklenemez.");
    }
    return { id: await katalog.kategoriEkle(v.ad, v.ustKategoriId) };
  });
}

export async function kategoriAdiDegistir(aktor: Aktor, id: number, ad: unknown): Promise<void> {
  adminGerekli(aktor);
  kimlikKontrol(id, "Kategori");
  const v = dogrula(kategoriSemasi.pick({ ad: true }), { ad });
  await guvenli(async () => {
    if (!(await katalog.kategoriGuncelle(id, v.ad))) throw new UygulamaHatasi("BULUNAMADI", "Kategori bulunamadı.");
  });
}

export async function kategoriSil(aktor: Aktor, id: number): Promise<void> {
  adminGerekli(aktor);
  kimlikKontrol(id, "Kategori");
  await guvenli(async () => {
    if (!(await katalog.kategoriSil(id))) throw new UygulamaHatasi("BULUNAMADI", "Kategori bulunamadı.");
  });
}

// ---------------------------------------------------------------- Katalog: buluşma noktası

export async function bulusmaNoktalari(aktor: Aktor) {
  adminGerekli(aktor);
  return katalog.tumBulusmaNoktalari();
}

export async function bulusmaNoktasiEkle(aktor: Aktor, girdi: unknown): Promise<{ id: number }> {
  adminGerekli(aktor);
  const v = dogrula(bulusmaNoktasiSemasi, girdi);
  return guvenli(async () => {
    if (!(await katalog.universite(v.universiteId))) throw new UygulamaHatasi("DOGRULAMA", "Üniversite bulunamadı.");
    return { id: await katalog.bulusmaNoktasiEkle(v) };
  });
}

export async function bulusmaNoktasiGuncelle(aktor: Aktor, id: number, girdi: unknown): Promise<void> {
  adminGerekli(aktor);
  kimlikKontrol(id, "Buluşma noktası");
  const v = dogrula(bulusmaNoktasiSemasi.omit({ universiteId: true }), girdi);
  await guvenli(async () => {
    if (!(await katalog.bulusmaNoktasiGuncelle(id, v.ad, v.aciklama))) {
      throw new UygulamaHatasi("BULUNAMADI", "Buluşma noktası bulunamadı.");
    }
  });
}

/** İşlemde kullanılmış nokta silinirse o işlemlerdeki nokta bilgisi boşalır (FK: ON DELETE SET NULL) */
export async function bulusmaNoktasiSil(aktor: Aktor, id: number): Promise<void> {
  adminGerekli(aktor);
  kimlikKontrol(id, "Buluşma noktası");
  await guvenli(async () => {
    if (!(await katalog.bulusmaNoktasiSil(id))) throw new UygulamaHatasi("BULUNAMADI", "Buluşma noktası bulunamadı.");
  });
}
