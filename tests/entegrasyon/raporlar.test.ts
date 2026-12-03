import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { havuzuKapat, ilkSatir } from "@/server/db";
import { acilisSayilari, universiteOzetleri, tumBulusmaNoktalari } from "@/server/depolar/katalog";
import { goruntulenmeYaz } from "@/server/depolar/ilan";
import { adminOzeti, sikayetler, universiteIstatistikleri } from "@/server/depolar/sikayet";
import { hakkindakiYorumlar } from "@/server/depolar/teklif";
import { ilanOlustur } from "@/server/servisler/ilan";
import { degerlendir, islemiTamamla, teklifKabulEt, teklifVer } from "@/server/servisler/teklif";
import { gelecekZaman, ilanGirdisi, yeniKullanici } from "../yardimci";

// Yönetim paneli ve profil raporları: aggregate, alt sorgu ve görünüm kullanan Drizzle sorguları
// beklenen şekilde ve doğru sayılarla dönüyor mu?

afterAll(havuzuKapat);

const goruntulenme = async (ilanId: number) =>
  (await ilkSatir<{ n: number }>(sql`SELECT count(*)::int AS n FROM ilan_goruntulenme WHERE ilan_id = ${ilanId}`))!.n;

describe("raporlar", () => {
  it("yönetim özeti sayıları türleriyle döner; tamamlanan satış hacme eklenir", async () => {
    const once = await adminOzeti();
    expect(typeof once.aktif_kullanici).toBe("number");
    expect(typeof once.toplam_hacim).toBe("string");

    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    const { id: ilanId } = await ilanOlustur(satici.aktor, await ilanGirdisi({ fiyat: "300" }));
    const t = await teklifVer(alici.aktor, ilanId, { tutar: "275.50" });
    const nokta = (await ilkSatir<{ id: number }>(
      sql`SELECT id FROM bulusma_noktasi WHERE universite_id = 1 LIMIT 1`,
    ))!;
    const { islemId } = await teklifKabulEt(satici.aktor, t.id, {
      bulusmaNoktasiId: String(nokta.id),
      bulusmaZamani: gelecekZaman(),
    });
    await islemiTamamla(satici.aktor, islemId);
    await degerlendir(alici.aktor, islemId, { puan: "5", yorum: "Sorunsuz" });

    const sonra = await adminOzeti();
    expect(sonra.tamamlanan_satis).toBe(once.tamamlanan_satis + 1);
    expect(Number(sonra.toplam_hacim)).toBeCloseTo(Number(once.toplam_hacim) + 275.5, 2);

    const yorumlar = await hakkindakiYorumlar(satici.aktor.id);
    expect(yorumlar[0]).toMatchObject({ puan: 5, yorum: "Sorunsuz", rol: "satici", degerlendiren_id: alici.aktor.id });
  });

  it("üniversite istatistikleri ve özetleri her üniversite için bir satır döndürür", async () => {
    const ist = await universiteIstatistikleri();
    const oz = await universiteOzetleri();
    expect(ist.length).toBe(oz.length);
    for (const s of ist) {
      expect(typeof s.kullanici).toBe("number");
      expect(typeof s.tamamlanan_satis).toBe("number");
      expect(Number.isNaN(Number(s.hacim))).toBe(false);
    }
    expect((await tumBulusmaNoktalari()).every((n) => typeof n.islem_sayisi === "number")).toBe(true);
  });

  it("görüntülenme aynı kişi için 30 dakikada bir sayılır; anonim ziyaretçi kimliğiyle ayrılır", async () => {
    const satici = await yeniKullanici();
    const izleyen = await yeniKullanici();
    const { id } = await ilanOlustur(satici.aktor, await ilanGirdisi());
    await goruntulenmeYaz(id, izleyen.aktor.id, null);
    await goruntulenmeYaz(id, izleyen.aktor.id, null);
    expect(await goruntulenme(id)).toBe(1);
    const ziyaretci = crypto.randomUUID();
    await goruntulenmeYaz(id, null, ziyaretci);
    await goruntulenmeYaz(id, null, ziyaretci);
    expect(await goruntulenme(id)).toBe(2);
  });

  it("açılış şeridi: yeni öğrenci ve yeni ilan sayıya hemen yansır", async () => {
    const once = await acilisSayilari();
    const satici = await yeniKullanici();
    await ilanOlustur(satici.aktor, await ilanGirdisi());
    const sonra = await acilisSayilari();
    expect(sonra.ogrenci).toBe(once.ogrenci + 1);
    expect(sonra.ilan).toBe(once.ilan + 1);
  });

  it("kapalı şikâyet listesi de sorgulanabilir", async () => {
    await expect(sikayetler("kapali", 5)).resolves.toBeInstanceOf(Array);
  });
});
