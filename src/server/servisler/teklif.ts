import "server-only";
import { transaction } from "@/server/db";
import { aktorGerekli, type Aktor } from "@/server/auth/yetki";
import * as depo from "@/server/depolar/teklif";
import { bildirimleriEkle, type YeniBildirim } from "@/server/depolar/bildirim";
import { bulusmaNoktalari } from "@/server/depolar/katalog";
import { ilanDetayi } from "@/server/depolar/ilan";
import { dogrula } from "@/server/dogrulama/ortak";
import { degerlendirmeSemasi, kabulSemasi, teklifSemasi } from "@/server/dogrulama/pazar";
import { UygulamaHatasi, pgHatasiCevir } from "@/server/hatalar";
import { SINIRLAR, sayVeKontrolEt } from "@/server/hiz-siniri";
import { hesapDogrulanmisGerekli } from "@/server/servisler/dogrulama";

// Teklif → işlem → değerlendirme. Durum makinesi veritabanı fonksiyonlarındadır (teklif_kabul_et, islem_tamamla,
// islem_iptal); burada yalnızca çağrılır ve aynı transaction içinde bildirimler üretilir (PROJE_PLANI.md §5.1 kural 5).

/** Her durumda veritabanı hatasını kullanıcı mesajına çevirmek için */
async function islem<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw pgHatasiCevir(e);
  }
}

export async function teklifVer(aktor: Aktor, ilanId: number, girdi: unknown): Promise<{ id: number }> {
  const a = aktorGerekli(aktor);
  await hesapDogrulanmisGerekli(a, "Teklif vermek");
  await sayVeKontrolEt(`teklif:${a.id}`, SINIRLAR.teklif);
  const v = dogrula(teklifSemasi, girdi);
  const ilan = await ilanDetayi(ilanId);
  if (!ilan || ilan.durum === "kaldirildi" || ilan.durum === "engellendi" || !ilan.satici_aktif) {
    throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  }
  if (ilan.satici_id === a.id) throw new UygulamaHatasi("CAKISMA", "Kendi ilanına teklif veremezsin.");
  if (ilan.durum !== "aktif") throw new UygulamaHatasi("CAKISMA", "Bu ilan artık satışta değil.");

  // Kurallar veritabanında da var (aktif ilan, kendi ilanı, engel, tek bekleyen teklif); yarışta son söz onda
  return islem(() =>
    transaction(async (db) => {
      const id = await depo.teklifEkle({ ilanId, aliciId: a.id, tutar: v.tutar, mesaj: v.mesaj }, db);
      await bildirimleriEkle([{ kullaniciId: ilan.satici_id, tur: "yeni_teklif", ilanId, teklifId: id }], db);
      return { id };
    }),
  );
}

async function teklifiBul(id: number) {
  const t = Number.isSafeInteger(id) && id > 0 ? await depo.teklifGetir(id) : null;
  if (!t) throw new UygulamaHatasi("BULUNAMADI", "Teklif bulunamadı.");
  return t;
}

export async function teklifGeriCek(aktor: Aktor, teklifId: number): Promise<void> {
  const a = aktorGerekli(aktor);
  const t = await teklifiBul(teklifId);
  if (t.alici_id !== a.id) throw new UygulamaHatasi("YETKI_YOK", "Bu teklif senin değil.");
  await islem(() =>
    transaction(async (db) => {
      if (!(await depo.bekleyenTeklifiSonuclandir(teklifId, "geri_cekildi", db))) {
        throw new UygulamaHatasi("CAKISMA", "Bu teklif artık yanıt beklemiyor.");
      }
    }),
  );
}

export async function teklifReddet(aktor: Aktor, teklifId: number): Promise<void> {
  const a = aktorGerekli(aktor);
  const t = await teklifiBul(teklifId);
  if (t.satici_id !== a.id) throw new UygulamaHatasi("YETKI_YOK", "Bu teklif senin ilanına verilmemiş.");
  await islem(() =>
    transaction(async (db) => {
      if (!(await depo.bekleyenTeklifiSonuclandir(teklifId, "reddedildi", db))) {
        throw new UygulamaHatasi("CAKISMA", "Bu teklif artık yanıt beklemiyor.");
      }
      await bildirimleriEkle([{ kullaniciId: t.alici_id, tur: "teklif_red", ilanId: t.ilan_id, teklifId }], db);
    }),
  );
}

/**
 * Kabul: satıcı kendi kampüsünden bir buluşma noktası ve gelecekte bir zaman seçer.
 * teklif_kabul_et ilanı FOR UPDATE ile kilitler; aynı ilanda iki kabul aynı anda gelirse ikincisi 409 alır.
 */
export async function teklifKabulEt(aktor: Aktor, teklifId: number, girdi: unknown): Promise<{ islemId: number }> {
  const a = aktorGerekli(aktor);
  const v = dogrula(kabulSemasi, girdi);
  const t = await teklifiBul(teklifId);
  if (t.satici_id !== a.id) throw new UygulamaHatasi("YETKI_YOK", "Bu teklif senin ilanına verilmemiş.");

  return islem(() =>
    transaction(async (db) => {
      const islemId = await depo.teklifKabulEt(
        { teklifId, saticiId: a.id, bulusmaNoktasiId: v.bulusmaNoktasiId, bulusmaZamani: v.bulusmaZamani },
        db,
      );
      const reddedilenler = await depo.buIslemdeReddedilenler(t.ilan_id, db);
      await bildirimleriEkle(
        [
          { kullaniciId: t.alici_id, tur: "teklif_kabul", ilanId: t.ilan_id, teklifId, islemId },
          ...reddedilenler.map((r): YeniBildirim => ({
            kullaniciId: r.alici_id,
            tur: "teklif_red",
            ilanId: t.ilan_id,
            teklifId: r.id,
          })),
        ],
        db,
      );
      return { islemId };
    }),
  );
}

async function islemiBul(id: number, kullaniciId: number) {
  const d = Number.isSafeInteger(id) && id > 0 ? await depo.islemDetayi(id, kullaniciId) : null;
  if (!d) throw new UygulamaHatasi("BULUNAMADI", "Alım-satım kaydı bulunamadı.");
  if (kullaniciId !== d.alici_id && kullaniciId !== d.satici_id) {
    throw new UygulamaHatasi("YETKI_YOK", "Bu alım-satımın tarafı değilsin.");
  }
  return d;
}

/** Teslim edildi: iki taraftan biri işaretler. Karşı tarafa haber + ikisine değerlendirme hatırlatması. */
export async function islemiTamamla(aktor: Aktor, islemId: number): Promise<void> {
  const a = aktorGerekli(aktor);
  const d = await islemiBul(islemId, a.id);
  const karsi = a.id === d.alici_id ? d.satici_id : d.alici_id;
  await islem(() =>
    transaction(async (db) => {
      await depo.islemTamamla(islemId, a.id, db);
      await bildirimleriEkle(
        [
          { kullaniciId: karsi, tur: "islem_tamamlandi", ilanId: d.ilan_id, islemId },
          { kullaniciId: d.alici_id, tur: "degerlendirme_hatirlatma", ilanId: d.ilan_id, islemId },
          { kullaniciId: d.satici_id, tur: "degerlendirme_hatirlatma", ilanId: d.ilan_id, islemId },
        ],
        db,
      );
    }),
  );
}

/** İptal: ilan tekrar satışa çıkar; karşı tarafa ve daha önce teklifi reddedilenlere haber verilir */
export async function islemiIptalEt(aktor: Aktor, islemId: number): Promise<void> {
  const a = aktorGerekli(aktor);
  const d = await islemiBul(islemId, a.id);
  const karsi = a.id === d.alici_id ? d.satici_id : d.alici_id;
  await islem(() =>
    transaction(async (db) => {
      await depo.islemIptal(islemId, a.id, db);
      const tekrarSatista = await depo.reddedilmisTeklifSahipleri(d.ilan_id, d.alici_id, db);
      await bildirimleriEkle(
        [
          { kullaniciId: karsi, tur: "islem_iptal", ilanId: d.ilan_id, islemId },
          ...tekrarSatista.map((r): YeniBildirim => ({
            kullaniciId: r.alici_id,
            tur: "ilan_tekrar_satista",
            ilanId: d.ilan_id,
            teklifId: r.teklif_id,
          })),
        ],
        db,
      );
    }),
  );
}

export async function degerlendir(aktor: Aktor, islemId: number, girdi: unknown): Promise<void> {
  const a = aktorGerekli(aktor);
  const v = dogrula(degerlendirmeSemasi, girdi);
  const d = await islemiBul(islemId, a.id);
  if (d.islem_durum !== "tamamlandi") {
    throw new UygulamaHatasi("CAKISMA", "Yalnızca teslim edilmiş alım-satım değerlendirilebilir.");
  }
  await islem(() => depo.degerlendirmeEkle({ islemId, degerlendirenId: a.id, puan: v.puan, yorum: v.yorum }));
}

// ---------------------------------------------------------------- Okuma

/** İlan sayfasındaki teklif/işlem kutusu için, kullanıcının rolüne göre gereken her şey */
export async function ilanSurecBilgisi(aktor: Aktor, ilan: { id: number; satici_id: number; universite_id: number }) {
  if (!aktor) return { gelenler: [], sonTeklifim: null, islem: null, noktalar: [] };
  const sahibi = aktor.id === ilan.satici_id;
  const [gelenler, sonTeklifim, islem, noktalar] = await Promise.all([
    sahibi ? depo.ilaninTeklifleri(ilan.id) : Promise.resolve([]),
    sahibi ? Promise.resolve(null) : depo.sonTeklifim(ilan.id, aktor.id),
    depo.ilaninSonIslemi(ilan.id, aktor.id),
    sahibi ? bulusmaNoktalari(ilan.universite_id) : Promise.resolve([]),
  ]);
  return { gelenler, sonTeklifim, islem, noktalar };
}

export async function tekliflerim(aktor: Aktor) {
  const a = aktorGerekli(aktor);
  const [verdiklerim, gelenler] = await Promise.all([depo.verdigimTeklifler(a.id), depo.gelenTeklifler(a.id)]);
  return { verdiklerim, gelenler };
}

export async function alimSatimlarim(aktor: Aktor) {
  return depo.kullanicininIslemleri(aktorGerekli(aktor).id);
}

// ---------------------------------------------------------------- REST uçları için okuma

/** İlanın sahibi, ilanına gelen tüm teklifleri görür (bekleyenler üstte) */
export async function ilaninGelenTeklifleri(aktor: Aktor, ilanId: number) {
  const a = aktorGerekli(aktor);
  const il = Number.isSafeInteger(ilanId) && ilanId > 0 ? await ilanDetayi(ilanId) : null;
  if (!il) throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  if (il.satici_id !== a.id) throw new UygulamaHatasi("YETKI_YOK", "Bu ilan senin değil.");
  return depo.ilaninTeklifleri(ilanId);
}

/** Alım-satım kaydı: yalnızca iki taraf görür */
export async function islemGetir(aktor: Aktor, islemId: number): Promise<depo.IslemDetayi> {
  return islemiBul(islemId, aktorGerekli(aktor).id);
}

/** Bir kampüsün güvenli buluşma noktaları (herkese açık referans veri) */
export async function kampusBulusmaNoktalari(universiteId: number) {
  if (!Number.isSafeInteger(universiteId) || universiteId <= 0) {
    throw new UygulamaHatasi("BULUNAMADI", "Üniversite bulunamadı.");
  }
  return bulusmaNoktalari(universiteId);
}
