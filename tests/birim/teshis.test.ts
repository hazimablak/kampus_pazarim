import { describe, expect, it } from "vitest";
import { baglantiHatasiNedeni } from "@/server/db/teshis";

describe("bağlantı hatası teşhisi", () => {
  it("değişken yoksa onu söyler", () => {
    expect(baglantiHatasiNedeni(new Error("x"), false)).toContain("DATABASE_URL tanımlı değil");
  });

  it.each([
    [{ code: "ENOTFOUND" }, "Sunucu adı bulunamadı"],
    [{ code: "28P01" }, "şifre hatalı"],
    [{ code: "3D000" }, "veritabanı adı"],
    [new TypeError("Invalid URL"), "Adres biçimi hatalı"],
    [new Error("self-signed certificate in certificate chain"), "SSL hatası"],
    [new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: channel binding"), "channel binding"],
    [new Error("başka bir şey"), "Bilinmeyen"],
  ])("%o → %s", (hata, beklenen) => {
    expect(baglantiHatasiNedeni(hata, true)).toContain(beklenen);
  });

  it("çıktıda bağlantı adresi ya da şifre yer almaz", () => {
    const h = Object.assign(new Error("connect to postgresql://kullanici:GIZLI@ep-x.neon.tech failed"), {
      code: "ECONNREFUSED",
    });
    expect(baglantiHatasiNedeni(h, true)).not.toMatch(/GIZLI|neon\.tech|postgresql:\/\//);
  });
});
