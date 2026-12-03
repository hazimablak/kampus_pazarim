import { afterAll, describe, expect, it } from "vitest";
import { havuzuKapat, ilkSatir } from "@/server/db";
import { sql } from "drizzle-orm";
import { ilanOlustur, ilanGoruntule } from "@/server/servisler/ilan";
import * as teklif from "@/server/servisler/teklif";
import { bildirimlerim, okunduSay, okunmamisSayisi } from "@/server/servisler/bildirim";
import { kullaniciyiEngelle, profilGoruntule } from "@/server/servisler/hesap";
import { BATMAN, gelecekZaman, hataKodu, ilanGirdisi, yeniKullanici, type TestKullanicisi } from "../yardimci";

afterAll(havuzuKapat);

async function siirtNoktasi(): Promise<number> {
  return (await ilkSatir<{ id: number }>(
    sql`SELECT id FROM bulusma_noktasi WHERE universite_id = 1 ORDER BY id LIMIT 1`,
  ))!.id;
}

/** Satıcı + ilan + iki alıcının bekleyen teklifi */
async function senaryo() {
  const satici = await yeniKullanici();
  const a1 = await yeniKullanici();
  const a2 = await yeniKullanici();
  const { id: ilanId } = await ilanOlustur(satici.aktor, await ilanGirdisi({ fiyat: "500" }));
  const t1 = await teklif.teklifVer(a1.aktor, ilanId, { tutar: "450", mesaj: "Yarın alabilirim" });
  const t2 = await teklif.teklifVer(a2.aktor, ilanId, { tutar: "400" });
  return { satici, a1, a2, ilanId, t1: t1.id, t2: t2.id };
}

const kabulGirdisi = async () => ({ bulusmaNoktasiId: String(await siirtNoktasi()), bulusmaZamani: gelecekZaman() });

describe("teklif verme", () => {
  it("teklif satıcıya bildirim olarak gider; mesaj ve tutar saklanır", async () => {
    const { satici, ilanId } = await senaryo();
    const b = await bildirimlerim(satici.aktor);
    expect(b.filter((x) => x.tur === "yeni_teklif")).toHaveLength(2);
    expect(b[0]).toMatchObject({ ilan_id: ilanId, okundu: false });
    expect(await okunmamisSayisi(satici.aktor)).toBe(2);
    await okunduSay(satici.aktor, null);
    expect(await okunmamisSayisi(satici.aktor)).toBe(0);
  });

  it("kendi ilanına, ikinci kez aynı anda ya da sıfır tutarla teklif verilemez", async () => {
    const { satici, a1, ilanId } = await senaryo();
    expect(await hataKodu(teklif.teklifVer(satici.aktor, ilanId, { tutar: "100" }))).toBe(
      "CAKISMA: Kendi ilanına teklif veremezsin.",
    );
    expect(await hataKodu(teklif.teklifVer(a1.aktor, ilanId, { tutar: "460" }))).toBe(
      "CAKISMA: Bu ilanda zaten bekleyen bir teklifin var; önce onu geri çekmelisin.",
    );
    const yeni = await yeniKullanici();
    expect(await hataKodu(teklif.teklifVer(yeni.aktor, ilanId, { tutar: "0" }))).toBe(
      "DOGRULAMA: Teklif sıfırdan büyük olmalı.",
    );
  });

  it("geri çekilen teklifin yerine yenisi verilebilir; başkasının teklifi geri çekilemez", async () => {
    const { a1, a2, ilanId, t1 } = await senaryo();
    expect(await hataKodu(teklif.teklifGeriCek(a2.aktor, t1))).toBe("YETKI_YOK: Bu teklif senin değil.");
    await teklif.teklifGeriCek(a1.aktor, t1);
    expect(await hataKodu(teklif.teklifGeriCek(a1.aktor, t1))).toBe("CAKISMA: Bu teklif artık yanıt beklemiyor.");
    await expect(teklif.teklifVer(a1.aktor, ilanId, { tutar: "480" })).resolves.toHaveProperty("id");
  });

  it("aralarında engel olan kullanıcılar birbirine teklif veremez", async () => {
    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    const { id } = await ilanOlustur(satici.aktor, await ilanGirdisi());
    await kullaniciyiEngelle(satici.aktor, alici.aktor.id);
    expect(await hataKodu(teklif.teklifVer(alici.aktor, id, { tutar: "100" }))).toBe(
      "CAKISMA: Bu kullanıcıyla aranızda engel olduğu için teklif verilemez.",
    );
  });

  it("saatte 20'den fazla teklif verilemez", async () => {
    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    for (let i = 0; i < 20; i++) {
      const { id } = await ilanOlustur(i < 10 ? satici.aktor : (await yeniKullanici()).aktor, await ilanGirdisi());
      await teklif.teklifVer(alici.aktor, id, { tutar: "100" });
    }
    const { id } = await ilanOlustur((await yeniKullanici()).aktor, await ilanGirdisi());
    expect(await hataKodu(teklif.teklifVer(alici.aktor, id, { tutar: "100" }))).toMatch(/^HIZ_SINIRI:/);
  });
});

describe("kabul, red", () => {
  it("yalnızca ilan sahibi reddeder; reddedilen alıcıya haber gider", async () => {
    const { satici, a1, a2, t1 } = await senaryo();
    expect(await hataKodu(teklif.teklifReddet(a2.aktor, t1))).toBe("YETKI_YOK: Bu teklif senin ilanına verilmemiş.");
    await teklif.teklifReddet(satici.aktor, t1);
    expect((await bildirimlerim(a1.aktor))[0]).toMatchObject({ tur: "teklif_red", teklif_tutar: "450.00" });
  });

  it("kabul: ilan rezerve, diğer teklif reddedilir; kabul edilene ve reddedilene doğru bildirim", async () => {
    const { satici, a1, a2, ilanId, t1, t2 } = await senaryo();
    const { islemId } = await teklif.teklifKabulEt(satici.aktor, t1, await kabulGirdisi());
    expect((await ilanGoruntule(null, ilanId)).ilan.durum).toBe("rezerve");
    expect((await ilkSatir<{ durum: string }>(sql`SELECT durum FROM teklif WHERE id = ${t2}`))?.durum).toBe(
      "reddedildi",
    );
    const b1 = (await bildirimlerim(a1.aktor))[0]!;
    expect(b1).toMatchObject({ tur: "teklif_kabul", islem_id: islemId });
    expect(b1.karsi_taraf).toBe("Test Öğrenci");
    expect((await bildirimlerim(a2.aktor))[0]?.tur).toBe("teklif_red");
  });

  it("geçmiş zaman, başka kampüsün noktası veya eksik bilgiyle kabul edilmez", async () => {
    const { satici, t1 } = await senaryo();
    const nokta = String(await siirtNoktasi());
    expect(
      await hataKodu(
        teklif.teklifKabulEt(satici.aktor, t1, { bulusmaNoktasiId: nokta, bulusmaZamani: "2020-01-01T10:00" }),
      ),
    ).toBe("DOGRULAMA: Buluşma zamanı en az birkaç dakika sonrası olmalı.");
    const batman = await ilkSatir<{ id: number }>(
      sql`SELECT id FROM bulusma_noktasi WHERE universite_id = ${BATMAN} LIMIT 1`,
    );
    expect(
      await hataKodu(
        teklif.teklifKabulEt(satici.aktor, t1, { bulusmaNoktasiId: String(batman!.id), bulusmaZamani: gelecekZaman() }),
      ),
    ).toBe("CAKISMA: Buluşma noktası satıcının kampüsünde olmalı");
    expect(await hataKodu(teklif.teklifKabulEt(satici.aktor, t1, {}))).toMatch(/^DOGRULAMA:/);
  });

  it("aynı ilanda iki teklif AYNI ANDA kabul edilirse yalnızca biri başarılı olur (FOR UPDATE)", async () => {
    const { satici, ilanId, t1, t2 } = await senaryo();
    const g = await kabulGirdisi();
    const sonuclar = await Promise.allSettled([
      teklif.teklifKabulEt(satici.aktor, t1, g),
      teklif.teklifKabulEt(satici.aktor, t2, g),
    ]);
    const basarili = sonuclar.filter((s) => s.status === "fulfilled");
    const hatali = sonuclar.filter((s): s is PromiseRejectedResult => s.status === "rejected");
    expect(basarili).toHaveLength(1);
    expect(hatali).toHaveLength(1);
    expect(hatali[0]!.reason.kod).toBe("CAKISMA");
    const kabul = await ilkSatir<{ sayi: number }>(
      sql`SELECT count(*)::int AS sayi FROM teklif WHERE ilan_id = ${ilanId} AND durum = 'kabul_edildi'`,
    );
    expect(kabul?.sayi).toBe(1);
  });
});

describe("işlem: teslim, iptal, değerlendirme", () => {
  async function kabulEdilmis(): Promise<{
    satici: TestKullanicisi;
    a1: TestKullanicisi;
    a2: TestKullanicisi;
    ilanId: number;
    islemId: number;
  }> {
    const s = await senaryo();
    const { islemId } = await teklif.teklifKabulEt(s.satici.aktor, s.t1, await kabulGirdisi());
    return { ...s, islemId };
  }

  it("taraf olmayan işlemi göremez, tamamlayamaz, iptal edemez", async () => {
    const { a2, islemId } = await kabulEdilmis();
    expect(await hataKodu(teklif.islemiTamamla(a2.aktor, islemId))).toBe("YETKI_YOK: Bu alım-satımın tarafı değilsin.");
    expect(await hataKodu(teklif.islemiIptalEt(a2.aktor, islemId))).toBe("YETKI_YOK: Bu alım-satımın tarafı değilsin.");
  });

  it("iptal: ilan tekrar satışta; karşı tarafa ve daha önce reddedilene haber gider", async () => {
    const { satici, a2, ilanId, islemId } = await kabulEdilmis();
    await teklif.islemiIptalEt(satici.aktor, islemId);
    expect((await ilanGoruntule(null, ilanId)).ilan.durum).toBe("aktif");
    expect((await bildirimlerim(a2.aktor))[0]).toMatchObject({ tur: "ilan_tekrar_satista", ilan_id: ilanId });
    expect(await hataKodu(teklif.islemiIptalEt(satici.aktor, islemId))).toMatch(/^CAKISMA: İşlem zaten sonuçlanmış/);
    // reddedilen alıcı yeniden teklif verebilir
    await expect(teklif.teklifVer(a2.aktor, ilanId, { tutar: "420" })).resolves.toHaveProperty("id");
  });

  it("teslim: ilan satıldı; iki taraf birer kez değerlendirir; profil puanı güncellenir", async () => {
    const { satici, a1, ilanId, islemId } = await kabulEdilmis();
    expect(await hataKodu(teklif.degerlendir(a1.aktor, islemId, { puan: "5" }))).toBe(
      "CAKISMA: Yalnızca teslim edilmiş alım-satım değerlendirilebilir.",
    );
    await teklif.islemiTamamla(a1.aktor, islemId);
    expect((await ilanGoruntule(satici.aktor, ilanId)).ilan.durum).toBe("satildi");
    const turler = (await bildirimlerim(satici.aktor)).map((b) => b.tur);
    expect(turler).toContain("islem_tamamlandi");
    expect(turler).toContain("degerlendirme_hatirlatma");

    await teklif.degerlendir(a1.aktor, islemId, { puan: "4", yorum: "Sorunsuz" });
    await teklif.degerlendir(satici.aktor, islemId, { puan: "5" });
    expect(await hataKodu(teklif.degerlendir(a1.aktor, islemId, { puan: "1" }))).toBe(
      "CAKISMA: Bu işlemi zaten değerlendirdin.",
    );
    expect(await hataKodu(teklif.degerlendir(a1.aktor, islemId, { puan: "6" }))).toMatch(/^DOGRULAMA:/);

    const p = await profilGoruntule(null, satici.aktor.id);
    expect(p.profil).toMatchObject({ degerlendirme_sayisi: 1, tamamlanan_satis: 1 });
    expect(Number(p.profil.ortalama_puan)).toBe(4);
    expect(p.yorumlar[0]).toMatchObject({ puan: 4, yorum: "Sorunsuz", rol: "satici" });
  });

  it("alım-satımlarım ve tekliflerim listeleri iki tarafa da doğru gelir", async () => {
    const { satici, a1, islemId } = await kabulEdilmis();
    expect((await teklif.alimSatimlarim(a1.aktor))[0]).toMatchObject({ islem_id: islemId, islem_durum: "bekliyor" });
    expect((await teklif.alimSatimlarim(satici.aktor))[0]?.islem_id).toBe(islemId);
    const { verdiklerim } = await teklif.tekliflerim(a1.aktor);
    expect(verdiklerim[0]?.durum).toBe("kabul_edildi");
    const { gelenler } = await teklif.tekliflerim(satici.aktor);
    expect(gelenler).toHaveLength(2);
  });
});
