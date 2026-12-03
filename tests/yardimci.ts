import { randomInt } from "node:crypto";
import { ilkSatir, satirlar } from "@/server/db";
import { sql } from "drizzle-orm";
import { gorselKaydet } from "@/server/depolama";
import { UygulamaHatasi } from "@/server/hatalar";
import { aktoreCevir, kayitOl, oturumuCoz } from "@/server/servisler/auth";
import type { GirisliAktor } from "@/server/auth/yetki";

// Entegrasyon testleri için ortak yardımcılar. Her test kendi kullanıcısını açar: testler birbirini etkilemez.

let sira = 0;
export const baglam = () => ({
  ip: `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}`,
  kullaniciAraci: "vitest",
});

export const SIIRT = 1;
export const BATMAN = 2;
const ALAN: Record<number, string> = { 1: "ogr.siirt.edu.tr", 2: "ogr.batman.edu.tr" };

export type TestKullanicisi = { aktor: GirisliAktor; token: string; eposta: string };

export async function yeniKullanici(universiteId = SIIRT, adSoyad = "Test Öğrenci"): Promise<TestKullanicisi> {
  const eposta = `t${Date.now()}${++sira}@${ALAN[universiteId]}`;
  const { token } = await kayitOl({ adSoyad, eposta, sifre: "guvenli123", universiteId }, baglam());
  // Pazaryeri testleri doğrulanmış öğrenciyle çalışır (doğrulama akışının kendi testleri ayrı)
  await satirlar(sql`UPDATE kullanici SET eposta_dogrulama_tarihi = now(), ogrenci_eposta = eposta, ogrenci_dogrulama_tarihi = now()
      WHERE lower(eposta) = lower(${eposta})`);
  const aktor = aktoreCevir(await oturumuCoz(token));
  if (!aktor) throw new Error("test kullanıcısı oluşturulamadı");
  return { aktor, token, eposta };
}

/** Doğrulanmamış (yeni kayıt olmuş gibi) kullanıcı */
export async function dogrulanmamisKullanici(eposta: string, universiteId = SIIRT): Promise<TestKullanicisi> {
  const { token } = await kayitOl({ adSoyad: "Yeni Kişi", eposta, sifre: "guvenli123", universiteId }, baglam());
  const aktor = aktoreCevir(await oturumuCoz(token));
  if (!aktor) throw new Error("test kullanıcısı oluşturulamadı");
  return { aktor, token, eposta };
}

export async function demoAktor(eposta: string): Promise<GirisliAktor> {
  const k = await ilkSatir<{ id: number; rol: "ogrenci" | "admin"; universite_id: number }>(
    sql`SELECT id, rol, universite_id FROM kullanici WHERE eposta = ${eposta}`,
  );
  if (!k) throw new Error(`demo kullanıcı yok: ${eposta}`);
  return { id: k.id, rol: k.rol, universiteId: k.universite_id };
}

/** 1x1 PNG: depolama sürücüsünün gerçek bir görsel gibi kabul ettiği en küçük dosya */
export const KUCUK_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

export async function testGorseli(): Promise<string> {
  return gorselKaydet(KUCUK_PNG);
}

export async function ilanGirdisi(ek: Record<string, unknown> = {}) {
  const kategori = await ilkSatir<{ id: number }>(sql`SELECT id FROM kategori WHERE ad = 'Ders Kitabı'`);
  return {
    baslik: "Test ilanı — lineer cebir kitabı",
    aciklama: "Temiz, notsuz.",
    fiyat: "250",
    kategoriId: String(kategori!.id),
    urunDurumu: "iyi",
    gorseller: [await testGorseli()],
    ...ek,
  };
}

/** Hata bekleniyorsa "KOD: mesaj" döndürür; başarılı olursa testi düşürür */
export async function hataKodu(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    if (e instanceof UygulamaHatasi) return `${e.kod}: ${e.message}`;
    throw e;
  }
  throw new Error("Hata bekleniyordu ama işlem başarılı oldu");
}

/** Gelecekte, İstanbul saatiyle "YYYY-MM-DDTHH:mm" (datetime-local biçimi) */
export function gelecekZaman(saatSonra = 26): string {
  const d = new Date(Date.now() + saatSonra * 3600 * 1000 + 3 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}
