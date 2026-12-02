import { describe, expect, it } from "vitest";
import { girisSemasi, guvenliDonusYolu, kayitSemasi } from "@/server/dogrulama/auth";
import { tokenOzeti, yeniToken } from "@/server/auth/token";
import { adminGerekli, aktorGerekli } from "@/server/auth/yetki";
import { UygulamaHatasi } from "@/server/hatalar";

const gecerli = { adSoyad: "Ali Veli", eposta: "Ali@Ogr.Siirt.edu.tr", sifre: "guvenli123", universiteId: "1" };

describe("kayıt doğrulaması", () => {
  it("geçerli girdiyi kabul eder; e-postayı küçültür, üniversiteyi sayıya çevirir", () => {
    const v = kayitSemasi.parse(gecerli);
    expect(v.eposta).toBe("ali@ogr.siirt.edu.tr");
    expect(v.universiteId).toBe(1);
  });

  it.each([
    ["kısa", "abc12", "en az 8"],
    ["rakamsız", "sadeceharf", "rakam"],
    ["harfsiz", "12345678", "harf"],
  ])("%s şifreyi reddeder", (_, sifre, beklenen) => {
    const s = kayitSemasi.safeParse({ ...gecerli, sifre });
    expect(s.success).toBe(false);
    expect(s.error?.issues[0]?.message).toContain(beklenen);
  });

  it("Türkçe harfleri harf sayar", () => {
    expect(kayitSemasi.safeParse({ ...gecerli, sifre: "ğüşıöç12" }).success).toBe(true);
  });

  it("bcrypt'in kesip atacağı kadar uzun şifreyi reddeder (72 bayt)", () => {
    expect(kayitSemasi.safeParse({ ...gecerli, sifre: "ş".repeat(36) + "1" }).success).toBe(false);
  });

  it("geçersiz e-postayı reddeder", () => {
    expect(girisSemasi.safeParse({ eposta: "ali@", sifre: "x" }).success).toBe(false);
  });
});

describe("girişten sonra dönüş yolu (open redirect)", () => {
  it.each([
    ["/hesabim", "/hesabim"],
    ["//kotu.example.com", "/"],
    ["/\\kotu.example.com", "/"],
    ["https://kotu.example.com", "/"],
    [undefined, "/"],
  ])("%s → %s", (girdi, beklenen) => {
    expect(guvenliDonusYolu(girdi)).toBe(beklenen);
  });
});

describe("oturum token'ı", () => {
  it("her seferinde farklı, özeti 64 haneli onaltılık", () => {
    const a = yeniToken();
    expect(a).not.toBe(yeniToken());
    expect(tokenOzeti(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(tokenOzeti(a)).toBe(tokenOzeti(a));
  });
});

describe("yetki yardımcıları", () => {
  it("misafiri OTURUM_YOK ile durdurur", () => {
    expect(() => aktorGerekli(null)).toThrow(UygulamaHatasi);
    try {
      aktorGerekli(null);
    } catch (e) {
      expect((e as UygulamaHatasi).kod).toBe("OTURUM_YOK");
    }
  });

  it("öğrenciyi admin işleminde YETKI_YOK ile durdurur, admini geçirir", () => {
    expect(() => adminGerekli({ id: 2, rol: "ogrenci", universiteId: 1 })).toThrow("yöneticiler");
    expect(adminGerekli({ id: 1, rol: "admin", universiteId: 1 }).id).toBe(1);
  });
});
