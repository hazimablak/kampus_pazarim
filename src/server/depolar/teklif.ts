import "server-only";
import { and, asc, desc, eq, exists, ne, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { ilkSatir, satirlar, vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";
import type { IlanDurumu, IslemDurumu, TeklifDurumu } from "@/lib/format";

// Teklif → işlem → değerlendirme deposu (Drizzle). Durum geçişlerinin kuralları veritabanındadır
// (trigger + teklif_kabul_et / islem_tamamla / islem_iptal fonksiyonları); burada yalnızca çağrılır.

const tk = t.teklif;
const il = t.ilan;
const g = t.ilanGorseli;

/** İlanın ilk görseli (kapak) — ilan kimliği veren kolona bağlı alt sorgu */
const kapak = (ilanId: typeof il.id | typeof t.vIslemDetay.ilanId) =>
  sql<string | null>`(SELECT ${g.url} FROM ${g} WHERE ${g.ilanId} = ${ilanId} ORDER BY ${g.sira} LIMIT 1)`;
/** Bekleyen teklifler / işlemler listede üstte */
const onceBekleyen = (kosul: SQL) => sql`(${kosul}) DESC`;

export type TeklifSatiri = {
  id: number;
  ilan_id: number;
  alici_id: number;
  tutar: string;
  mesaj: string | null;
  durum: TeklifDurumu;
  olusturma_tarihi: Date;
  satici_id: number;
  ilan_durum: IlanDurumu;
};

const TEKLIF_ALANLARI = {
  id: tk.id,
  ilan_id: tk.ilanId,
  alici_id: tk.aliciId,
  tutar: tk.tutar,
  mesaj: tk.mesaj,
  durum: tk.durum,
  olusturma_tarihi: tk.olusturmaTarihi,
  satici_id: il.saticiId,
  ilan_durum: il.durum,
};

export async function teklifGetir(id: number, istemci: Istemci = vt()): Promise<TeklifSatiri | null> {
  const [k] = await istemci.select(TEKLIF_ALANLARI).from(tk).innerJoin(il, eq(il.id, tk.ilanId)).where(eq(tk.id, id));
  return k ?? null;
}

export async function teklifEkle(
  v: { ilanId: number; aliciId: number; tutar: number; mesaj: string | null },
  istemci: Istemci,
): Promise<number> {
  const [k] = await istemci
    .insert(tk)
    .values({ ...v, tutar: String(v.tutar) })
    .returning({ id: tk.id });
  return k!.id;
}

/** Yalnızca hâlâ beklemedeyse değiştirir; değiştiyse true (eşzamanlı iki tıklamada ikincisi false alır) */
export async function bekleyenTeklifiSonuclandir(
  id: number,
  yeni: "reddedildi" | "geri_cekildi",
  istemci: Istemci,
): Promise<boolean> {
  const k = await istemci
    .update(tk)
    .set({ durum: yeni })
    .where(and(eq(tk.id, id), eq(tk.durum, "beklemede")))
    .returning({ id: tk.id });
  return k.length > 0;
}

/** İlanın tüm bekleyen tekliflerini reddeder; reddedilenleri döndürür (bildirim için) */
export function ilanTeklifleriniReddet(ilanId: number, istemci: Istemci): Promise<{ id: number; alici_id: number }[]> {
  return istemci
    .update(tk)
    .set({ durum: "reddedildi" })
    .where(and(eq(tk.ilanId, ilanId), eq(tk.durum, "beklemede")))
    .returning({ id: tk.id, alici_id: tk.aliciId });
}

/** Alıcının tüm bekleyen tekliflerini geri çeker (hesap silme) */
export function alicininTeklifleriniGeriCek(aliciId: number, istemci: Istemci): Promise<{ id: number }[]> {
  return istemci
    .update(tk)
    .set({ durum: "geri_cekildi" })
    .where(and(eq(tk.aliciId, aliciId), eq(tk.durum, "beklemede")))
    .returning({ id: tk.id });
}

/** DB fonksiyonu: kilitler, kontrol eder, diğer teklifleri reddeder, ilanı rezerve eder, işlemi açar */
export async function teklifKabulEt(
  v: { teklifId: number; saticiId: number; bulusmaNoktasiId: number; bulusmaZamani: Date },
  istemci: Istemci,
): Promise<number> {
  const k = await ilkSatir<{ islem_id: number }>(
    sql`SELECT teklif_kabul_et(${v.teklifId}, ${v.saticiId}, ${v.bulusmaNoktasiId}, ${v.bulusmaZamani}) AS islem_id`,
    istemci,
  );
  return k!.islem_id;
}

/**
 * Bu transaction'da otomatik reddedilen teklifler. guncelleme_tarihi trigger'la now() olur ve now()
 * transaction boyunca sabittir; böylece yalnızca bu kabul işleminin reddettikleri gelir.
 */
export function buIslemdeReddedilenler(ilanId: number, istemci: Istemci): Promise<{ id: number; alici_id: number }[]> {
  return istemci
    .select({ id: tk.id, alici_id: tk.aliciId })
    .from(tk)
    .where(and(eq(tk.ilanId, ilanId), eq(tk.durum, "reddedildi"), eq(tk.guncellemeTarihi, sql`now()`)));
}

export type GelenTeklif = {
  id: number;
  alici_id: number;
  alici_ad: string;
  alici_puan: string | null;
  alici_degerlendirme: number;
  tutar: string;
  mesaj: string | null;
  durum: TeklifDurumu;
  olusturma_tarihi: Date;
};

/** İlan sahibinin gördüğü teklifler (bekleyenler üstte) */
export function ilaninTeklifleri(ilanId: number): Promise<GelenTeklif[]> {
  const k = t.kullanici;
  const p = t.vKullaniciPuan;
  return vt()
    .select({
      id: tk.id,
      alici_id: tk.aliciId,
      alici_ad: k.adSoyad,
      alici_puan: p.ortalamaPuan,
      alici_degerlendirme: p.degerlendirmeSayisi,
      tutar: tk.tutar,
      mesaj: tk.mesaj,
      durum: tk.durum,
      olusturma_tarihi: tk.olusturmaTarihi,
    })
    .from(tk)
    .innerJoin(k, eq(k.id, tk.aliciId))
    .innerJoin(p, eq(p.kullaniciId, k.id))
    .where(eq(tk.ilanId, ilanId))
    .orderBy(onceBekleyen(eq(tk.durum, "beklemede")), desc(tk.tutar), asc(tk.olusturmaTarihi));
}

/** Kullanıcının bu ilandaki en son teklifi (ilan sayfasında "teklifin" kutusu için) */
export async function sonTeklifim(ilanId: number, aliciId: number): Promise<TeklifSatiri | null> {
  const [k] = await vt()
    .select(TEKLIF_ALANLARI)
    .from(tk)
    .innerJoin(il, eq(il.id, tk.ilanId))
    .where(and(eq(tk.ilanId, ilanId), eq(tk.aliciId, aliciId)))
    .orderBy(desc(tk.olusturmaTarihi), desc(tk.id))
    .limit(1);
  return k ?? null;
}

export type TeklifOzeti = {
  id: number;
  ilan_id: number;
  ilan_baslik: string;
  ilan_fiyat: string;
  ilan_durum: IlanDurumu;
  kapak_url: string | null;
  karsi_taraf_id: number;
  karsi_taraf: string;
  tutar: string;
  mesaj: string | null;
  durum: TeklifDurumu;
  olusturma_tarihi: Date;
};

/** Hesabım → Tekliflerim: karşı taraf verdiklerimde satıcı, gelenlerde alıcıdır */
function teklifOzetleri(yon: "verdigim" | "gelen", kullaniciId: number): Promise<TeklifOzeti[]> {
  const karsi = t.kullanici;
  return vt()
    .select({
      id: tk.id,
      ilan_id: il.id,
      ilan_baslik: il.baslik,
      ilan_fiyat: il.fiyat,
      ilan_durum: il.durum,
      kapak_url: kapak(il.id),
      karsi_taraf_id: karsi.id,
      karsi_taraf: karsi.adSoyad,
      tutar: tk.tutar,
      mesaj: tk.mesaj,
      durum: tk.durum,
      olusturma_tarihi: tk.olusturmaTarihi,
    })
    .from(tk)
    .innerJoin(il, eq(il.id, tk.ilanId))
    .innerJoin(karsi, eq(karsi.id, yon === "verdigim" ? il.saticiId : tk.aliciId))
    .where(yon === "verdigim" ? eq(tk.aliciId, kullaniciId) : eq(il.saticiId, kullaniciId))
    .orderBy(onceBekleyen(eq(tk.durum, "beklemede")), desc(tk.olusturmaTarihi))
    .limit(100);
}

export const verdigimTeklifler = (aliciId: number) => teklifOzetleri("verdigim", aliciId);
export const gelenTeklifler = (saticiId: number) => teklifOzetleri("gelen", saticiId);

// ---------------------------------------------------------------- İşlem

export type IslemDetayi = {
  islem_id: number;
  islem_durum: IslemDurumu;
  teklif_id: number;
  ilan_id: number;
  baslik: string;
  satici_id: number;
  satici_ad: string;
  alici_id: number;
  alici_ad: string;
  satis_fiyati: string;
  bulusma_noktasi_id: number | null;
  bulusma_noktasi: string | null;
  bulusma_aciklama: string | null;
  bulusma_zamani: Date;
  olusturma_tarihi: Date;
  sonuclanma_tarihi: Date | null;
  kapak_url: string | null;
  degerlendirdim: boolean | null; // yalnızca kullanıcıya göre sorgulandığında dolu
};

const v = t.vIslemDetay;
const tarafi = (kullaniciId: number) => or(eq(v.aliciId, kullaniciId), eq(v.saticiId, kullaniciId));

/** İşlem görünümü + iki tarafın adı + buluşma noktası; kullanıcı verilirse değerlendirip değerlendirmediği */
function islemSorgusu(kullaniciId: number | null, istemci: Istemci = vt()) {
  const satici = alias(t.kullanici, "satici");
  const alici = alias(t.kullanici, "alici");
  const bn = t.bulusmaNoktasi;
  const d = t.degerlendirme;
  return istemci
    .select({
      islem_id: v.islemId,
      islem_durum: v.islemDurum,
      teklif_id: v.teklifId,
      ilan_id: v.ilanId,
      baslik: v.baslik,
      satici_id: v.saticiId,
      satici_ad: satici.adSoyad,
      alici_id: v.aliciId,
      alici_ad: alici.adSoyad,
      satis_fiyati: v.satisFiyati,
      bulusma_noktasi_id: v.bulusmaNoktasiId,
      bulusma_noktasi: v.bulusmaNoktasi,
      bulusma_aciklama: bn.aciklama,
      bulusma_zamani: v.bulusmaZamani,
      olusturma_tarihi: v.olusturmaTarihi,
      sonuclanma_tarihi: v.sonuclanmaTarihi,
      kapak_url: kapak(v.ilanId),
      degerlendirdim:
        kullaniciId === null
          ? sql<boolean | null>`false`
          : sql<boolean | null>`${exists(
              vt()
                .select({ bir: sql`1` })
                .from(d)
                .where(and(eq(d.islemId, v.islemId), eq(d.degerlendirenId, kullaniciId))),
            )}`,
    })
    .from(v)
    .innerJoin(satici, eq(satici.id, v.saticiId))
    .innerJoin(alici, eq(alici.id, v.aliciId))
    .leftJoin(bn, eq(bn.id, v.bulusmaNoktasiId))
    .$dynamic();
}

export async function islemDetayi(
  islemId: number,
  kullaniciId: number | null,
  istemci?: Istemci,
): Promise<IslemDetayi | null> {
  const [k] = await islemSorgusu(kullaniciId, istemci).where(eq(v.islemId, islemId));
  return k ?? null;
}

/** İlanın sonuçlanmamış ya da en son işlemi (ilan sayfasında taraflara gösterilir) */
export async function ilaninSonIslemi(ilanId: number, kullaniciId: number): Promise<IslemDetayi | null> {
  const [k] = await islemSorgusu(kullaniciId)
    .where(and(eq(v.ilanId, ilanId), tarafi(kullaniciId)))
    .orderBy(onceBekleyen(eq(v.islemDurum, "bekliyor")), desc(v.olusturmaTarihi))
    .limit(1);
  return k ?? null;
}

export function kullanicininIslemleri(kullaniciId: number): Promise<IslemDetayi[]> {
  return islemSorgusu(kullaniciId)
    .where(tarafi(kullaniciId))
    .orderBy(onceBekleyen(eq(v.islemDurum, "bekliyor")), desc(v.bulusmaZamani))
    .limit(100);
}

export async function devamEdenIslemVarMi(kullaniciId: number, istemci: Istemci = vt()): Promise<boolean> {
  const k = await istemci
    .select({ bir: sql`1` })
    .from(v)
    .where(and(eq(v.islemDurum, "bekliyor"), tarafi(kullaniciId)))
    .limit(1);
  return k.length > 0;
}

export async function islemTamamla(islemId: number, kullaniciId: number, istemci: Istemci): Promise<void> {
  await satirlar(sql`SELECT islem_tamamla(${islemId}, ${kullaniciId})`, istemci);
}

export async function islemIptal(islemId: number, kullaniciId: number, istemci: Istemci): Promise<void> {
  await satirlar(sql`SELECT islem_iptal(${islemId}, ${kullaniciId})`, istemci);
}

/** İptal sonrası "ilan tekrar satışta" bildirimi alacaklar: bu ilanda teklifi reddedilmiş diğer alıcılar */
export function reddedilmisTeklifSahipleri(
  ilanId: number,
  haricAliciId: number,
  istemci: Istemci,
): Promise<{ teklif_id: number; alici_id: number }[]> {
  const k = t.kullanici;
  // Her alıcı için bir satır (en son teklifi): DISTINCT ON
  return istemci
    .selectDistinctOn([tk.aliciId], { teklif_id: tk.id, alici_id: tk.aliciId })
    .from(tk)
    .innerJoin(k, and(eq(k.id, tk.aliciId), eq(k.aktifMi, true)))
    .where(and(eq(tk.ilanId, ilanId), eq(tk.durum, "reddedildi"), ne(tk.aliciId, haricAliciId)))
    .orderBy(tk.aliciId, desc(tk.olusturmaTarihi));
}

// ---------------------------------------------------------------- Değerlendirme

export async function degerlendirmeEkle(
  d: { islemId: number; degerlendirenId: number; puan: number; yorum: string | null },
  istemci: Istemci = vt(),
): Promise<void> {
  await istemci.insert(t.degerlendirme).values(d);
}

export type Yorum = {
  id: number;
  puan: number;
  yorum: string | null;
  olusturma_tarihi: Date;
  degerlendiren_id: number;
  degerlendiren_ad: string;
  rol: "alici" | "satici"; // değerlendirilen kişinin bu işlemdeki rolü
  ilan_baslik: string;
};

/** Kullanıcı hakkında yapılan son değerlendirmeler */
export function hakkindakiYorumlar(kullaniciId: number, limit = 10): Promise<Yorum[]> {
  const dd = t.vDegerlendirmeDetay;
  const k = t.kullanici;
  return vt()
    .select({
      id: dd.id,
      puan: dd.puan,
      yorum: dd.yorum,
      olusturma_tarihi: dd.olusturmaTarihi,
      degerlendiren_id: dd.degerlendirenId,
      degerlendiren_ad: k.adSoyad,
      rol: sql<"alici" | "satici">`CASE WHEN ${v.saticiId} = ${dd.degerlendirilenId} THEN 'satici' ELSE 'alici' END`,
      ilan_baslik: v.baslik,
    })
    .from(dd)
    .innerJoin(v, eq(v.islemId, dd.islemId))
    .innerJoin(k, eq(k.id, dd.degerlendirenId))
    .where(eq(dd.degerlendirilenId, kullaniciId))
    .orderBy(desc(dd.olusturmaTarihi))
    .limit(limit);
}
