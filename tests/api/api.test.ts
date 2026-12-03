import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { havuzuKapat, ilkSatir } from "@/server/db";
import * as kayit from "@/app/api/auth/kayit/route";
import * as giris from "@/app/api/auth/giris/route";
import * as cikis from "@/app/api/auth/cikis/route";
import * as ben from "@/app/api/auth/ben/route";
import * as ilanlar from "@/app/api/ilanlar/route";
import * as ilan from "@/app/api/ilanlar/[id]/route";
import * as favori from "@/app/api/ilanlar/[id]/favori/route";
import * as kaldir from "@/app/api/ilanlar/[id]/kaldir/route";
import * as ilanTeklifleri from "@/app/api/ilanlar/[id]/teklifler/route";
import * as kabul from "@/app/api/teklifler/[id]/kabul/route";
import * as geriCek from "@/app/api/teklifler/[id]/geri-cek/route";
import * as tamamla from "@/app/api/islemler/[id]/tamamla/route";
import * as degerlendirme from "@/app/api/islemler/[id]/degerlendirme/route";
import * as islem from "@/app/api/islemler/[id]/route";
import * as benFavoriler from "@/app/api/ben/favoriler/route";
import * as benBildirimler from "@/app/api/ben/bildirimler/route";
import * as okundu from "@/app/api/ben/bildirimler/okundu/route";
import * as kullanicilar from "@/app/api/kullanicilar/[id]/route";
import * as sikayetler from "@/app/api/sikayetler/route";
import * as universiteler from "@/app/api/universiteler/route";
import * as noktalar from "@/app/api/universiteler/[id]/bulusma-noktalari/route";
import * as kategoriler from "@/app/api/kategoriler/route";
import * as adminOzet from "@/app/api/admin/ozet/route";
import * as adminKullanicilar from "@/app/api/admin/kullanicilar/route";
import * as adminKullanici from "@/app/api/admin/kullanicilar/[id]/route";
import * as adminKategoriler from "@/app/api/admin/kategoriler/route";
import * as adminKategori from "@/app/api/admin/kategoriler/[id]/route";
import { gelecekZaman, ilanGirdisi, yeniKullanici } from "../yardimci";
import { cagir, hataOzeti } from "./yardimci";

// REST API (PROJE_PLANI.md §8): her uç için başarı kodu ve 400/401/403/404/409 durumları.
// Uçlar gerçek Request nesnesiyle çağrılır; servisler ve test veritabanı gerçektir.

afterAll(havuzuKapat);

const id = (n: number) => ({ parametreler: { id: String(n) } });
const ADMIN = { eposta: "admin@siirt.edu.tr", sifre: "Demo1234" };

async function ilanAc(token: string, ek: Record<string, unknown> = {}) {
  const g = await ilanGirdisi(ek);
  return cagir(ilanlar.POST, { govde: { ...g, kategoriId: Number(g.kategoriId), fiyat: 500 }, token });
}

describe("auth uçları", () => {
  it("kayıt 201 + oturum çerezi + Location; ben ve çıkış", async () => {
    const eposta = `api${Date.now()}@gmail.com`;
    const k = await cagir(kayit.POST, {
      govde: { adSoyad: "Api Deneme", eposta, sifre: "guvenli123", universiteId: 1 },
    });
    expect(k.durum).toBe(201);
    expect(k.basliklar.get("location")).toBe("/api/auth/ben");
    expect(k.token).toBeTruthy();
    expect(k.basliklar.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(k.govde.veri).toMatchObject({ eposta, epostaDogrulandi: false, ogrenciDogrulandi: false });

    expect((await cagir(ben.GET, { token: k.token })).durum).toBe(200);
    expect(hataOzeti(await cagir(ben.GET))).toBe("401 OTURUM_YOK");

    expect((await cagir(cikis.POST, { token: k.token })).durum).toBe(204);
    expect((await cagir(ben.GET, { token: k.token })).durum).toBe(401);
  });

  it("hatalı giriş 400 ve tek mesaj; doğrulama hatası alan bazlı döner", async () => {
    const r = await cagir(giris.POST, { govde: { eposta: "yok@gmail.com", sifre: "yanlis123" } });
    expect(r.govde.hata).toEqual({ kod: "DOGRULAMA", mesaj: "E-posta veya şifre hatalı." });
    const k = await cagir(kayit.POST, { govde: { adSoyad: "A", eposta: "x", sifre: "1", universiteId: 1 } });
    expect(k.durum).toBe(400);
    expect(Object.keys(k.govde.hata!.alanlar!)).toEqual(expect.arrayContaining(["adSoyad", "eposta", "sifre"]));
  });

  it("başka siteden gelen istek (Origin) 403; JSON olmayan ya da bozuk gövde 400", async () => {
    const yabanci = await cagir(giris.POST, {
      govde: ADMIN,
      basliklar: { origin: "https://kotu-site.example", host: "localhost" },
    });
    expect(hataOzeti(yabanci)).toBe("403 YETKI_YOK");
    const bozuk = await cagir(giris.POST, { hamGovde: "{eposta:", basliklar: { "content-type": "application/json" } });
    expect(bozuk.govde.hata?.mesaj).toBe("Gövde geçerli bir JSON değil.");
    const metin = await cagir(giris.POST, { hamGovde: "eposta=a", basliklar: { "content-type": "text/plain" } });
    expect(hataOzeti(metin)).toBe("400 DOGRULAMA");
  });
});

describe("ilan uçları", () => {
  it("oluştur 201 → getir (camelCase) → kısmi düzenle → listede bul", async () => {
    const satici = await yeniKullanici();
    const o = await ilanAc(satici.token, { baslik: "API testi hesap makinesi" });
    expect(o.durum).toBe(201);
    const ilanId = (o.govde.veri as { id: number }).id;
    expect(o.basliklar.get("location")).toBe(`/api/ilanlar/${ilanId}`);

    const g = await cagir(ilan.GET, id(ilanId));
    expect(g.govde.veri).toMatchObject({ id: ilanId, fiyat: "500.00", durum: "aktif", kategoriAdi: "Ders Kitabı" });
    expect(g.govde.veri).not.toHaveProperty("kategori_adi");
    expect(JSON.stringify(g.govde)).not.toContain("@"); // e-posta sızmıyor

    const p = await cagir(ilan.PATCH, {
      ...id(ilanId),
      yontem: "PATCH",
      govde: { fiyat: "425,50" },
      token: satici.token,
    });
    expect(p.durum).toBe(200);
    expect(p.govde.veri).toMatchObject({ fiyat: "425.50", baslik: "API testi hesap makinesi" });

    const l = await cagir(ilanlar.GET, { yol: "/api/ilanlar?q=hesap%20makinesi&uni=tum&sirala=fiyat_artan" });
    expect(l.govde).toMatchObject({ sayfa: 1, sayfaBoyutu: 24 });
    expect((l.govde.veri as { id: number }[]).map((i) => i.id)).toContain(ilanId);
    expect(l.govde.toplam).toBeGreaterThanOrEqual(1);
  });

  it("girişsiz 401, geçersiz fiyat 400, başkasının ilanı 403, olmayan ilan 404", async () => {
    const satici = await yeniKullanici();
    const diger = await yeniKullanici();
    expect(hataOzeti(await ilanAc(""))).toBe("401 OTURUM_YOK");
    const gecersiz = await cagir(ilanlar.POST, {
      govde: { baslik: "Fiyatı bozuk", fiyat: "abc" },
      token: satici.token,
    });
    expect(gecersiz.durum).toBe(400);
    expect(gecersiz.govde.hata?.alanlar?.fiyat).toMatch(/geçerli bir tutar/);

    const ilanId = ((await ilanAc(satici.token)).govde.veri as { id: number }).id;
    const baskasi = await cagir(ilan.PATCH, {
      ...id(ilanId),
      yontem: "PATCH",
      govde: { fiyat: 1 },
      token: diger.token,
    });
    expect(hataOzeti(baskasi)).toBe("403 YETKI_YOK");
    expect(hataOzeti(await cagir(ilan.DELETE, { ...id(ilanId), yontem: "DELETE", token: diger.token }))).toBe(
      "403 YETKI_YOK",
    );
    expect(hataOzeti(await cagir(ilan.GET, id(99_999_999)))).toBe("404 BULUNAMADI");
    expect(hataOzeti(await cagir(ilan.GET, { parametreler: { id: "abc" } }))).toBe("404 BULUNAMADI");
  });

  it("favori PUT/DELETE 204 ve idempotent; kaldırılan ilan başkasına 404", async () => {
    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    const ilanId = ((await ilanAc(satici.token)).govde.veri as { id: number }).id;
    expect((await cagir(favori.PUT, { ...id(ilanId), yontem: "PUT", token: alici.token })).durum).toBe(204);
    expect((await cagir(favori.PUT, { ...id(ilanId), yontem: "PUT", token: alici.token })).durum).toBe(204);
    const f = await cagir(benFavoriler.GET, { token: alici.token });
    expect((f.govde.veri as { id: number }[]).map((i) => i.id)).toContain(ilanId);
    expect((await cagir(favori.DELETE, { ...id(ilanId), yontem: "DELETE", token: alici.token })).durum).toBe(204);

    expect((await cagir(kaldir.POST, { ...id(ilanId), yontem: "POST", token: satici.token })).govde.veri).toEqual({
      id: ilanId,
      durum: "kaldirildi",
    });
    expect((await cagir(ilan.GET, { ...id(ilanId), token: alici.token })).durum).toBe(404);
    expect((await cagir(ilan.GET, { ...id(ilanId), token: satici.token })).durum).toBe(200);
  });
});

describe("teklif → işlem → değerlendirme", () => {
  it("ana senaryo ve iş kuralı hataları (409/403)", async () => {
    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    const ilanId = ((await ilanAc(satici.token)).govde.veri as { id: number }).id;
    const post = (token: string, govde: unknown) =>
      cagir(ilanTeklifleri.POST, { ...id(ilanId), yontem: "POST", govde, token });

    expect(hataOzeti(await post(satici.token, { tutar: 400 }))).toBe("409 CAKISMA"); // kendi ilanına
    const t = await post(alici.token, { tutar: 450, mesaj: "Yarın alabilirim" });
    expect(t.durum).toBe(201);
    const teklifId = (t.govde.veri as { id: number }).id;
    expect(hataOzeti(await post(alici.token, { tutar: 460 }))).toBe("409 CAKISMA"); // ikinci bekleyen

    const gelenler = await cagir(ilanTeklifleri.GET, { ...id(ilanId), token: satici.token });
    expect(gelenler.govde.veri).toEqual([
      expect.objectContaining({ id: teklifId, tutar: "450.00", aliciId: alici.aktor.id }),
    ]);
    expect(hataOzeti(await cagir(ilanTeklifleri.GET, { ...id(ilanId), token: alici.token }))).toBe("403 YETKI_YOK");

    const nokta = await cagir(noktalar.GET, id(1));
    const noktaId = (nokta.govde.veri as { id: number }[])[0]!.id;
    const kabulGovdesi = { bulusmaNoktasiId: noktaId, bulusmaZamani: gelecekZaman() };
    expect(hataOzeti(await cagir(kabul.POST, { ...id(teklifId), govde: kabulGovdesi, token: alici.token }))).toBe(
      "403 YETKI_YOK",
    );
    const k = await cagir(kabul.POST, { ...id(teklifId), govde: kabulGovdesi, token: satici.token });
    expect(k.durum).toBe(201);
    const islemId = (k.govde.veri as { islemId: number }).islemId;
    expect(k.govde.veri).toMatchObject({ islemDurum: "bekliyor", satisFiyati: "450.00", bulusmaNoktasiId: noktaId });
    expect(hataOzeti(await cagir(geriCek.POST, { ...id(teklifId), yontem: "POST", token: alici.token }))).toBe(
      "409 CAKISMA",
    );

    const yabanci = await yeniKullanici();
    expect(hataOzeti(await cagir(islem.GET, { ...id(islemId), token: yabanci.token }))).toBe("403 YETKI_YOK");
    const tm = await cagir(tamamla.POST, { ...id(islemId), yontem: "POST", token: alici.token });
    expect(tm.govde.veri).toMatchObject({ islemDurum: "tamamlandi" });
    const d = await cagir(degerlendirme.POST, {
      ...id(islemId),
      govde: { puan: 5, yorum: "Sorunsuz" },
      token: alici.token,
    });
    expect(d.durum).toBe(201);
    expect(d.govde.veri).toMatchObject({ degerlendirdim: true });
    expect(hataOzeti(await cagir(degerlendirme.POST, { ...id(islemId), govde: { puan: 4 }, token: alici.token }))).toBe(
      "409 CAKISMA",
    );

    const profil = await cagir(kullanicilar.GET, id(satici.aktor.id));
    expect(profil.govde.veri).toMatchObject({ profil: { degerlendirmeSayisi: 1, tamamlananSatis: 1 } });
  });
});

describe("ben, şikâyet, katalog", () => {
  it("bildirimler sayfalı gelir; okundu işaretlenir; hatalı ids 400", async () => {
    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    const ilanId = ((await ilanAc(satici.token)).govde.veri as { id: number }).id;
    await cagir(ilanTeklifleri.POST, { ...id(ilanId), govde: { tutar: 300 }, token: alici.token });
    const b = await cagir(benBildirimler.GET, { token: satici.token });
    expect(b.govde).toMatchObject({ okunmamis: 1, toplam: 1 });
    expect((b.govde.veri as { tur: string }[])[0]).toMatchObject({
      tur: "yeni_teklif",
      ilanId,
      karsiTaraf: "Test Öğrenci",
    });
    expect(hataOzeti(await cagir(okundu.POST, { govde: { ids: ["x"] }, token: satici.token }))).toBe("400 DOGRULAMA");
    expect((await cagir(okundu.POST, { govde: {}, token: satici.token })).durum).toBe(204);
    expect((await cagir(benBildirimler.GET, { token: satici.token })).govde.okunmamis).toBe(0);
  });

  it("şikâyet hedefi tek olmalı; ikinci açık şikâyet 409", async () => {
    const satici = await yeniKullanici();
    const s = await yeniKullanici();
    const ilanId = ((await ilanAc(satici.token)).govde.veri as { id: number }).id;
    expect(hataOzeti(await cagir(sikayetler.POST, { govde: { sebep: "dolandiricilik" }, token: s.token }))).toBe(
      "400 DOGRULAMA",
    );
    const ok = await cagir(sikayetler.POST, { govde: { ilanId, sebep: "dolandiricilik" }, token: s.token });
    expect(ok.durum).toBe(201);
    expect(hataOzeti(await cagir(sikayetler.POST, { govde: { ilanId, sebep: "diger" }, token: s.token }))).toBe(
      "409 CAKISMA",
    );
  });

  it("katalog herkese açık", async () => {
    const u = await cagir(universiteler.GET);
    expect((u.govde.veri as { epostaAlanAdi: string }[]).map((x) => x.epostaAlanAdi)).toContain("siirt.edu.tr");
    const k = await cagir(kategoriler.GET);
    expect((k.govde.veri as { ustKategoriId: number | null }[]).some((x) => x.ustKategoriId === null)).toBe(true);
    expect(hataOzeti(await cagir(noktalar.GET, { parametreler: { id: "0" } }))).toBe("404 BULUNAMADI");
  });
});

describe("yönetim uçları", () => {
  it("öğrenci 403, girişsiz 401; yönetici özet, kullanıcı askıya alma ve kategori CRUD", async () => {
    const ogrenci = await yeniKullanici();
    expect(hataOzeti(await cagir(adminOzet.GET, { token: ogrenci.token }))).toBe("403 YETKI_YOK");
    expect(hataOzeti(await cagir(adminOzet.GET))).toBe("401 OTURUM_YOK");

    const admin = (await cagir(giris.POST, { govde: ADMIN })).token!;
    const o = await cagir(adminOzet.GET, { token: admin });
    expect(o.govde.veri).toMatchObject({ genel: { aktifKullanici: expect.any(Number) } });

    const l = await cagir(adminKullanicilar.GET, { yol: `/api/admin/kullanicilar?q=${ogrenci.eposta}`, token: admin });
    expect(l.govde).toMatchObject({ toplam: 1, sayfa: 1 });
    expect((l.govde.veri as object[])[0]).not.toHaveProperty("toplam");

    const ask = await cagir(adminKullanici.PATCH, {
      ...id(ogrenci.aktor.id),
      yontem: "PATCH",
      govde: { aktifMi: false },
      token: admin,
    });
    expect(ask.govde.veri).toEqual({ id: ogrenci.aktor.id, aktifMi: false });
    expect((await cagir(ben.GET, { token: ogrenci.token })).durum).toBe(401); // oturumu kapandı
    expect(
      hataOzeti(
        await cagir(adminKullanici.PATCH, { ...id(1), yontem: "PATCH", govde: { aktifMi: "hayir" }, token: admin }),
      ),
    ).toBe("400 DOGRULAMA");

    const yeni = await cagir(adminKategoriler.POST, { govde: { ad: `API Kategori ${Date.now()}` }, token: admin });
    expect(yeni.durum).toBe(201);
    const katId = (yeni.govde.veri as { id: number }).id;
    expect(yeni.basliklar.get("location")).toBe(`/api/admin/kategoriler/${katId}`);
    expect(
      (
        await cagir(adminKategori.PATCH, {
          ...id(katId),
          yontem: "PATCH",
          govde: { ad: "API Kategori 2" },
          token: admin,
        })
      ).durum,
    ).toBe(200);
    const dersKitabi = (await ilkSatir<{ id: number }>(sql`SELECT id FROM kategori WHERE ad = 'Ders Kitabı'`))!.id;
    expect(hataOzeti(await cagir(adminKategori.DELETE, { ...id(dersKitabi), yontem: "DELETE", token: admin }))).toBe(
      "409 CAKISMA",
    );
    expect((await cagir(adminKategori.DELETE, { ...id(katId), yontem: "DELETE", token: admin })).durum).toBe(204);
  });
});
