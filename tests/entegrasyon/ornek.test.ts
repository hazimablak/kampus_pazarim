import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { havuzuKapat, ilkSatir } from "@/server/db";
import { acilisSayilari } from "@/server/depolar/katalog";
import { adminOzeti } from "@/server/depolar/sikayet";
import { ilanAra, ilanGoruntule, ilanOlustur } from "@/server/servisler/ilan";
import { teklifVer } from "@/server/servisler/teklif";
import { ornekIcerigiKaldir } from "@/server/servisler/admin";
import { demoAktor, hataKodu, ilanGirdisi, yeniKullanici } from "../yardimci";

// Etiketli örnek içerik (0005): gösterilir ama gerçek gibi davranmaz ve sayılara karışmaz.

afterAll(havuzuKapat);

async function ornekIlanEkle(baslik: string): Promise<{ kullaniciId: number; ilanId: number }> {
  const k = (await ilkSatir<{ id: number }>(sql`
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, eposta_dogrulama_tarihi)
    VALUES (1, 'Örnek Kişi', ${`ornek-${crypto.randomUUID()}@ornek.invalid`},
            (SELECT sifre_hash FROM kullanici LIMIT 1), true, now())
    RETURNING id`))!;
  const i = (await ilkSatir<{ id: number }>(sql`
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu)
    VALUES (${k.id}, (SELECT id FROM kategori WHERE ad = 'Laptop'), ${baslik}, 'Örnek açıklama metni.', 1, 'iyi')
    RETURNING id`))!;
  return { kullaniciId: k.id, ilanId: i.id };
}

describe("örnek içerik", () => {
  it("örnek ilan etiketli görünür, teklif alamaz, gerçek ilanlardan sonra gelir ve sayılmaz", async () => {
    const once = await acilisSayilari();
    const ozetOnce = await adminOzeti();
    const iz = `iz${Date.now()}`;
    const { ilanId } = await ornekIlanEkle(`Örnek ucuz laptop ${iz}`);

    const sonra = await acilisSayilari();
    expect(sonra).toEqual(once);
    const ozetSonra = await adminOzeti();
    expect(ozetSonra.aktif_kullanici).toBe(ozetOnce.aktif_kullanici);
    expect(ozetSonra.satistaki_ilan).toBe(ozetOnce.satistaki_ilan);
    expect(ozetSonra.ornek_ilan).toBeGreaterThanOrEqual(1);

    const alici = await yeniKullanici();
    expect(await hataKodu(teklifVer(alici.aktor, ilanId, { tutar: "1" }))).toBe(
      "CAKISMA: Bu bir örnek ilan; teklif verilemez.",
    );
    expect((await ilanGoruntule(null, ilanId)).ilan.ornek).toBe(true);

    // Fiyatı en düşük olsa da aynı aramadaki gerçek ilanın arkasında
    const satici = await yeniKullanici();
    await ilanOlustur(satici.aktor, await ilanGirdisi({ baslik: `Gerçek laptop ${iz}`, fiyat: "5000" }));
    const sonuc = await ilanAra(null, { q: iz, uni: "tum", sirala: "fiyat_artan" });
    expect(sonuc.ilanlar.map((i) => i.ornek)).toEqual([false, true]);
  });

  it("öğrenci örnek içeriği kaldıramaz; yönetici hepsini tek seferde kaldırır", async () => {
    const { ilanId } = await ornekIlanEkle("Örnek kitap");
    const ogrenci = await yeniKullanici();
    expect(await hataKodu(ornekIcerigiKaldir(ogrenci.aktor))).toMatch(/^YETKI_YOK/);

    const r = await ornekIcerigiKaldir(await demoAktor("admin@siirt.edu.tr"));
    expect(r.ilan).toBeGreaterThanOrEqual(1);
    expect(r.kullanici).toBeGreaterThanOrEqual(1);
    expect(await ilkSatir(sql`SELECT 1 FROM ilan WHERE id = ${ilanId}`)).toBeNull();
    expect(await ilkSatir(sql`SELECT 1 FROM kullanici WHERE ornek_mi`)).toBeNull();
  });
});
