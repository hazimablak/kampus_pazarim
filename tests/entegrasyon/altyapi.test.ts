import { afterAll, describe, expect, it } from "vitest";
import { havuzuKapat, ilkSatir, satirlar, transaction } from "@/server/db";
import { sql } from "drizzle-orm";
import { genelSayilar, universiteler } from "@/server/depolar/katalog";
import { pgHatasiCevir } from "@/server/hatalar";

// Uygulama → veritabanı zincirinin temel davranışları (gerçek test veritabanı üzerinde)

afterAll(havuzuKapat);

describe("veritabanı altyapısı", () => {
  it("referans verisini okur", async () => {
    const unis = await universiteler();
    expect(unis.length).toBe(6);
    expect(unis.map((u) => u.eposta_alan_adi)).toContain("siirt.edu.tr");
  });

  it("özet sayıları sayı olarak döndürür", async () => {
    const s = await genelSayilar();
    expect(s.universite).toBe(6);
    expect(typeof s.aktif_ilan).toBe("number");
  });

  it("parametreli sorguda saldırı metni sadece metin olarak kalır (SQL Injection)", async () => {
    const sonuc = await satirlar(sql`SELECT id FROM universite WHERE ad = ${"' OR 1=1 --"}`);
    expect(sonuc).toHaveLength(0);
  });

  it("transaction hata olursa her şeyi geri alır", async () => {
    await expect(
      transaction(async (db) => {
        await satirlar(
          sql`INSERT INTO universite (ad, sehir, eposta_alan_adi) VALUES (${"Deneme Üniversitesi"}, ${"Test"}, ${"deneme.edu.tr"})`,
          db,
        );
        throw new Error("bilerek");
      }),
    ).rejects.toThrow("bilerek");
    const kalan = await ilkSatir(sql`SELECT 1 FROM universite WHERE eposta_alan_adi = ${"deneme.edu.tr"}`);
    expect(kalan).toBeNull();
  });

  it("veritabanı kuralı ihlali uygulama hatasına çevrilir (satıcı kendi ilanına teklif veremez)", async () => {
    let yakalanan: unknown;
    try {
      await transaction(async (db) => {
        await satirlar(
          sql`INSERT INTO teklif (ilan_id, alici_id, tutar)
           SELECT id, satici_id, 100 FROM ilan WHERE durum = 'aktif' LIMIT 1`,
          db,
        );
      });
    } catch (e) {
      yakalanan = e;
    }
    const h = pgHatasiCevir(yakalanan);
    expect(h.kod).toBe("CAKISMA");
    expect(h.message).toBe("Satıcı kendi ilanına teklif veremez");
  });
});
