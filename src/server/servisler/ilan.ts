import "server-only";
import { transaction, type Istemci } from "@/server/db";
import { adminGerekli, aktorGerekli, type Aktor, type GirisliAktor } from "@/server/auth/yetki";
import {
  acilisSayilari,
  kategori,
  kategoriler,
  universiteler,
  type Kategori,
  type Universite,
} from "@/server/depolar/katalog";
import * as depo from "@/server/depolar/ilan";
import { bildirimleriEkle } from "@/server/depolar/bildirim";
import { ilanTeklifleriniReddet } from "@/server/depolar/teklif";
import { engelDurumu } from "@/server/depolar/kullanici";
import { gorselAdresiGecerliMi, gorselleriKaldir } from "@/server/depolama";
import { dogrula } from "@/server/dogrulama/ortak";
import { aramaSemasi, ilanSemasi } from "@/server/dogrulama/pazar";
import { UygulamaHatasi, pgHatasiCevir } from "@/server/hatalar";
import { SINIRLAR, sayVeKontrolEt } from "@/server/hiz-siniri";
import { hesapDogrulanmisGerekli } from "@/server/servisler/dogrulama";

// İlan servisi: arama, ilan yaşam döngüsü (oluştur, düzenle, kaldır, yayınla, sil, engelle), favori, görüntülenme.
// Yetki ve iş kuralı burada; veri erişimi depoda; değişmezler veritabanında (PROJE_PLANI.md §5.1).

export const SAYFA_BOYUTU = 24;

/**
 * Metin aramasını ILIKE kalıbına çevirir.
 * 1) %, _ ve \ kaçışlanır: kullanıcı "%" yazınca her şey eşleşmesin.
 * 2) Türkçe i/ı/İ/I harfleri tek karakter joker (_) olur: "ışık" araması "IŞIK" ve "Işık"ı da bulur.
 *    (Veritabanı yerel ayarı Türkçe büyük/küçük harf dönüşümünü her ortamda aynı yapmıyor.)
 */
export function aramaKalibi(q: string | null): string | null {
  if (!q) return null;
  const kacisli = q.replace(/[\\%_]/g, (k) => `\\${k}`).replace(/[ıiİI]/g, "_");
  return `%${kacisli}%`;
}

export type AramaSonucu = {
  ilanlar: depo.IlanKarti[];
  favoriler: number[];
  toplam: number;
  sayfa: number;
  sayfaSayisi: number;
  filtre: {
    q: string | null;
    universiteId: number | null; // null = tüm kampüsler
    kategoriId: number | null;
    min: number | null;
    max: number | null;
    sirala: depo.Siralama;
  };
};

/** Girişli kullanıcının varsayılan pazarı kendi kampüsüdür; "tum" ile hepsi görülür */
export async function ilanAra(aktor: Aktor, girdi: unknown): Promise<AramaSonucu> {
  const f = aramaSemasi.parse(girdi ?? {});
  const universiteId = f.uni === "tum" ? null : (f.uni ?? aktor?.universiteId ?? null);
  // Kullanıcı min ile max'ı ters yazdıysa düzelt
  const [min, max] = f.min !== null && f.max !== null && f.min > f.max ? [f.max, f.min] : [f.min, f.max];

  const { satirlar, toplam } = await depo.ilanAra({
    aramaKalibi: aramaKalibi(f.q),
    universiteId,
    kategoriId: f.kategori ?? null,
    minFiyat: min,
    maxFiyat: max,
    siralama: f.sirala,
    izleyenId: aktor?.id ?? null,
    limit: SAYFA_BOYUTU,
    offset: (f.sayfa - 1) * SAYFA_BOYUTU,
  });
  const favoriler = aktor
    ? await depo.favoriIlanIdleri(
        aktor.id,
        satirlar.map((i) => i.id),
      )
    : new Set<number>();

  return {
    ilanlar: satirlar,
    favoriler: [...favoriler],
    toplam,
    sayfa: f.sayfa,
    sayfaSayisi: Math.max(1, Math.ceil(toplam / SAYFA_BOYUTU)),
    filtre: { q: f.q, universiteId, kategoriId: f.kategori ?? null, min, max, sirala: f.sirala },
  };
}

/** Ana sayfadaki "yeni açıldı" şeridi için gerçek sayılar (herkese açık, kişisel veri yok) */
export function acilisDurumu() {
  return acilisSayilari();
}

/** Filtre menüleri için katalog */
export async function aramaSecenekleri(): Promise<{ universiteler: Universite[]; kategoriler: Kategori[] }> {
  const [u, k] = await Promise.all([universiteler(), kategoriler()]);
  return { universiteler: u, kategoriler: k };
}

export type IlanSayfasi = {
  ilan: depo.IlanDetayi;
  sahibiMi: boolean;
  adminMi: boolean;
  favorideMi: boolean;
  engel: { benEngelledim: boolean; beniEngelledi: boolean };
};

/**
 * İlan sayfası. Kaldırılmış/engellenmiş ilan veya askıdaki/silinmiş satıcının ilanı sahibi ve admin dışında 404:
 * var olduğunu bile belli etmeyiz.
 */
export async function ilanGoruntule(aktor: Aktor, id: number): Promise<IlanSayfasi> {
  const ilan = Number.isSafeInteger(id) && id > 0 ? await depo.ilanDetayi(id) : null;
  if (!ilan) throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  const sahibiMi = aktor?.id === ilan.satici_id;
  const adminMi = aktor?.rol === "admin";
  const gizli = ilan.durum === "kaldirildi" || ilan.durum === "engellendi" || !ilan.satici_aktif;
  if (gizli && !sahibiMi && !adminMi) throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");

  const [favorideMi, engel] = aktor
    ? await Promise.all([depo.favorideMi(aktor.id, id), sahibiMi ? null : engelDurumu(aktor.id, ilan.satici_id)])
    : [false, null];
  return { ilan, sahibiMi, adminMi, favorideMi, engel: engel ?? { benEngelledim: false, beniEngelledi: false } };
}

/** Sahibinin kendi görüntülemesi sayılmaz; aynı kişi 30 dk içinde bir kez sayılır (depoda) */
export async function goruntulenmeKaydet(aktor: Aktor, ilanId: number, saticiId: number, ziyaretciId: string | null) {
  if (aktor?.id === saticiId) return;
  const uuid = ziyaretciId && /^[0-9a-f-]{36}$/i.test(ziyaretciId) ? ziyaretciId : null;
  if (!aktor && !uuid) return; // kimliği belirsiz ziyaret tekilleştirilemez; saymıyoruz
  await depo.goruntulenmeYaz(ilanId, aktor?.id ?? null, aktor ? null : uuid);
}

/** Doğrulanmış form verisini depoya uygun hale getirir; kategori ve görselleri denetler */
async function ilanGirdisiHazirla(girdi: unknown): Promise<{ veri: depo.IlanGirdisi; gorseller: string[] }> {
  const v = dogrula(ilanSemasi, girdi);
  const k = await kategori(v.kategoriId);
  if (!k) throw new UygulamaHatasi("DOGRULAMA", "Kategori bulunamadı.", { kategoriId: "Kategori seç." });
  if (k.alt_sayisi > 0) {
    const mesaj = `"${k.ad}" altında daha ayrıntılı bir kategori seç.`;
    throw new UygulamaHatasi("DOGRULAMA", mesaj, { kategoriId: mesaj });
  }
  // Görseller yalnızca bizim dosya depomuzdan gelebilir: başka siteden resim (izleme pikseli, uygunsuz içerik) eklenemez
  if (!v.gorseller.every(gorselAdresiGecerliMi)) {
    const mesaj = "Fotoğraflardan biri geçersiz. Kaldırıp yeniden yükle.";
    throw new UygulamaHatasi("DOGRULAMA", mesaj, { gorseller: mesaj });
  }
  return {
    veri: {
      kategoriId: v.kategoriId,
      baslik: v.baslik,
      aciklama: v.aciklama,
      fiyat: v.fiyat,
      urunDurumu: v.urunDurumu,
    },
    gorseller: v.gorseller,
  };
}

export async function ilanOlustur(aktor: Aktor, girdi: unknown): Promise<{ id: number }> {
  const a = aktorGerekli(aktor);
  await hesapDogrulanmisGerekli(a, "İlan vermek");
  await sayVeKontrolEt(`ilan:${a.id}`, SINIRLAR.ilan);
  const { veri, gorseller } = await ilanGirdisiHazirla(girdi);
  try {
    // İlan ve görselleri birlikte: biri yazılamazsa ikisi de yazılmaz
    const id = await transaction(async (db) => {
      const yeniId = await depo.ilanEkle(a.id, veri, db);
      await depo.gorselleriYaz(yeniId, gorseller, db);
      return yeniId;
    });
    return { id };
  } catch (e) {
    throw pgHatasiCevir(e);
  }
}

/** Sahibi, yalnızca satıştaki ilanı düzenler. Görsel listesi tamamen yenilenir. */
export async function ilanDuzenle(aktor: Aktor, id: number, girdi: unknown): Promise<void> {
  const a = aktorGerekli(aktor);
  const { veri, gorseller } = await ilanGirdisiHazirla(girdi);
  let eskiler: string[] = [];
  try {
    await transaction(async (db) => {
      const il = await depo.ilanKilitle(id, db);
      sahiplikKontrol(il, a);
      if (il!.durum !== "aktif") {
        throw new UygulamaHatasi("CAKISMA", "Yalnızca satıştaki ilan düzenlenebilir.");
      }
      await depo.ilanGuncelle(id, a.id, veri, db);
      eskiler = await depo.gorselleriSil(id, db);
      await depo.gorselleriYaz(id, gorseller, db);
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
  // Artık kullanılmayan dosyalar transaction başarılı olduktan sonra silinir
  await gorselleriKaldir(eskiler.filter((u) => !gorseller.includes(u)));
}

function sahiplikKontrol(il: { satici_id: number } | null, a: GirisliAktor): asserts il is { satici_id: number } {
  if (!il) throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  if (il.satici_id !== a.id) throw new UygulamaHatasi("YETKI_YOK", "Bu ilan senin değil.");
}

/** Yayından kaldır: bekleyen teklifler reddedilir ve teklif sahiplerine haber verilir */
export async function ilanKaldir(aktor: Aktor, id: number): Promise<void> {
  const a = aktorGerekli(aktor);
  try {
    await transaction(async (db) => {
      const il = await depo.ilanKilitle(id, db);
      sahiplikKontrol(il, a);
      if (il.durum !== "aktif") throw new UygulamaHatasi("CAKISMA", "Yalnızca satıştaki ilan yayından kaldırılabilir.");
      const reddedilenler = await ilanTeklifleriniReddet(id, db);
      await depo.ilanDurumuYaz(id, "kaldirildi", db);
      await bildirimleriEkle(
        reddedilenler.map((t) => ({ kullaniciId: t.alici_id, tur: "teklif_red", ilanId: id, teklifId: t.id })),
        db,
      );
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
}

export async function ilanYayinla(aktor: Aktor, id: number): Promise<void> {
  const a = aktorGerekli(aktor);
  try {
    await transaction(async (db) => {
      const il = await depo.ilanKilitle(id, db);
      sahiplikKontrol(il, a);
      if (il.durum === "engellendi") {
        throw new UygulamaHatasi("CAKISMA", "Bu ilan yönetici tarafından kaldırıldı; tekrar yayınlanamaz.");
      }
      if (il.durum !== "kaldirildi") throw new UygulamaHatasi("CAKISMA", "Bu ilan zaten yayında ya da satılmış.");
      await depo.ilanDurumuYaz(id, "aktif", db);
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
}

/** Kalıcı silme: alım-satım geçmişi olan ilan silinemez (karşı tarafın geçmişi bozulmasın) */
export async function ilanSil(aktor: Aktor, id: number): Promise<void> {
  const a = aktorGerekli(aktor);
  let gorseller: string[] = [];
  try {
    await transaction(async (db) => {
      const il = await depo.ilanKilitle(id, db);
      sahiplikKontrol(il, a);
      if (await depo.islemGecmisiVarMi(id, db)) {
        throw new UygulamaHatasi(
          "CAKISMA",
          "Bu ilanın alım-satım geçmişi olduğu için silinemez. Bunun yerine yayından kaldırabilirsin.",
        );
      }
      gorseller = await depo.gorselleriSil(id, db);
      await depo.ilanSil(id, a.id, db);
    });
  } catch (e) {
    throw pgHatasiCevir(e);
  }
  await gorselleriKaldir(gorseller);
}

/** Yönetici: kurallara aykırı ilanı engeller. Son durumdur; sahibi tekrar yayınlayamaz. */
export async function ilanEngelle(aktor: Aktor, id: number): Promise<void> {
  adminGerekli(aktor);
  try {
    await transaction(async (db) => ilanEngelleIslemi(id, db));
  } catch (e) {
    throw pgHatasiCevir(e);
  }
}

/** Şikâyet sonuçlandırmada da aynı adımlar aynı transaction içinde kullanılır */
export async function ilanEngelleIslemi(id: number, db: Istemci): Promise<void> {
  const il = await depo.ilanKilitle(id, db);
  if (!il) throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  if (il.durum === "engellendi") return; // zaten engelli: aynı işlemi iki kez yapmak hata değil
  if (il.durum === "rezerve") {
    throw new UygulamaHatasi("CAKISMA", "Bu ilan için buluşma ayarlanmış; önce buluşmanın sonuçlanmasını bekle.");
  }
  if (il.durum === "satildi") throw new UygulamaHatasi("CAKISMA", "Satılmış ilan engellenemez.");
  const reddedilenler = await ilanTeklifleriniReddet(id, db);
  await depo.ilanDurumuYaz(id, "engellendi", db);
  await bildirimleriEkle(
    [
      { kullaniciId: il.satici_id, tur: "ilan_kaldirildi", ilanId: id },
      ...reddedilenler.map((t) => ({
        kullaniciId: t.alici_id,
        tur: "teklif_red" as const,
        ilanId: id,
        teklifId: t.id,
      })),
    ],
    db,
  );
}

export async function ilanlarim(aktor: Aktor): Promise<depo.SaticiIlani[]> {
  return depo.saticininIlanlari(aktorGerekli(aktor).id);
}

/** Düzenleme formu için: yalnızca sahibi ve yalnızca satıştaki ilan */
export async function duzenlenecekIlan(aktor: Aktor, id: number): Promise<depo.IlanDetayi> {
  const a = aktorGerekli(aktor);
  const ilan = Number.isSafeInteger(id) && id > 0 ? await depo.ilanDetayi(id) : null;
  if (!ilan) throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  if (ilan.satici_id !== a.id) throw new UygulamaHatasi("YETKI_YOK", "Bu ilan senin değil.");
  if (ilan.durum !== "aktif") throw new UygulamaHatasi("CAKISMA", "Yalnızca satıştaki ilan düzenlenebilir.");
  return ilan;
}

/**
 * Kısmi düzenleme (REST PATCH): gönderilmeyen alanlar mevcut değerinde kalır, sonra tam düzenleme kuralları işler.
 */
export async function ilanKismenDuzenle(aktor: Aktor, id: number, girdi: unknown): Promise<void> {
  const mevcut = await duzenlenecekIlan(aktor, id);
  const degisen = girdi && typeof girdi === "object" ? (girdi as Record<string, unknown>) : {};
  const izinli = ["baslik", "aciklama", "fiyat", "kategoriId", "urunDurumu", "gorseller"] as const;
  const tam: Record<string, unknown> = {
    baslik: mevcut.baslik,
    aciklama: mevcut.aciklama,
    fiyat: mevcut.fiyat,
    kategoriId: mevcut.kategori_id,
    urunDurumu: mevcut.urun_durumu,
    gorseller: mevcut.gorseller,
  };
  for (const alan of izinli) if (degisen[alan] !== undefined) tam[alan] = degisen[alan];
  await ilanDuzenle(aktor, id, tam);
}

// ---------------------------------------------------------------- Favori

export async function favoriAyarla(aktor: Aktor, ilanId: number, favori: boolean): Promise<void> {
  const a = aktorGerekli(aktor);
  if (!favori) return depo.favoriCikar(a.id, ilanId);
  const il = await depo.ilanDetayi(ilanId);
  if (!il || il.durum === "kaldirildi" || il.durum === "engellendi" || !il.satici_aktif) {
    throw new UygulamaHatasi("BULUNAMADI", "İlan bulunamadı.");
  }
  if (il.satici_id === a.id) throw new UygulamaHatasi("CAKISMA", "Kendi ilanını favorilere ekleyemezsin.");
  await depo.favoriEkle(a.id, ilanId);
}

export async function favorilerim(aktor: Aktor) {
  return depo.favoriler(aktorGerekli(aktor).id);
}

// ---------------------------------------------------------------- İstatistik

export async function populerIlanlar(universiteId: number | null, limit = 10) {
  return depo.populerIlanlar(universiteId, 7, limit);
}

export async function trendKategoriler(universiteId: number | null) {
  return depo.trendKategoriler(universiteId, 7);
}

export async function saticininAktifIlanlari(saticiId: number) {
  return depo.aktifIlanlari(saticiId);
}
