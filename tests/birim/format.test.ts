import { describe, expect, it } from "vitest";
import { fiyat, fiyatAyristir, goreliZaman, kisaAd, basHarfler } from "@/lib/format";
import { aramaKalibi } from "@/server/servisler/ilan";
import { gorselTuruBul } from "@/server/depolama";
import { kabulSemasi } from "@/server/dogrulama/pazar";
import { KUCUK_PNG } from "../yardimci";

describe("fiyat", () => {
  it.each([
    ["450", 450],
    ["1.250", 1250],
    ["1.250,50", 1250.5],
    ["14.500.000", 14500000],
    ["14500.5", 14500.5],
    ["₺ 1.200 TL", 1200],
    ["0", 0],
  ])("%s → %s", (girdi, beklenen) => {
    expect(fiyatAyristir(girdi)).toBe(beklenen);
  });

  it.each(["", "abc", "1,2,3", "-5", "1.2.3,4,5", "12.345678"])("%s anlaşılamaz", (girdi) => {
    expect(fiyatAyristir(girdi)).toBeNull();
  });

  it("Türkçe biçimde gösterir", () => {
    expect(fiyat("1250.50")).toBe("₺1.250,5");
    expect(fiyat(450)).toBe("₺450");
  });
});

describe("arama kalıbı", () => {
  it("joker karakterleri kaçışlar, Türkçe i harflerini esnek yapar", () => {
    expect(aramaKalibi("100%")).toBe("%100\\%%");
    expect(aramaKalibi("a_b")).toBe("%a\\_b%");
    expect(aramaKalibi("ışık")).toBe("%_ş_k%");
    expect(aramaKalibi(null)).toBeNull();
  });
});

describe("metin yardımcıları", () => {
  it("göreli zaman", () => {
    const simdi = new Date("2026-12-02T12:00:00Z");
    expect(goreliZaman(new Date("2026-12-02T11:59:30Z"), simdi)).toBe("az önce");
    expect(goreliZaman(new Date("2026-12-02T11:00:00Z"), simdi)).toBe("1 saat önce");
    expect(goreliZaman(new Date("2026-12-01T11:00:00Z"), simdi)).toBe("dün");
    expect(goreliZaman(new Date("2026-11-25T12:00:00Z"), simdi)).toBe("7 gün önce");
  });

  it("herkese açık yerlerde soyadın yalnızca baş harfi", () => {
    expect(kisaAd("Ayşe Yılmaz")).toBe("Ayşe Y.");
    expect(kisaAd("Mehmet Ali İnce")).toBe("Mehmet Ali İ.");
    expect(kisaAd("Tek")).toBe("Tek");
    expect(basHarfler("ayşe yılmaz")).toBe("AY");
  });
});

describe("görsel türü (ilk baytlardan)", () => {
  it("PNG, JPEG ve WebP'yi tanır; uzantısı değiştirilmiş dosyayı reddeder", () => {
    expect(gorselTuruBul(KUCUK_PNG)).toBe("image/png");
    expect(gorselTuruBul(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe("image/jpeg");
    expect(gorselTuruBul(Buffer.from("RIFF\0\0\0\0WEBPVP8 ", "binary"))).toBe("image/webp");
    expect(gorselTuruBul(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
    expect(gorselTuruBul(Buffer.from("GIF89a"))).toBeNull();
  });
});

describe("buluşma zamanı", () => {
  it("İstanbul saatiyle yorumlanır (UTC+3)", () => {
    const ileri = new Date(Date.now() + 2 * 86400000);
    const yerel = `${ileri.getUTCFullYear()}-${String(ileri.getUTCMonth() + 1).padStart(2, "0")}-${String(ileri.getUTCDate()).padStart(2, "0")}T14:30`;
    const v = kabulSemasi.parse({ bulusmaNoktasiId: "1", bulusmaZamani: yerel });
    expect(v.bulusmaZamani.toISOString()).toBe(`${yerel.slice(0, 10)}T11:30:00.000Z`);
  });
});
