import { describe, expect, it, vi } from "vitest";
import { HTTP_DURUMU, UygulamaHatasi, pgHatasiCevir } from "@/server/hatalar";

describe("pgHatasiCevir", () => {
  it("tekil kısıt ihlalini CAKISMA ve Türkçe mesaja çevirir", () => {
    const h = pgHatasiCevir({ code: "23505", constraint: "ux_teklif_tek_kabul" });
    expect(h.kod).toBe("CAKISMA");
    expect(h.message).toBe("Bu ilanda zaten kabul edilmiş bir teklif var.");
  });

  it("adı olan CHECK kısıtını DOGRULAMA sayar", () => {
    const h = pgHatasiCevir({ code: "23514", constraint: "chk_ilan_fiyat" });
    expect(h.kod).toBe("DOGRULAMA");
    expect(h.message).toBe("Fiyat negatif olamaz.");
  });

  it("adı olmayan 23514'ü (trigger) CAKISMA sayar ve trigger mesajını korur", () => {
    const h = pgHatasiCevir({ code: "23514", message: "Satıcı kendi ilanına teklif veremez" });
    expect(h.kod).toBe("CAKISMA");
    expect(h.message).toBe("Satıcı kendi ilanına teklif veremez");
  });

  it.each(["23503", "23001"])("silme engelini (%s) PostgreSQL sürümünden bağımsız CAKISMA sayar", (kod) => {
    const h = pgHatasiCevir({ code: kod, constraint: "kullanici_universite_id_fkey" });
    expect(h.kod).toBe("CAKISMA");
    expect(h.message).toBe("Bu üniversitenin kullanıcıları var; silinemez.");
  });

  it("yetki ve bulunamadı hatalarını eşler", () => {
    expect(pgHatasiCevir({ code: "42501", message: "Bu ilanın sahibi değilsin" }).kod).toBe("YETKI_YOK");
    expect(pgHatasiCevir({ code: "P0002", message: "Teklif bulunamadı" }).kod).toBe("BULUNAMADI");
  });

  it("bilinmeyen hatada ayrıntı sızdırmadan SUNUCU döner", () => {
    const sessiz = vi.spyOn(console, "error").mockImplementation(() => {});
    const h = pgHatasiCevir(new Error("connect ECONNREFUSED 10.0.0.5:5432"));
    expect(h.kod).toBe("SUNUCU");
    expect(h.message).not.toContain("ECONNREFUSED");
    sessiz.mockRestore();
  });

  it("UygulamaHatasi'nı olduğu gibi geçirir", () => {
    const orijinal = new UygulamaHatasi("YETKI_YOK", "x");
    expect(pgHatasiCevir(orijinal)).toBe(orijinal);
  });

  it("her hata kodunun bir HTTP durumu var", () => {
    expect(HTTP_DURUMU).toMatchObject({ DOGRULAMA: 400, OTURUM_YOK: 401, CAKISMA: 409, HIZ_SINIRI: 429 });
  });
});
