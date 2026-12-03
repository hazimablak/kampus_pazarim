import { afterAll, describe, expect, it } from "vitest";
import { havuzuKapat, ilkSatir, satirlar } from "@/server/db";
import { sql } from "drizzle-orm";
import * as ilan from "@/server/servisler/ilan";
import { teklifVer } from "@/server/servisler/teklif";
import { bildirimlerim } from "@/server/servisler/bildirim";
import { kullaniciyiEngelle } from "@/server/servisler/hesap";
import { BATMAN, demoAktor, hataKodu, ilanGirdisi, testGorseli, yeniKullanici } from "../yardimci";

afterAll(havuzuKapat);

describe("ilan oluşturma", () => {
  it("ilanı görselleriyle birlikte oluşturur; '1.250,50' biçimindeki fiyatı anlar", async () => {
    const { aktor } = await yeniKullanici();
    const g2 = await testGorseli();
    const girdi = await ilanGirdisi({ fiyat: "1.250,50" });
    const { id } = await ilan.ilanOlustur(aktor, { ...girdi, gorseller: [...girdi.gorseller, g2] });
    const { ilan: d } = await ilan.ilanGoruntule(aktor, id);
    expect(d.fiyat).toBe("1250.50");
    expect(d.durum).toBe("aktif");
    expect(d.gorseller).toEqual([...girdi.gorseller, g2]); // sıra korunur
  });

  it("misafir ilan veremez", async () => {
    expect(await hataKodu(ilan.ilanOlustur(null, await ilanGirdisi()))).toMatch(/^OTURUM_YOK:/);
  });

  it("fotoğrafsız, ana kategorili ya da dış siteden görselli ilanı reddeder", async () => {
    const { aktor } = await yeniKullanici();
    expect(await hataKodu(ilan.ilanOlustur(aktor, await ilanGirdisi({ gorseller: [] })))).toBe(
      "DOGRULAMA: En az bir fotoğraf ekle.",
    );
    const ana = await ilkSatir<{ id: number }>(sql`SELECT id FROM kategori WHERE ad = 'Elektronik'`);
    expect(await hataKodu(ilan.ilanOlustur(aktor, await ilanGirdisi({ kategoriId: ana!.id })))).toBe(
      'DOGRULAMA: "Elektronik" altında daha ayrıntılı bir kategori seç.',
    );
    expect(
      await hataKodu(ilan.ilanOlustur(aktor, await ilanGirdisi({ gorseller: ["https://kotu.example.com/x.png"] }))),
    ).toBe("DOGRULAMA: Fotoğraflardan biri geçersiz. Kaldırıp yeniden yükle.");
  });

  it("negatif veya anlamsız fiyatı reddeder", async () => {
    const { aktor } = await yeniKullanici();
    expect(await hataKodu(ilan.ilanOlustur(aktor, await ilanGirdisi({ fiyat: "-5" })))).toMatch(/^DOGRULAMA:/);
    expect(await hataKodu(ilan.ilanOlustur(aktor, await ilanGirdisi({ fiyat: "on beş" })))).toMatch(/^DOGRULAMA:/);
  });

  it("başlıktaki HTML olduğu gibi metin olarak saklanır (XSS arayüzde React kaçışıyla önlenir)", async () => {
    const { aktor } = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(aktor, await ilanGirdisi({ baslik: "<script>alert(1)</script>" }));
    expect((await ilan.ilanGoruntule(aktor, id)).ilan.baslik).toBe("<script>alert(1)</script>");
  });
});

describe("ilan yaşam döngüsü", () => {
  it("bir kullanıcı günde en fazla 20 ilan verebilir", async () => {
    const { aktor } = await yeniKullanici();
    for (let i = 0; i < 20; i++) await ilan.ilanOlustur(aktor, await ilanGirdisi());
    expect(await hataKodu(ilan.ilanOlustur(aktor, await ilanGirdisi()))).toBe(
      "HIZ_SINIRI: Çok fazla deneme. 24 saat sonra tekrar dene.",
    );
  });

  it("başkası düzenleyemez, kaldıramaz, silemez", async () => {
    const sahip = await yeniKullanici();
    const yabanci = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(sahip.aktor, await ilanGirdisi());
    expect(await hataKodu(ilan.ilanDuzenle(yabanci.aktor, id, await ilanGirdisi()))).toBe(
      "YETKI_YOK: Bu ilan senin değil.",
    );
    expect(await hataKodu(ilan.ilanKaldir(yabanci.aktor, id))).toBe("YETKI_YOK: Bu ilan senin değil.");
    expect(await hataKodu(ilan.ilanSil(yabanci.aktor, id))).toBe("YETKI_YOK: Bu ilan senin değil.");
  });

  it("düzenleme görselleri yeniler; kaldırma bekleyen teklifleri reddeder ve haber verir", async () => {
    const sahip = await yeniKullanici();
    const alici = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(sahip.aktor, await ilanGirdisi());
    const yeniGorsel = await testGorseli();
    await ilan.ilanDuzenle(sahip.aktor, id, await ilanGirdisi({ baslik: "Yeni başlık", gorseller: [yeniGorsel] }));
    const d = (await ilan.ilanGoruntule(sahip.aktor, id)).ilan;
    expect(d.baslik).toBe("Yeni başlık");
    expect(d.gorseller).toEqual([yeniGorsel]);

    await teklifVer(alici.aktor, id, { tutar: "200" });
    await ilan.ilanKaldir(sahip.aktor, id);
    const t = await ilkSatir<{ durum: string }>(sql`SELECT durum FROM teklif WHERE ilan_id = ${id}`);
    expect(t?.durum).toBe("reddedildi");
    expect((await bildirimlerim(alici.aktor))[0]).toMatchObject({ tur: "teklif_red", ilan_id: id });

    // kaldırılmış ilan başkasına 404, sahibine görünür; sahibi tekrar yayınlayabilir
    expect(await hataKodu(ilan.ilanGoruntule(alici.aktor, id))).toBe("BULUNAMADI: İlan bulunamadı.");
    expect(await hataKodu(ilan.ilanDuzenle(sahip.aktor, id, await ilanGirdisi()))).toMatch(/^CAKISMA:/);
    await ilan.ilanYayinla(sahip.aktor, id);
    expect((await ilan.ilanGoruntule(alici.aktor, id)).ilan.durum).toBe("aktif");
  });

  it("alım-satım geçmişi olan ilan silinemez; geçmişsiz ilan silinir", async () => {
    const ayse = await demoAktor("ayse.yilmaz@ogr.siirt.edu.tr");
    const laptop = await ilkSatir<{ id: number }>(sql`SELECT id FROM ilan WHERE baslik LIKE 'Lenovo%'`);
    expect(await hataKodu(ilan.ilanSil(ayse, laptop!.id))).toMatch(/^CAKISMA: Bu ilanın alım-satım geçmişi/);

    const sahip = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(sahip.aktor, await ilanGirdisi());
    await ilan.ilanSil(sahip.aktor, id);
    expect(await ilkSatir(sql`SELECT 1 FROM ilan WHERE id = ${id}`)).toBeNull();
    expect(await ilkSatir(sql`SELECT 1 FROM ilan_gorseli WHERE ilan_id = ${id}`)).toBeNull();
  });

  it("yalnızca yönetici engeller; engellenen ilan tekrar yayınlanamaz ve sahibine haber gider", async () => {
    const sahip = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(sahip.aktor, await ilanGirdisi());
    expect(await hataKodu(ilan.ilanEngelle(sahip.aktor, id))).toMatch(/^YETKI_YOK:/);
    const admin = await demoAktor("admin@siirt.edu.tr");
    await ilan.ilanEngelle(admin, id);
    await ilan.ilanEngelle(admin, id); // ikinci kez: hata değil
    expect(await hataKodu(ilan.ilanYayinla(sahip.aktor, id))).toBe(
      "CAKISMA: Bu ilan yönetici tarafından kaldırıldı; tekrar yayınlanamaz.",
    );
    expect((await bildirimlerim(sahip.aktor))[0]?.tur).toBe("ilan_kaldirildi");
  });
});

describe("arama ve sayfalama", () => {
  it("girişli kullanıcıya varsayılan olarak kendi kampüsünü gösterir; 'tum' ile hepsini", async () => {
    const ayse = await demoAktor("ayse.yilmaz@ogr.siirt.edu.tr");
    const kendi = await ilan.ilanAra(ayse, {});
    expect(kendi.filtre.universiteId).toBe(ayse.universiteId);
    expect(kendi.ilanlar.every((i) => i.universite_adi === "Siirt Üniversitesi")).toBe(true);
    expect((await ilan.ilanAra(ayse, { q: "PlayStation" })).toplam).toBe(0); // Batman'daki ilan
    expect((await ilan.ilanAra(ayse, { q: "PlayStation", uni: "tum" })).toplam).toBe(1);
    const tum = await ilan.ilanAra(ayse, { uni: "tum" });
    expect(tum.toplam).toBeGreaterThan(kendi.toplam);
  });

  it("yalnızca satıştaki ilanları listeler", async () => {
    const tum = await ilan.ilanAra(null, { uni: "tum" });
    expect(tum.ilanlar.every((i) => i.durum === "aktif")).toBe(true);
  });

  it("metin araması Türkçe i/ı farkına ve harf büyüklüğüne takılmaz; % joker sayılmaz", async () => {
    const r1 = await ilan.ilanAra(null, { q: "CASİO", uni: "tum" });
    expect(r1.ilanlar.map((i) => i.baslik)).toContain("Casio FX-991EX bilimsel hesap makinesi");
    const r2 = await ilan.ilanAra(null, { q: "%", uni: "tum" });
    expect(r2.toplam).toBe(0);
    const r3 = await ilan.ilanAra(null, { q: "' OR 1=1 --", uni: "tum" });
    expect(r3.toplam).toBe(0);
  });

  it("ana kategori alt kategorileri kapsar; fiyat aralığı ve sıralama çalışır", async () => {
    const elektronik = await ilkSatir<{ id: number }>(sql`SELECT id FROM kategori WHERE ad = 'Elektronik'`);
    const r = await ilan.ilanAra(null, { uni: "tum", kategori: String(elektronik!.id), sirala: "fiyat_artan" });
    expect(r.ilanlar.length).toBeGreaterThan(0);
    const fiyatlar = r.ilanlar.map((i) => Number(i.fiyat));
    expect(fiyatlar).toEqual([...fiyatlar].sort((a, b) => a - b));
    // max < min yazılırsa yer değiştirir
    const aralik = await ilan.ilanAra(null, { uni: "tum", min: "1000", max: "100" });
    expect(aralik.ilanlar.every((i) => Number(i.fiyat) >= 100 && Number(i.fiyat) <= 1000)).toBe(true);
  });

  it("sayfa başına 24 ilan; toplam ve sayfa sayısı doğru; bozuk parametreler yok sayılır", async () => {
    // Günlük ilan sınırı 20: iki satıcıyla 25 ilan
    const saticilar = [await yeniKullanici(BATMAN), await yeniKullanici(BATMAN)];
    for (let i = 0; i < 25; i++) {
      await ilan.ilanOlustur(saticilar[i % 2]!.aktor, await ilanGirdisi({ baslik: `Sayfalama denemesi ${i}` }));
    }
    const s1 = await ilan.ilanAra(null, { q: "Sayfalama denemesi", uni: "tum" });
    expect(s1.ilanlar).toHaveLength(24);
    expect(s1.toplam).toBe(25);
    expect(s1.sayfaSayisi).toBe(2);
    const s2 = await ilan.ilanAra(null, { q: "Sayfalama denemesi", uni: "tum", sayfa: "2" });
    expect(s2.ilanlar).toHaveLength(1);
    const s9 = await ilan.ilanAra(null, { q: "Sayfalama denemesi", uni: "tum", sayfa: "9" });
    expect(s9).toMatchObject({ ilanlar: [], toplam: 25, sayfaSayisi: 2 }); // son sayfadan ileride de toplam doğru
    const bozuk = await ilan.ilanAra(null, { sayfa: "abc", sirala: "DROP TABLE", min: "x" });
    expect(bozuk.sayfa).toBe(1);
    expect(bozuk.filtre.sirala).toBe("yeni");
  });

  it("engellediğim ya da beni engelleyen kullanıcının ilanları listede görünmez", async () => {
    const satici = await yeniKullanici();
    const izleyen = await yeniKullanici();
    await ilan.ilanOlustur(satici.aktor, await ilanGirdisi({ baslik: "Engel testi ilanı" }));
    expect((await ilan.ilanAra(izleyen.aktor, { q: "Engel testi" })).toplam).toBe(1);
    await kullaniciyiEngelle(satici.aktor, izleyen.aktor.id);
    expect((await ilan.ilanAra(izleyen.aktor, { q: "Engel testi" })).toplam).toBe(0);
    expect((await ilan.ilanAra(null, { q: "Engel testi" })).toplam).toBe(1);
  });

  it("askıdaki kullanıcının ilanları listelenmez ve ilan sayfası 404 olur", async () => {
    const satici = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(satici.aktor, await ilanGirdisi({ baslik: "Askı testi ilanı" }));
    await satirlar(sql`UPDATE kullanici SET aktif_mi = false WHERE id = ${satici.aktor.id}`);
    expect((await ilan.ilanAra(null, { q: "Askı testi", uni: "tum" })).toplam).toBe(0);
    expect(await hataKodu(ilan.ilanGoruntule(null, id))).toBe("BULUNAMADI: İlan bulunamadı.");
  });
});

describe("favori ve görüntülenme", () => {
  it("favori ekle/çıkar idempotenttir; kendi ilanı favorilenemez", async () => {
    const sahip = await yeniKullanici();
    const k = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(sahip.aktor, await ilanGirdisi());
    await ilan.favoriAyarla(k.aktor, id, true);
    await ilan.favoriAyarla(k.aktor, id, true);
    expect((await ilan.favorilerim(k.aktor)).map((f) => f.id)).toEqual([id]);
    expect((await ilan.ilanAra(k.aktor, { uni: "tum", q: "lineer cebir" })).favoriler).toContain(id);
    await ilan.favoriAyarla(k.aktor, id, false);
    await ilan.favoriAyarla(k.aktor, id, false);
    expect(await ilan.favorilerim(k.aktor)).toHaveLength(0);
    expect(await hataKodu(ilan.favoriAyarla(sahip.aktor, id, true))).toMatch(/^CAKISMA:/);
  });

  it("aynı ziyaretçi 30 dakikada bir kez sayılır; sahibinin görüntülemesi sayılmaz", async () => {
    const sahip = await yeniKullanici();
    const k = await yeniKullanici();
    const { id } = await ilan.ilanOlustur(sahip.aktor, await ilanGirdisi());
    const ziyaretci = crypto.randomUUID();
    await ilan.goruntulenmeKaydet(null, id, sahip.aktor.id, ziyaretci);
    await ilan.goruntulenmeKaydet(null, id, sahip.aktor.id, ziyaretci);
    await ilan.goruntulenmeKaydet(k.aktor, id, sahip.aktor.id, null);
    await ilan.goruntulenmeKaydet(k.aktor, id, sahip.aktor.id, null);
    await ilan.goruntulenmeKaydet(sahip.aktor, id, sahip.aktor.id, null);
    await ilan.goruntulenmeKaydet(null, id, sahip.aktor.id, "uydurma-kimlik");
    expect((await ilan.ilanGoruntule(null, id)).ilan.goruntulenme_sayisi).toBe(2);
  });

  it("popüler ilanlar ve trend kategoriler son 7 günün görüntülenmesinden hesaplanır", async () => {
    const populer = await ilan.populerIlanlar(null, 10);
    expect(populer.length).toBeGreaterThan(0);
    const sayilar = populer.map((p) => p.goruntulenme);
    expect(sayilar).toEqual([...sayilar].sort((a, b) => b - a));
    const trend = await ilan.trendKategoriler(1);
    expect(trend.every((t) => t.universite_adi === "Siirt Üniversitesi")).toBe(true);
    expect(trend[0]!.goruntulenme).toBeGreaterThan(0);
  });
});
