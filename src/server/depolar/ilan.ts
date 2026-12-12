import "server-only";
import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  exists,
  gt,
  gte,
  ilike,
  inArray,
  lte,
  notExists,
  notInArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias, type SelectedFields } from "drizzle-orm/pg-core";
import { satirlar, vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";
import type { IlanDurumu, UrunDurumu } from "@/lib/format";

// İlan deposu (Drizzle). Kullanıcı girdisi hiçbir sorguda SQL metnine eklenmez, bağlı parametre olarak gider.
// Üniversite ilana yazılmaz; satıcının üniversitesinden türetilir (3NF) → kullanici JOIN'i.

const il = t.ilan;
const s = t.kullanici; // satıcı
const u = t.universite;
const kt = t.kategori;
const g = t.ilanGorseli;

export type IlanKarti = {
  id: number;
  baslik: string;
  fiyat: string; // NUMERIC → metin; kayan nokta hatası olmasın
  urun_durumu: UrunDurumu;
  durum: IlanDurumu;
  olusturma_tarihi: Date;
  kapak_url: string | null;
  universite_adi: string;
  kategori_adi: string;
  /** Etiketli örnek ilan (satıcısı örnek hesap): teklif verilemez */
  ornek: boolean;
};

/** Listede gösterilen kart alanları (her listeleme aynı kart bilgisini döndürür) */
const KART_ALANLARI = {
  id: il.id,
  baslik: il.baslik,
  fiyat: il.fiyat,
  urun_durumu: il.urunDurumu,
  durum: il.durum,
  olusturma_tarihi: il.olusturmaTarihi,
  kapak_url: sql<string | null>`(SELECT ${g.url} FROM ${g} WHERE ${g.ilanId} = ${il.id} ORDER BY ${g.sira} LIMIT 1)`,
  universite_adi: u.ad,
  kategori_adi: kt.ad,
  ornek: s.ornekMi,
};

/** Kart sorgusu: ilan + satıcı + üniversite + kategori; ek alanlar ve ek koşullar çağırana kalır */
function kartSorgusu<E extends SelectedFields>(ek: E) {
  return vt()
    .select({ ...KART_ALANLARI, ...ek })
    .from(il)
    .innerJoin(s, eq(s.id, il.saticiId))
    .innerJoin(u, eq(u.id, s.universiteId))
    .innerJoin(kt, eq(kt.id, il.kategoriId))
    .$dynamic();
}

const favoriSayisi = () => vt().$count(t.favori, eq(t.favori.ilanId, il.id));
const goruntulenmeSayisi = () => vt().$count(t.ilanGoruntulenme, eq(t.ilanGoruntulenme.ilanId, il.id));
const gunOnce = (gun: number) => sql`now() - make_interval(days => ${gun})`;

export type Siralama = "yeni" | "fiyat_artan" | "fiyat_azalan";

// Sıralama sabit ifadelerdir; kullanıcı yalnızca anahtarı seçer (beyaz liste)
const SIRALAMA: Record<Siralama, SQL[]> = {
  yeni: [desc(il.olusturmaTarihi), desc(il.id)],
  fiyat_artan: [asc(il.fiyat), desc(il.id)],
  fiyat_azalan: [desc(il.fiyat), desc(il.id)],
};

export type AramaFiltresi = {
  aramaKalibi: string | null; // ILIKE kalıbı, servis hazırlar ("%...%", özel karakterler kaçışlı)
  universiteId: number | null;
  kategoriId: number | null; // ana kategori seçilirse alt kategoriler de dahil
  minFiyat: number | null;
  maxFiyat: number | null;
  siralama: Siralama;
  izleyenId: number | null; // engellediği / onu engelleyen kullanıcıların ilanları gizlenir
  limit: number;
  offset: number;
};

/** Arama koşulu tek yerde: hem sayfa sorgusu hem (gerekirse) sayım sorgusu aynı koşulu kullanır */
function aramaKosulu(f: AramaFiltresi): SQL | undefined {
  const e = t.kullaniciEngel;
  return and(
    eq(il.durum, "aktif"),
    eq(s.aktifMi, true),
    f.aramaKalibi ? or(ilike(il.baslik, f.aramaKalibi), ilike(il.aciklama, f.aramaKalibi)) : undefined,
    f.universiteId !== null ? eq(s.universiteId, f.universiteId) : undefined,
    f.kategoriId !== null ? or(eq(kt.id, f.kategoriId), eq(kt.ustKategoriId, f.kategoriId)) : undefined,
    f.minFiyat !== null ? gte(il.fiyat, String(f.minFiyat)) : undefined,
    f.maxFiyat !== null ? lte(il.fiyat, String(f.maxFiyat)) : undefined,
    f.izleyenId !== null
      ? notExists(
          vt()
            .select({ bir: sql`1` })
            .from(e)
            .where(
              or(
                and(eq(e.engelleyenId, f.izleyenId), eq(e.engellenenId, il.saticiId)),
                and(eq(e.engelleyenId, il.saticiId), eq(e.engellenenId, f.izleyenId)),
              ),
            ),
        )
      : undefined,
  );
}

export async function ilanAra(f: AramaFiltresi): Promise<{ satirlar: IlanKarti[]; toplam: number }> {
  // count(*) OVER (): toplam sonuç sayısı ayrı bir sorgu gerektirmeden aynı sorguda gelir
  const sayfa = await kartSorgusu({ toplam: sql<number>`count(*) OVER ()`.mapWith(Number) })
    .where(aramaKosulu(f))
    // Gerçek ilanlar her sıralamada örnek ilanlardan önce gelir
    .orderBy(asc(s.ornekMi), ...SIRALAMA[f.siralama])
    .limit(f.limit)
    .offset(f.offset);
  if (sayfa.length || f.offset === 0) return { satirlar: sayfa, toplam: sayfa[0]?.toplam ?? 0 };
  // Son sayfadan ileri gidilmiş: sayfa boş ama sonuç olabilir; toplamı ayrıca say
  const [sayim] = await vt()
    .select({ toplam: count() })
    .from(il)
    .innerJoin(s, eq(s.id, il.saticiId))
    .innerJoin(kt, eq(kt.id, il.kategoriId))
    .where(aramaKosulu(f));
  return { satirlar: [], toplam: sayim?.toplam ?? 0 };
}

export type IlanDetayi = {
  id: number;
  satici_id: number;
  kategori_id: number;
  baslik: string;
  aciklama: string;
  fiyat: string;
  urun_durumu: UrunDurumu;
  durum: IlanDurumu;
  olusturma_tarihi: Date;
  guncelleme_tarihi: Date;
  kategori_adi: string;
  ust_kategori_id: number | null;
  ust_kategori_adi: string | null;
  satici_ad: string;
  satici_aktif: boolean;
  satici_uyelik: Date;
  universite_id: number;
  universite_adi: string;
  eposta_alan_adi: string;
  satici_ogrenci_dogrulandi: boolean;
  ornek: boolean;
  ortalama_puan: string | null;
  degerlendirme_sayisi: number;
  tamamlanan_satis: number;
  favori_sayisi: number;
  goruntulenme_sayisi: number;
  gorseller: string[];
};

export async function ilanDetayi(id: number, istemci: Istemci = vt()): Promise<IlanDetayi | null> {
  const ust = alias(t.kategori, "ust");
  const p = t.vKullaniciPuan;
  const [d] = await istemci
    .select({
      id: il.id,
      satici_id: il.saticiId,
      kategori_id: il.kategoriId,
      baslik: il.baslik,
      aciklama: il.aciklama,
      fiyat: il.fiyat,
      urun_durumu: il.urunDurumu,
      durum: il.durum,
      olusturma_tarihi: il.olusturmaTarihi,
      guncelleme_tarihi: il.guncellemeTarihi,
      kategori_adi: kt.ad,
      ust_kategori_id: kt.ustKategoriId,
      ust_kategori_adi: ust.ad,
      satici_ad: s.adSoyad,
      satici_aktif: s.aktifMi,
      satici_uyelik: s.olusturmaTarihi,
      universite_id: u.id,
      universite_adi: u.ad,
      eposta_alan_adi: u.epostaAlanAdi,
      satici_ogrenci_dogrulandi: sql<boolean>`${s.ogrenciDogrulamaTarihi} IS NOT NULL`,
      ornek: s.ornekMi,
      ortalama_puan: p.ortalamaPuan,
      degerlendirme_sayisi: p.degerlendirmeSayisi,
      // Satıcının satılmış ilanları: aynı tablonun alt sorgusu, iç tabloya ayrı ad (x)
      tamamlanan_satis:
        sql<number>`(SELECT count(*) FROM ilan AS x WHERE x.satici_id = ${il.saticiId} AND x.durum = 'satildi')`.mapWith(
          Number,
        ),
      favori_sayisi: favoriSayisi(),
      goruntulenme_sayisi: goruntulenmeSayisi(),
      gorseller: sql<string[]>`COALESCE((SELECT array_agg(${g.url} ORDER BY ${g.sira}) FROM ${g}
                                          WHERE ${g.ilanId} = ${il.id}), '{}')`,
    })
    .from(il)
    .innerJoin(s, eq(s.id, il.saticiId))
    .innerJoin(u, eq(u.id, s.universiteId))
    .innerJoin(kt, eq(kt.id, il.kategoriId))
    .leftJoin(ust, eq(ust.id, kt.ustKategoriId))
    .innerJoin(p, eq(p.kullaniciId, s.id))
    .where(eq(il.id, id));
  return d ?? null;
}

/** Durum ve sahiplik kontrolü için ilan satırını kilitler (aynı ilanda eşzamanlı değişiklik sırayla işlensin) */
export async function ilanKilitle(
  id: number,
  istemci: Istemci,
): Promise<{ id: number; satici_id: number; durum: IlanDurumu } | null> {
  const [k] = await istemci
    .select({ id: il.id, satici_id: il.saticiId, durum: il.durum })
    .from(il)
    .where(eq(il.id, id))
    .for("update");
  return k ?? null;
}

export type IlanGirdisi = {
  kategoriId: number;
  baslik: string;
  aciklama: string;
  fiyat: number;
  urunDurumu: UrunDurumu;
};

const ilanDegerleri = (v: IlanGirdisi) => ({
  kategoriId: v.kategoriId,
  baslik: v.baslik,
  aciklama: v.aciklama,
  fiyat: String(v.fiyat),
  urunDurumu: v.urunDurumu,
});

export async function ilanEkle(saticiId: number, v: IlanGirdisi, istemci: Istemci): Promise<number> {
  const [k] = await istemci
    .insert(il)
    .values({ saticiId, ...ilanDegerleri(v) })
    .returning({ id: il.id });
  return k!.id;
}

/** Sahiplik ve "aktif" koşulu WHERE içinde: servis kontrol etse bile ikinci savunma hattı */
export async function ilanGuncelle(id: number, saticiId: number, v: IlanGirdisi, istemci: Istemci): Promise<boolean> {
  const k = await istemci
    .update(il)
    .set(ilanDegerleri(v))
    .where(and(eq(il.id, id), eq(il.saticiId, saticiId), eq(il.durum, "aktif")))
    .returning({ id: il.id });
  return k.length > 0;
}

export async function gorselleriYaz(ilanId: number, urller: string[], istemci: Istemci): Promise<void> {
  if (!urller.length) return;
  // Tek sorguda tüm görseller; sıra 1'den başlar
  await istemci.insert(g).values(urller.map((url, i) => ({ ilanId, url, sira: i + 1 })));
}

/** İlanın görsellerini siler, silinen adresleri döndürür (dosya deposundan da silinsin diye) */
export async function gorselleriSil(ilanId: number, istemci: Istemci): Promise<string[]> {
  const k = await istemci.delete(g).where(eq(g.ilanId, ilanId)).returning({ url: g.url });
  return k.map((r) => r.url);
}

export async function ilanSil(id: number, saticiId: number, istemci: Istemci): Promise<boolean> {
  const k = await istemci
    .delete(il)
    .where(and(eq(il.id, id), eq(il.saticiId, saticiId)))
    .returning({ id: il.id });
  return k.length > 0;
}

export async function ilanDurumuYaz(id: number, durum: IlanDurumu, istemci: Istemci): Promise<void> {
  await istemci.update(il).set({ durum }).where(eq(il.id, id));
}

/** Bu ilanın teklifinden doğmuş bir alım-satım işlemi var mı */
const islemGecmisi = (ilanId: typeof il.id) =>
  vt()
    .select({ bir: sql`1` })
    .from(t.islem)
    .innerJoin(t.teklif, eq(t.teklif.id, t.islem.teklifId))
    .where(eq(t.teklif.ilanId, ilanId));

export async function islemGecmisiVarMi(ilanId: number, istemci: Istemci = vt()): Promise<boolean> {
  const k = await istemci
    .select({ bir: sql`1` })
    .from(t.islem)
    .innerJoin(t.teklif, eq(t.teklif.id, t.islem.teklifId))
    .where(eq(t.teklif.ilanId, ilanId))
    .limit(1);
  return k.length > 0;
}

export type SaticiIlani = IlanKarti & { bekleyen_teklif: number; favori_sayisi: number; goruntulenme_sayisi: number };

/** Hesabım → İlanlarım: sahibinin tüm ilanları, durum fark etmeksizin */
export function saticininIlanlari(saticiId: number): Promise<SaticiIlani[]> {
  return kartSorgusu({
    bekleyen_teklif: vt().$count(t.teklif, and(eq(t.teklif.ilanId, il.id), eq(t.teklif.durum, "beklemede"))),
    favori_sayisi: favoriSayisi(),
    goruntulenme_sayisi: goruntulenmeSayisi(),
  })
    .where(eq(il.saticiId, saticiId))
    .orderBy(
      sql`CASE ${il.durum} WHEN 'aktif' THEN 0 WHEN 'rezerve' THEN 1 WHEN 'kaldirildi' THEN 2 ELSE 3 END`,
      desc(il.olusturmaTarihi),
    );
}

/** Herkese açık profil: kullanıcının satıştaki ilanları */
export function aktifIlanlari(saticiId: number, limit = 24): Promise<IlanKarti[]> {
  return kartSorgusu({})
    .where(and(eq(il.saticiId, saticiId), eq(il.durum, "aktif")))
    .orderBy(desc(il.olusturmaTarihi))
    .limit(limit);
}

/** Görüntülenme (tekilleştirilmiş): aynı kişi aynı ilana 30 dakika içinde ikinci kez sayılmaz */
export async function goruntulenmeYaz(
  ilanId: number,
  kullaniciId: number | null,
  ziyaretciId: string | null,
): Promise<void> {
  const gr = t.ilanGoruntulenme;
  const ayniKisi = or(
    kullaniciId !== null ? eq(gr.kullaniciId, kullaniciId) : undefined,
    ziyaretciId !== null ? eq(gr.ziyaretciId, ziyaretciId) : undefined,
  );
  if (!ayniKisi) {
    await vt().insert(gr).values({ ilanId });
    return;
  }
  const yakinZamanda = vt()
    .select({ bir: sql`1` })
    .from(gr)
    .where(and(eq(gr.ilanId, ilanId), gt(gr.zaman, sql`now() - interval '30 minutes'`), ayniKisi));
  // Kontrol ve ekleme tek sorguda (INSERT … SELECT … WHERE NOT EXISTS): iki istek arasına başka kayıt giremez
  await satirlar(
    sql`INSERT INTO ${gr} (${sql.identifier(gr.ilanId.name)}, ${sql.identifier(gr.kullaniciId.name)}, ${sql.identifier(gr.ziyaretciId.name)})
        SELECT ${ilanId}::int, ${kullaniciId}::int, ${ziyaretciId}::uuid
         WHERE NOT EXISTS (${yakinZamanda})`,
  );
}

// ---------------------------------------------------------------- Favori

export async function favoriEkle(kullaniciId: number, ilanId: number): Promise<void> {
  // İdempotent: zaten varsa sessizce geç (iki sekmeden aynı anda basılabilir)
  await vt().insert(t.favori).values({ kullaniciId, ilanId }).onConflictDoNothing();
}

export async function favoriCikar(kullaniciId: number, ilanId: number): Promise<void> {
  await vt()
    .delete(t.favori)
    .where(and(eq(t.favori.kullaniciId, kullaniciId), eq(t.favori.ilanId, ilanId)));
}

export async function favorideMi(kullaniciId: number, ilanId: number): Promise<boolean> {
  return (await vt().$count(t.favori, and(eq(t.favori.kullaniciId, kullaniciId), eq(t.favori.ilanId, ilanId)))) > 0;
}

/** Listede kalp işaretlerini tek sorguda doldurmak için */
export async function favoriIlanIdleri(kullaniciId: number, ilanIdleri: number[]): Promise<Set<number>> {
  if (!ilanIdleri.length) return new Set();
  const k = await vt()
    .select({ ilan_id: t.favori.ilanId })
    .from(t.favori)
    .where(and(eq(t.favori.kullaniciId, kullaniciId), inArray(t.favori.ilanId, ilanIdleri)));
  return new Set(k.map((r) => r.ilan_id));
}

export function favoriler(kullaniciId: number): Promise<(IlanKarti & { eklenme_tarihi: Date })[]> {
  return kartSorgusu({ eklenme_tarihi: t.favori.eklenmeTarihi })
    .innerJoin(t.favori, eq(t.favori.ilanId, il.id))
    .where(
      and(
        eq(t.favori.kullaniciId, kullaniciId),
        notInArray(il.durum, ["engellendi", "kaldirildi"]),
        eq(s.aktifMi, true),
      ),
    )
    .orderBy(desc(t.favori.eklenmeTarihi));
}

// ---------------------------------------------------------------- İstatistik (ekstra puan)

export type PopulerIlan = IlanKarti & { goruntulenme: number; favori: number };

/** Son N günde en çok tekil görüntülenen aktif ilanlar; eşitlikte favori sayısı */
export function populerIlanlar(universiteId: number | null, gun: number, limit: number): Promise<PopulerIlan[]> {
  const gr = t.ilanGoruntulenme;
  const son = vt()
    .select({ ilanId: gr.ilanId, sayi: count().as("sayi") })
    .from(gr)
    .where(gt(gr.zaman, gunOnce(gun)))
    .groupBy(gr.ilanId)
    .as("gr");
  const favori = favoriSayisi();
  return kartSorgusu({ goruntulenme: sql<number>`${son.sayi}`.mapWith(Number), favori })
    .innerJoin(son, eq(son.ilanId, il.id))
    .where(
      and(
        eq(il.durum, "aktif"),
        eq(s.aktifMi, true),
        universiteId !== null ? eq(s.universiteId, universiteId) : undefined,
      ),
    )
    .orderBy(desc(son.sayi), desc(favori), desc(il.id))
    .limit(limit);
}

export type TrendKategori = {
  universite_id: number;
  universite_adi: string;
  kategori_id: number;
  kategori_adi: string;
  goruntulenme: number;
  ilan_sayisi: number;
};

/** Üniversite bazında trend ANA kategoriler: son N gün tekil görüntülenme (GROUP BY üniversite + ana kategori) */
export function trendKategoriler(universiteId: number | null, gun: number): Promise<TrendKategori[]> {
  const gr = t.ilanGoruntulenme;
  const ana = alias(t.kategori, "ana");
  const goruntulenme = count(gr.id);
  return vt()
    .select({
      universite_id: u.id,
      universite_adi: u.ad,
      kategori_id: ana.id,
      kategori_adi: ana.ad,
      goruntulenme,
      ilan_sayisi: countDistinct(il.id),
    })
    .from(gr)
    .innerJoin(il, eq(il.id, gr.ilanId))
    .innerJoin(s, eq(s.id, il.saticiId))
    .innerJoin(u, eq(u.id, s.universiteId))
    .innerJoin(kt, eq(kt.id, il.kategoriId))
    .innerJoin(ana, eq(ana.id, sql`COALESCE(${kt.ustKategoriId}, ${kt.id})`))
    .where(and(gt(gr.zaman, gunOnce(gun)), universiteId !== null ? eq(u.id, universiteId) : undefined))
    .groupBy(u.id, u.ad, ana.id, ana.ad)
    .orderBy(asc(u.ad), desc(goruntulenme));
}

/** Hesap silme: kullanıcının tüm ilanlarını kilitler; alım-satım geçmişi olup olmadığıyla birlikte */
export function saticininIlanlariniKilitle(
  saticiId: number,
  istemci: Istemci,
): Promise<{ id: number; durum: IlanDurumu; gecmis: boolean }[]> {
  return istemci
    .select({ id: il.id, durum: il.durum, gecmis: sql<boolean>`${exists(islemGecmisi(il.id))}` })
    .from(il)
    .where(eq(il.saticiId, saticiId))
    .orderBy(asc(il.id))
    .for("update", { of: il });
}
