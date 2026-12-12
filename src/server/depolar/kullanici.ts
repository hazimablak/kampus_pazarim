import "server-only";
import { and, desc, eq, ilike, inArray, isNotNull, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { vt, type Istemci } from "@/server/db";
import * as t from "@/server/db/sema";
import type { Rol } from "@/server/auth/yetki";

// Kullanıcı deposu: kimlik, profil, engelleme, hesap silme, doğrulama, yönetim.

/** E-posta karşılaştırması büyük/küçük harf duyarsız; ux_kullanici_eposta index'i de lower(eposta) üzerinde */
const kucuk = (kolon: SQL.Aliased | typeof t.kullanici.eposta | typeof t.kullanici.ogrenciEposta) =>
  sql`lower(${kolon})`;
const epostaEsit = (eposta: string) => sql`${kucuk(t.kullanici.eposta)} = lower(${eposta})`;
/** Doğrulanmış okul adresi de giriş ve şifre sıfırlamada kullanılabilir */
const dogrulanmisOkulAdresiEsit = (eposta: string) =>
  and(sql`${kucuk(t.kullanici.ogrenciEposta)} = lower(${eposta})`, isNotNull(t.kullanici.ogrenciDogrulamaTarihi));

export type KullaniciKimlik = {
  id: number;
  sifre_hash: string;
  rol: Rol;
  aktif_mi: boolean;
  universite_id: number;
};

/**
 * Giriş için: kayıtlı e-posta ya da DOĞRULANMIŞ okul e-postası (büyük/küçük harf duyarsız).
 * İkisi farklı hesaplarda çakışırsa giriş adresi önceliklidir.
 */
export async function epostaIleKullanici(eposta: string): Promise<KullaniciKimlik | null> {
  const [k] = await vt()
    .select({
      id: t.kullanici.id,
      sifre_hash: t.kullanici.sifreHash,
      rol: t.kullanici.rol,
      aktif_mi: t.kullanici.aktifMi,
      universite_id: t.kullanici.universiteId,
    })
    .from(t.kullanici)
    .where(or(epostaEsit(eposta), dogrulanmisOkulAdresiEsit(eposta)))
    .orderBy(desc(epostaEsit(eposta)))
    .limit(1);
  return k ?? null;
}

export async function kullaniciOlustur(
  girdi: { universiteId: number; adSoyad: string; eposta: string; sifreHash: string },
  istemci: Istemci = vt(),
): Promise<{ id: number; rol: Rol; universite_id: number }> {
  const [k] = await istemci
    .insert(t.kullanici)
    .values(girdi)
    .returning({ id: t.kullanici.id, rol: t.kullanici.rol, universite_id: t.kullanici.universiteId });
  return k!;
}

export async function sifreHashiGetir(id: number): Promise<string | null> {
  const [k] = await vt().select({ h: t.kullanici.sifreHash }).from(t.kullanici).where(eq(t.kullanici.id, id));
  return k?.h ?? null;
}

export async function sifreGuncelle(id: number, sifreHash: string, istemci: Istemci = vt()): Promise<void> {
  await istemci.update(t.kullanici).set({ sifreHash }).where(eq(t.kullanici.id, id));
}

export type Profil = {
  id: number;
  ad_soyad: string;
  rol: Rol;
  aktif_mi: boolean;
  olusturma_tarihi: Date;
  universite_id: number;
  universite_adi: string;
  eposta_alan_adi: string;
  ogrenci_dogrulandi: boolean;
  ornek: boolean;
  ortalama_puan: string | null;
  degerlendirme_sayisi: number;
  tamamlanan_satis: number;
  tamamlanan_alis: number;
};

/** Herkese açık profil bilgisi. E-posta bilerek seçilmez (gizlilik). */
export async function profil(id: number): Promise<Profil | null> {
  const v = t.vIslemDetay;
  const [p] = await vt()
    .select({
      id: t.kullanici.id,
      ad_soyad: t.kullanici.adSoyad,
      rol: t.kullanici.rol,
      aktif_mi: t.kullanici.aktifMi,
      olusturma_tarihi: t.kullanici.olusturmaTarihi,
      universite_id: t.universite.id,
      universite_adi: t.universite.ad,
      eposta_alan_adi: t.universite.epostaAlanAdi,
      ogrenci_dogrulandi: sql<boolean>`${t.kullanici.ogrenciDogrulamaTarihi} IS NOT NULL`,
      ornek: t.kullanici.ornekMi,
      ortalama_puan: t.vKullaniciPuan.ortalamaPuan,
      degerlendirme_sayisi: t.vKullaniciPuan.degerlendirmeSayisi,
      tamamlanan_satis: vt().$count(v, and(eq(v.saticiId, t.kullanici.id), eq(v.islemDurum, "tamamlandi"))),
      tamamlanan_alis: vt().$count(v, and(eq(v.aliciId, t.kullanici.id), eq(v.islemDurum, "tamamlandi"))),
    })
    .from(t.kullanici)
    .innerJoin(t.universite, eq(t.universite.id, t.kullanici.universiteId))
    .innerJoin(t.vKullaniciPuan, eq(t.vKullaniciPuan.kullaniciId, t.kullanici.id))
    .where(and(eq(t.kullanici.id, id), isNull(t.kullanici.silinmeTarihi)));
  return p ?? null;
}

// ---------------------------------------------------------------- Engelleme

export async function engelle(engelleyenId: number, engellenenId: number): Promise<void> {
  // İdempotent: zaten engelliyse sessizce geç
  await vt().insert(t.kullaniciEngel).values({ engelleyenId, engellenenId }).onConflictDoNothing();
}

export async function engeliKaldir(engelleyenId: number, engellenenId: number): Promise<void> {
  await vt()
    .delete(t.kullaniciEngel)
    .where(and(eq(t.kullaniciEngel.engelleyenId, engelleyenId), eq(t.kullaniciEngel.engellenenId, engellenenId)));
}

/** a ile b arasındaki engel durumu (iki yön ayrı) */
export async function engelDurumu(a: number, b: number): Promise<{ benEngelledim: boolean; beniEngelledi: boolean }> {
  const satirlar = await vt()
    .select({ engelleyen: t.kullaniciEngel.engelleyenId })
    .from(t.kullaniciEngel)
    .where(
      or(
        and(eq(t.kullaniciEngel.engelleyenId, a), eq(t.kullaniciEngel.engellenenId, b)),
        and(eq(t.kullaniciEngel.engelleyenId, b), eq(t.kullaniciEngel.engellenenId, a)),
      ),
    );
  return {
    benEngelledim: satirlar.some((s) => s.engelleyen === a),
    beniEngelledi: satirlar.some((s) => s.engelleyen === b),
  };
}

export function engellediklerim(
  kullaniciId: number,
): Promise<{ id: number; ad_soyad: string; olusturma_tarihi: Date }[]> {
  return vt()
    .select({
      id: t.kullanici.id,
      ad_soyad: t.kullanici.adSoyad,
      olusturma_tarihi: t.kullaniciEngel.olusturmaTarihi,
    })
    .from(t.kullaniciEngel)
    .innerJoin(t.kullanici, eq(t.kullanici.id, t.kullaniciEngel.engellenenId))
    .where(eq(t.kullaniciEngel.engelleyenId, kullaniciId))
    .orderBy(desc(t.kullaniciEngel.olusturmaTarihi));
}

// ---------------------------------------------------------------- Hesap silme

/**
 * Kişisel veriyi anonimleştirir: ad, e-posta ve şifre geri döndürülemez biçimde değişir.
 * Satır kalır; çünkü tamamlanmış alım-satımlar ve değerlendirmeler karşı tarafın geçmişidir.
 * Yeni e-posta hiçbir gerçek alan adına ait değildir (.invalid).
 */
export async function hesabiAnonimlestir(id: number, rastgeleHash: string, istemci: Istemci): Promise<void> {
  await istemci
    .update(t.kullanici)
    .set({
      adSoyad: "Silinmiş Kullanıcı",
      eposta: sql`'silinmis-' || ${t.kullanici.id} || '-' || substr(md5(random()::text), 1, 8) || '@silinmis.invalid'`,
      ogrenciEposta: null,
      ogrenciDogrulamaTarihi: null,
      epostaDogrulamaTarihi: null,
      sifreHash: rastgeleHash,
      aktifMi: false,
      silinmeTarihi: sql`now()`,
    })
    .where(eq(t.kullanici.id, id));
}

/** Hesap silinirken: kişiye ait, başkasının geçmişi olmayan kayıtlar silinir */
export async function kisiselKayitlariSil(id: number, istemci: Istemci): Promise<void> {
  await istemci.delete(t.oturum).where(eq(t.oturum.kullaniciId, id));
  await istemci.delete(t.favori).where(eq(t.favori.kullaniciId, id));
  await istemci.delete(t.bildirim).where(eq(t.bildirim.kullaniciId, id));
  await istemci
    .delete(t.kullaniciEngel)
    .where(or(eq(t.kullaniciEngel.engelleyenId, id), eq(t.kullaniciEngel.engellenenId, id)));
  await istemci.delete(t.dogrulamaKodu).where(eq(t.dogrulamaKodu.kullaniciId, id));
  await istemci.update(t.ilanGoruntulenme).set({ kullaniciId: null }).where(eq(t.ilanGoruntulenme.kullaniciId, id));
}

// ---------------------------------------------------------------- Admin

export type KullaniciListeSatiri = {
  id: number;
  ad_soyad: string;
  eposta: string;
  rol: Rol;
  aktif_mi: boolean;
  silinme_tarihi: Date | null;
  olusturma_tarihi: Date;
  universite_adi: string;
  ilan_sayisi: number;
  acik_sikayet: number;
};

/** Yönetim: ad ya da e-postada arama (kalıp servis tarafından kaçışlanmış ILIKE kalıbı), en yeni üstte */
export function kullaniciAra(
  aramaKalibi: string | null,
  limit: number,
  offset: number,
): Promise<(KullaniciListeSatiri & { toplam: number })[]> {
  const k = t.kullanici;
  const kendiIlanlari = vt().select({ id: t.ilan.id }).from(t.ilan).where(eq(t.ilan.saticiId, k.id));
  return vt()
    .select({
      id: k.id,
      ad_soyad: k.adSoyad,
      eposta: k.eposta,
      rol: k.rol,
      aktif_mi: k.aktifMi,
      silinme_tarihi: k.silinmeTarihi,
      olusturma_tarihi: k.olusturmaTarihi,
      universite_adi: t.universite.ad,
      ilan_sayisi: vt().$count(t.ilan, eq(t.ilan.saticiId, k.id)),
      acik_sikayet: vt().$count(
        t.sikayet,
        and(
          eq(t.sikayet.durum, "acik"),
          or(eq(t.sikayet.sikayetEdilenId, k.id), inArray(t.sikayet.ilanId, kendiIlanlari)),
        ),
      ),
      // Sayfalama: toplam sonuç sayısı ayrı sorgu gerektirmeden pencere fonksiyonuyla
      toplam: sql<number>`count(*) OVER ()`.mapWith(Number),
    })
    .from(k)
    .innerJoin(t.universite, eq(t.universite.id, k.universiteId))
    .where(
      and(
        isNull(k.silinmeTarihi),
        aramaKalibi ? or(ilike(k.adSoyad, aramaKalibi), ilike(k.eposta, aramaKalibi)) : undefined,
      ),
    )
    .orderBy(desc(k.olusturmaTarihi))
    .limit(limit)
    .offset(offset);
}

export async function kullaniciRolu(
  id: number,
  istemci: Istemci = vt(),
): Promise<{ rol: Rol; aktif_mi: boolean; silinme_tarihi: Date | null } | null> {
  const [k] = await istemci
    .select({ rol: t.kullanici.rol, aktif_mi: t.kullanici.aktifMi, silinme_tarihi: t.kullanici.silinmeTarihi })
    .from(t.kullanici)
    .where(eq(t.kullanici.id, id));
  return k ?? null;
}

export async function aktiflikYaz(id: number, aktif: boolean, istemci: Istemci): Promise<void> {
  await istemci.update(t.kullanici).set({ aktifMi: aktif }).where(eq(t.kullanici.id, id));
}

// ---------------------------------------------------------------- Doğrulama

export type DogrulamaBilgisi = {
  id: number;
  ad_soyad: string;
  eposta: string;
  eposta_dogrulama_tarihi: Date | null;
  ogrenci_eposta: string | null;
  ogrenci_dogrulama_tarihi: Date | null;
  universite_id: number;
  universite_adi: string;
  eposta_alan_adi: string;
  aktif_mi: boolean;
};

export async function dogrulamaBilgisi(id: number, istemci: Istemci = vt()): Promise<DogrulamaBilgisi | null> {
  const [b] = await istemci
    .select({
      id: t.kullanici.id,
      ad_soyad: t.kullanici.adSoyad,
      eposta: t.kullanici.eposta,
      eposta_dogrulama_tarihi: t.kullanici.epostaDogrulamaTarihi,
      ogrenci_eposta: t.kullanici.ogrenciEposta,
      ogrenci_dogrulama_tarihi: t.kullanici.ogrenciDogrulamaTarihi,
      universite_id: t.kullanici.universiteId,
      universite_adi: t.universite.ad,
      eposta_alan_adi: t.universite.epostaAlanAdi,
      aktif_mi: t.kullanici.aktifMi,
    })
    .from(t.kullanici)
    .innerJoin(t.universite, eq(t.universite.id, t.kullanici.universiteId))
    .where(and(eq(t.kullanici.id, id), isNull(t.kullanici.silinmeTarihi)));
  return b ?? null;
}

export async function epostaDogrulandiYaz(id: number, istemci: Istemci = vt()): Promise<void> {
  await istemci
    .update(t.kullanici)
    .set({ epostaDogrulamaTarihi: sql`COALESCE(${t.kullanici.epostaDogrulamaTarihi}, now())` })
    .where(eq(t.kullanici.id, id));
}

/** Okul adresini doğrulanmış olarak yazar. Başka hesapta varsa unique index 23505 fırlatır. */
export async function ogrenciDogrulandiYaz(id: number, ogrenciEposta: string, istemci: Istemci = vt()): Promise<void> {
  await istemci
    .update(t.kullanici)
    .set({ ogrenciEposta, ogrenciDogrulamaTarihi: sql`now()` })
    .where(eq(t.kullanici.id, id));
}

/** Bu okul adresi başka bir hesapta kayıtlı mı (doğrulanmış ya da eski kayıttan kalma) */
export async function ogrenciEpostasiBaskasindaMi(id: number, ogrenciEposta: string): Promise<boolean> {
  const s = await vt()
    .select({ id: t.kullanici.id })
    .from(t.kullanici)
    .where(
      and(
        sql`${kucuk(t.kullanici.ogrenciEposta)} = lower(${ogrenciEposta})`,
        ne(t.kullanici.id, id),
        isNull(t.kullanici.silinmeTarihi),
      ),
    )
    .limit(1);
  return s.length > 0;
}

/** Giriş e-postası ya da okul adresi kodla doğrulanmış mı (ilan ve teklif kapısı) */
export async function hesapDogrulandiMi(id: number): Promise<boolean> {
  const s = await vt()
    .select({ id: t.kullanici.id })
    .from(t.kullanici)
    .where(
      and(
        eq(t.kullanici.id, id),
        or(isNotNull(t.kullanici.epostaDogrulamaTarihi), isNotNull(t.kullanici.ogrenciDogrulamaTarihi)),
      ),
    );
  return s.length > 0;
}

/** Şifre sıfırlama: giriş adresi ya da doğrulanmış okul adresiyle hesabı bul */
export async function sifirlanacakHesap(
  eposta: string,
): Promise<{ id: number; ad_soyad: string; aktif_mi: boolean } | null> {
  const [k] = await vt()
    .select({ id: t.kullanici.id, ad_soyad: t.kullanici.adSoyad, aktif_mi: t.kullanici.aktifMi })
    .from(t.kullanici)
    .where(and(isNull(t.kullanici.silinmeTarihi), or(epostaEsit(eposta), dogrulanmisOkulAdresiEsit(eposta))))
    .orderBy(desc(epostaEsit(eposta)))
    .limit(1);
  return k ?? null;
}
