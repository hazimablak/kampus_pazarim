import { randomInt } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { havuzuKapat, ilkSatir, satirlar } from "@/server/db";
import { sql } from "drizzle-orm";
import { tokenOzeti } from "@/server/auth/token";
import { UygulamaHatasi } from "@/server/hatalar";
import {
  aktoreCevir,
  cikisYap,
  girisYap,
  kayitOl,
  oturumlarim,
  oturumuCoz,
  tumOturumlariKapat,
} from "@/server/servisler/auth";

afterAll(havuzuKapat);

// Her test kendi IP'si ve e-postasıyla: hız sınırı sayaçları testler arasında karışmasın
let sira = 0;
const baglam = () => ({ ip: `10.0.${randomInt(255)}.${randomInt(255)}`, kullaniciAraci: "vitest" });
const yeniEposta = () => `test${Date.now()}${++sira}@ogr.siirt.edu.tr`;
const SIIRT = 1;

async function hataKodu(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    if (e instanceof UygulamaHatasi) return `${e.kod}: ${e.message}`;
    throw e;
  }
  throw new Error("Hata bekleniyordu ama işlem başarılı oldu");
}

describe("kayıt", () => {
  it("kullanıcıyı ve ilk oturumu oluşturur; şifre bcrypt ile saklanır", async () => {
    const eposta = yeniEposta();
    const { token } = await kayitOl(
      { adSoyad: "Test Öğrenci", eposta, sifre: "guvenli123", universiteId: SIIRT },
      baglam(),
    );
    const k = await oturumuCoz(token);
    expect(k).toMatchObject({ eposta, rol: "ogrenci", universiteAdi: "Siirt Üniversitesi" });
    const satir = await ilkSatir<{ sifre_hash: string }>(
      sql`SELECT sifre_hash FROM kullanici WHERE eposta = ${eposta}`,
    );
    expect(satir?.sifre_hash).toMatch(/^\$2[aby]\$10\$/);
    expect(satir?.sifre_hash).not.toContain("guvenli123");
  });

  it("kişisel e-postayla kayıt olunur; başka üniversitenin okul adresi reddedilir", async () => {
    const { token } = await kayitOl(
      { adSoyad: "Gmail Kişi", eposta: `g${Date.now()}@gmail.com`, sifre: "guvenli123", universiteId: SIIRT },
      baglam(),
    );
    expect(await oturumuCoz(token)).toMatchObject({ epostaDogrulandi: false, ogrenciDogrulandi: false });
    const sonuc = await hataKodu(
      kayitOl({ adSoyad: "Test", eposta: "x@ogr.batman.edu.tr", sifre: "guvenli123", universiteId: SIIRT }, baglam()),
    );
    expect(sonuc).toBe(
      "DOGRULAMA: Bu okul adresi Siirt Üniversitesi'ne ait değil. Üniversiteni doğru seçtiğinden emin ol ya da kişisel e-postanı yaz.",
    );
  });

  it("aynı e-postayı büyük harfle de olsa ikinci kez kabul etmez", async () => {
    const eposta = yeniEposta();
    await kayitOl({ adSoyad: "Birinci", eposta, sifre: "guvenli123", universiteId: SIIRT }, baglam());
    const sonuc = await hataKodu(
      kayitOl({ adSoyad: "İkinci", eposta: eposta.toUpperCase(), sifre: "guvenli123", universiteId: SIIRT }, baglam()),
    );
    expect(sonuc).toBe("CAKISMA: Bu e-posta adresiyle zaten bir hesap var.");
  });

  it("aynı IP'den saatte 5'ten fazla kayıt denemesini durdurur", async () => {
    const b = baglam();
    for (let i = 0; i < 5; i++) {
      await hataKodu(kayitOl({ adSoyad: "x", eposta: "x", sifre: "x", universiteId: SIIRT }, b)); // doğrulama hatası da sayılır
    }
    const sonuc = await hataKodu(kayitOl({ adSoyad: "x", eposta: "x", sifre: "x", universiteId: SIIRT }, b));
    expect(sonuc).toMatch(/^HIZ_SINIRI: Çok fazla deneme\. \d+ dakika sonra tekrar dene\.$/);
  });
});

describe("giriş", () => {
  it("demo hesabıyla giriş yapar (e-posta büyük/küçük harf duyarsız)", async () => {
    const { token } = await girisYap({ eposta: "AYSE.YILMAZ@ogr.siirt.edu.tr", sifre: "Demo1234" }, baglam());
    expect((await oturumuCoz(token))?.adSoyad).toBe("Ayşe Yılmaz");
  });

  it("yanlış şifre ve olmayan e-posta için aynı mesajı verir", async () => {
    const a = await hataKodu(girisYap({ eposta: "ayse.yilmaz@ogr.siirt.edu.tr", sifre: "yanlis1" }, baglam()));
    const b = await hataKodu(girisYap({ eposta: "kimseyok@siirt.edu.tr", sifre: "yanlis1" }, baglam()));
    expect(a).toBe("DOGRULAMA: E-posta veya şifre hatalı.");
    expect(b).toBe(a);
  });

  it("aynı e-posta için 5 başarısız denemeden sonra doğru şifreyi bile durdurur", async () => {
    const eposta = yeniEposta();
    await kayitOl({ adSoyad: "Kilit Test", eposta, sifre: "guvenli123", universiteId: SIIRT }, baglam());
    for (let i = 0; i < 5; i++) await hataKodu(girisYap({ eposta, sifre: "yanlis1" }, baglam()));
    const sonuc = await hataKodu(girisYap({ eposta, sifre: "guvenli123" }, baglam()));
    expect(sonuc).toMatch(/^HIZ_SINIRI:/);
  });

  it("başarılı giriş başarısız deneme sayacını sıfırlar", async () => {
    const eposta = yeniEposta();
    await kayitOl({ adSoyad: "Sayac Test", eposta, sifre: "guvenli123", universiteId: SIIRT }, baglam());
    for (let i = 0; i < 4; i++) await hataKodu(girisYap({ eposta, sifre: "yanlis1" }, baglam()));
    await girisYap({ eposta, sifre: "guvenli123" }, baglam());
    for (let i = 0; i < 4; i++) await hataKodu(girisYap({ eposta, sifre: "yanlis1" }, baglam()));
    await expect(girisYap({ eposta, sifre: "guvenli123" }, baglam())).resolves.toHaveProperty("token");
  });

  it("askıya alınmış hesaba giriş vermez", async () => {
    const eposta = yeniEposta();
    await kayitOl({ adSoyad: "Askı Test", eposta, sifre: "guvenli123", universiteId: SIIRT }, baglam());
    await satirlar(sql`UPDATE kullanici SET aktif_mi = false WHERE eposta = ${eposta}`);
    const sonuc = await hataKodu(girisYap({ eposta, sifre: "guvenli123" }, baglam()));
    expect(sonuc).toBe("YETKI_YOK: Hesabın askıya alınmış. Yöneticiyle iletişime geç.");
  });
});

describe("oturum", () => {
  async function yeniOturum() {
    const eposta = yeniEposta();
    const { token } = await kayitOl(
      { adSoyad: "Oturum Test", eposta, sifre: "guvenli123", universiteId: SIIRT },
      baglam(),
    );
    return { eposta, token };
  }

  it("bozuk, boş veya aşırı uzun token misafir sayılır", async () => {
    expect(await oturumuCoz(undefined)).toBeNull();
    expect(await oturumuCoz("uydurma")).toBeNull();
    expect(await oturumuCoz("a".repeat(5000))).toBeNull();
  });

  it("veritabanında token'ın kendisi değil yalnızca özeti durur", async () => {
    const { token } = await yeniOturum();
    expect(await ilkSatir(sql`SELECT 1 FROM oturum WHERE token_hash = ${token}`)).toBeNull();
    expect(await ilkSatir(sql`SELECT 1 FROM oturum WHERE token_hash = ${tokenOzeti(token)}`)).not.toBeNull();
  });

  it("çıkıştan sonra token geçersizdir", async () => {
    const { token } = await yeniOturum();
    await cikisYap(token);
    expect(await oturumuCoz(token)).toBeNull();
  });

  it("süresi dolan oturum geçersizdir", async () => {
    const { token } = await yeniOturum();
    await satirlar(
      sql`UPDATE oturum SET olusturma_tarihi = now() - interval '31 days', son_kullanma = now() - interval '1 minute' WHERE token_hash = ${tokenOzeti(token)}`,
    );
    expect(await oturumuCoz(token)).toBeNull();
  });

  it("bitmesine 7 günden az kalan oturum kullanılınca 30 gün uzar", async () => {
    const { token } = await yeniOturum();
    await satirlar(
      sql`UPDATE oturum SET son_kullanma = now() + interval '2 days' WHERE token_hash = ${tokenOzeti(token)}`,
    );
    await oturumuCoz(token);
    const s = await ilkSatir<{ gun: number }>(
      sql`SELECT round(extract(epoch FROM son_kullanma - now()) / 86400)::int AS gun FROM oturum WHERE token_hash = ${tokenOzeti(token)}`,
    );
    expect(s?.gun).toBe(30);
  });

  it("kullanıcı askıya alınınca mevcut oturumu da geçersiz olur", async () => {
    const { eposta, token } = await yeniOturum();
    await satirlar(sql`UPDATE kullanici SET aktif_mi = false WHERE eposta = ${eposta}`);
    expect(await oturumuCoz(token)).toBeNull();
  });

  it("tüm cihazlardan çıkış bütün oturumları kapatır; misafir bunu yapamaz", async () => {
    const { eposta, token } = await yeniOturum();
    const ikinci = await girisYap({ eposta, sifre: "guvenli123" }, baglam());
    const aktor = aktoreCevir(await oturumuCoz(token));
    expect(await oturumlarim(aktor, token)).toHaveLength(2);
    expect((await oturumlarim(aktor, token))[0]?.bu_cihaz).toBe(true);
    expect(await tumOturumlariKapat(aktor)).toEqual({ kapatilan: 2 });
    expect(await oturumuCoz(token)).toBeNull();
    expect(await oturumuCoz(ikinci.token)).toBeNull();
    expect(await hataKodu(tumOturumlariKapat(null))).toMatch(/^OTURUM_YOK:/);
  });
});
