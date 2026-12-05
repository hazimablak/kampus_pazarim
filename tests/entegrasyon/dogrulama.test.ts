import { afterAll, describe, expect, it } from "vitest";
import { havuzuKapat, ilkSatir, satirlar } from "@/server/db";
import { sql } from "drizzle-orm";
import { bellektekiEpostalar } from "@/server/eposta";
import { girisYap, oturumuCoz } from "@/server/servisler/auth";
import * as d from "@/server/servisler/dogrulama";
import { ilanOlustur } from "@/server/servisler/ilan";
import { teklifVer } from "@/server/servisler/teklif";
import { baglam, dogrulanmamisKullanici, hataKodu, ilanGirdisi, yeniKullanici } from "../yardimci";

afterAll(havuzuKapat);

let n = 0;
const gmail = () => `kisi${Date.now()}${++n}@gmail.com`;
const okul = () => `ogr${Date.now()}${++n}@ogr.siirt.edu.tr`;

/** Bu adrese giden son e-postadaki 6 haneli kod */
function sonKod(eposta: string): string {
  const e = [...bellektekiEpostalar()].reverse().find((x) => x.kime === eposta);
  const kod = e?.metin.match(/\b(\d{6})\b/)?.[1];
  if (!kod) throw new Error(`${eposta} adresine kod gitmedi`);
  return kod;
}
const yanlis = (kod: string) => String((Number(kod) + 1) % 1_000_000).padStart(6, "0");

describe("kayıt sonrası e-posta doğrulama", () => {
  it("kayıtta kod gider; kod doğrulanınca giriş adresi doğrulanır, öğrencilik doğrulanmaz", async () => {
    const eposta = gmail();
    const k = await dogrulanmamisKullanici(eposta);
    const e = bellektekiEpostalar().at(-1)!;
    expect(e.kime).toBe(eposta);
    expect(e.html).toContain(sonKod(eposta)); // kod HTML'de de var; ad HTML'e kaçışlanarak girer
    const durum = await d.dogrulamaDurumu(k.aktor);
    expect(durum).toMatchObject({ epostaDogrulandi: false, ogrenciDogrulandi: false, epostaKoduBekliyor: true });
    await d.epostaDogrula(k.aktor, { kod: sonKod(eposta) });
    expect(await d.dogrulamaDurumu(k.aktor)).toMatchObject({ epostaDogrulandi: true, ogrenciDogrulandi: false });
  });

  it("okul adresiyle kayıt olan kişide tek kod ikisini de doğrular", async () => {
    const eposta = okul();
    const k = await dogrulanmamisKullanici(eposta);
    expect(
      await d.epostaDogrula(k.aktor, { kod: ` ${sonKod(eposta).slice(0, 3)} ${sonKod(eposta).slice(3)} ` }),
    ).toEqual({
      ogrenciDeDogrulandi: true,
    });
    expect(await oturumuCoz(k.token)).toMatchObject({ epostaDogrulandi: true, ogrenciDogrulandi: true });
  });

  it("yanlış kod sayılır; 5 yanlıştan sonra doğru kod da geçmez; yeni kod eskisini geçersiz kılar", async () => {
    const eposta = gmail();
    const k = await dogrulanmamisKullanici(eposta);
    const dogru = sonKod(eposta);
    expect(await hataKodu(d.epostaDogrula(k.aktor, { kod: yanlis(dogru) }))).toBe(
      "DOGRULAMA: Kod hatalı. 4 deneme hakkın kaldı.",
    );
    for (let i = 0; i < 4; i++) await hataKodu(d.epostaDogrula(k.aktor, { kod: yanlis(dogru) }));
    expect(await hataKodu(d.epostaDogrula(k.aktor, { kod: dogru }))).toMatch(/süresi dolmuş ya da kullanılmış/);

    await d.epostaKoduGonder(k.aktor);
    const yeni = sonKod(eposta);
    await d.epostaDogrula(k.aktor, { kod: yeni });
    expect(await hataKodu(d.epostaDogrula(k.aktor, { kod: yeni }))).toMatch(/^DOGRULAMA:|^CAKISMA:/);
  });

  it("süresi dolan kod geçmez; biçimsiz kod doğrulamaya takılır", async () => {
    const eposta = gmail();
    const k = await dogrulanmamisKullanici(eposta);
    await satirlar(
      sql`UPDATE dogrulama_kodu SET olusturma_tarihi = now() - interval '20 minutes', son_kullanma = now() - interval '5 minutes' WHERE kullanici_id = ${k.aktor.id}`,
    );
    expect(await hataKodu(d.epostaDogrula(k.aktor, { kod: sonKod(eposta) }))).toMatch(/süresi dolmuş/);
    expect(await hataKodu(d.epostaDogrula(k.aktor, { kod: "12ab" }))).toBe("DOGRULAMA: Kod 6 haneli bir sayı olmalı.");
  });

  it("kod veritabanında açık değil, özet olarak saklanır", async () => {
    const eposta = gmail();
    const k = await dogrulanmamisKullanici(eposta);
    const s = await ilkSatir<{ kod_hash: string }>(
      sql`SELECT kod_hash FROM dogrulama_kodu WHERE kullanici_id = ${k.aktor.id}`,
    );
    expect(s?.kod_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(s?.kod_hash).not.toContain(sonKod(eposta));
  });

  it("aynı kullanıcıya 15 dakikada 5'ten fazla kod gönderilmez", async () => {
    const k = await dogrulanmamisKullanici(gmail()); // kayıt kodu: 1
    for (let i = 0; i < 4; i++) await d.epostaKoduGonder(k.aktor);
    expect(await hataKodu(d.epostaKoduGonder(k.aktor))).toMatch(/^HIZ_SINIRI:/);
  });
});

describe("ilan ve teklif kapısı", () => {
  it("e-postası doğrulanmamış hesap ilan ve teklif veremez", async () => {
    const k = await dogrulanmamisKullanici(gmail());
    expect(await hataKodu(ilanOlustur(k.aktor, await ilanGirdisi()))).toBe(
      "YETKI_YOK: İlan vermek için önce e-posta adresini doğrulamalısın.",
    );
    expect(await hataKodu(teklifVer(k.aktor, 1, { tutar: "100" }))).toMatch(/^YETKI_YOK: Teklif vermek için/);
  });

  it("kişisel e-postası doğrulanan, öğrenci rozeti olmadan da ilan ve teklif verebilir", async () => {
    const eposta = gmail();
    const satici = await dogrulanmamisKullanici(eposta);
    await d.epostaDogrula(satici.aktor, { kod: sonKod(eposta) });
    expect(await d.dogrulamaDurumu(satici.aktor)).toMatchObject({ epostaDogrulandi: true, ogrenciDogrulandi: false });
    const { id } = await ilanOlustur(satici.aktor, await ilanGirdisi());

    const aliciEposta = gmail();
    const alici = await dogrulanmamisKullanici(aliciEposta);
    await d.epostaDogrula(alici.aktor, { kod: sonKod(aliciEposta) });
    await expect(teklifVer(alici.aktor, id, { tutar: "100" })).resolves.toHaveProperty("id");
  });
});

describe("öğrenci doğrulaması", () => {
  it("okul adresini doğrulayan, giriş e-postası doğrulanmasa da ilan verebilir ve rozet alır", async () => {
    const k = await dogrulanmamisKullanici(gmail());

    const okulAdresi = okul();
    await d.ogrenciKoduGonder(k.aktor, { ogrenciEposta: okulAdresi.toUpperCase() });
    expect((await d.dogrulamaDurumu(k.aktor)).ogrenciKoduAdresi).toBe(okulAdresi);
    await d.ogrenciDogrula(k.aktor, { kod: sonKod(okulAdresi) });
    const durum = await d.dogrulamaDurumu(k.aktor);
    expect(durum).toMatchObject({ ogrenciDogrulandi: true, ogrenciEposta: okulAdresi, epostaDogrulandi: false });
    await expect(ilanOlustur(k.aktor, await ilanGirdisi())).resolves.toHaveProperty("id");
  });

  it("başka üniversitenin ya da kişisel adres okul adresi sayılmaz", async () => {
    const k = await dogrulanmamisKullanici(gmail());
    expect(await hataKodu(d.ogrenciKoduGonder(k.aktor, { ogrenciEposta: "a@ogr.batman.edu.tr" }))).toMatch(
      /^DOGRULAMA: Siirt Üniversitesi için okul adresin @siirt.edu.tr ile bitmeli/,
    );
    expect(await hataKodu(d.ogrenciKoduGonder(k.aktor, { ogrenciEposta: "a@gmail.com" }))).toMatch(/^DOGRULAMA:/);
  });

  it("bir okul adresi yalnızca bir hesabı doğrular", async () => {
    const okulAdresi = okul();
    const a = await dogrulanmamisKullanici(gmail());
    await d.ogrenciKoduGonder(a.aktor, { ogrenciEposta: okulAdresi });
    await d.ogrenciDogrula(a.aktor, { kod: sonKod(okulAdresi) });
    const b = await dogrulanmamisKullanici(gmail());
    expect(await hataKodu(d.ogrenciKoduGonder(b.aktor, { ogrenciEposta: okulAdresi }))).toMatch(
      /^CAKISMA: Bu okul adresi başka bir hesapta kullanılıyor/,
    );
  });

  it("doğrulanmış okul adresiyle de giriş yapılabilir", async () => {
    const okulAdresi = okul();
    const k = await dogrulanmamisKullanici(gmail());
    await d.ogrenciKoduGonder(k.aktor, { ogrenciEposta: okulAdresi });
    await d.ogrenciDogrula(k.aktor, { kod: sonKod(okulAdresi) });
    await expect(girisYap({ eposta: okulAdresi, sifre: "guvenli123" }, baglam())).resolves.toHaveProperty("token");
  });
});

describe("şifre sıfırlama", () => {
  it("kayıtlı olsun olmasın aynı cevap; kod yalnızca kayıtlı adrese gider", async () => {
    const once = bellektekiEpostalar().length;
    await expect(d.sifreKoduGonder({ eposta: "kimseyok@gmail.com" }, baglam())).resolves.toBeUndefined();
    expect(bellektekiEpostalar().length).toBe(once);
  });

  it("kodla yeni şifre belirlenir; eski oturumlar kapanır; adres doğrulanmış sayılır", async () => {
    const eposta = gmail();
    const k = await dogrulanmamisKullanici(eposta);
    await d.sifreKoduGonder({ eposta: eposta.toUpperCase() }, baglam());
    const kod = sonKod(eposta);
    expect(
      await hataKodu(
        d.sifreSifirla({ eposta, kod: yanlis(kod), yeniSifre: "yepyeni456", yeniSifreTekrar: "yepyeni456" }, baglam()),
      ),
    ).toMatch(/^DOGRULAMA: Kod hatalı/);
    const { token } = await d.sifreSifirla(
      { eposta, kod, yeniSifre: "yepyeni456", yeniSifreTekrar: "yepyeni456" },
      baglam(),
    );
    expect(await oturumuCoz(k.token)).toBeNull();
    expect(await oturumuCoz(token)).toMatchObject({ epostaDogrulandi: true });
    await expect(girisYap({ eposta, sifre: "yepyeni456" }, baglam())).resolves.toHaveProperty("token");
    expect(await hataKodu(girisYap({ eposta, sifre: "guvenli123" }, baglam()))).toMatch(/^DOGRULAMA:/);
  });

  it("başka hesabın koduyla ya da olmayan adresle şifre sıfırlanamaz", async () => {
    const a = gmail();
    await dogrulanmamisKullanici(a);
    const b = gmail();
    await dogrulanmamisKullanici(b);
    await d.sifreKoduGonder({ eposta: a }, baglam());
    const g = { kod: sonKod(a), yeniSifre: "yepyeni456", yeniSifreTekrar: "yepyeni456" };
    expect(await hataKodu(d.sifreSifirla({ eposta: b, ...g }, baglam()))).toMatch(/^DOGRULAMA:/);
    expect(await hataKodu(d.sifreSifirla({ eposta: "yok@gmail.com", ...g }, baglam()))).toMatch(/^DOGRULAMA:/);
  });
});

describe("mevcut testlerdeki doğrulanmış kullanıcı", () => {
  it("yardımcı kullanıcı doğrulanmış öğrencidir", async () => {
    const k = await yeniKullanici();
    expect(await oturumuCoz(k.token)).toMatchObject({ ogrenciDogrulandi: true });
  });
});
