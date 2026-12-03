import { afterAll, describe, expect, it } from "vitest";
import { havuzuKapat, ilkSatir } from "@/server/db";
import { sql } from "drizzle-orm";
import { girisYap, oturumuCoz } from "@/server/servisler/auth";
import { ilanOlustur, ilanGoruntule } from "@/server/servisler/ilan";
import { teklifKabulEt, teklifVer, islemiTamamla, degerlendir } from "@/server/servisler/teklif";
import * as hesap from "@/server/servisler/hesap";
import * as admin from "@/server/servisler/admin";
import { baglam, demoAktor, gelecekZaman, hataKodu, ilanGirdisi, yeniKullanici } from "../yardimci";

afterAll(havuzuKapat);

describe("şifre değiştirme", () => {
  it("mevcut şifre doğruysa değişir; diğer cihazlar çıkış yapar, bu cihaz kalır", async () => {
    const k = await yeniKullanici();
    const ikinci = await girisYap({ eposta: k.eposta, sifre: "guvenli123" }, baglam());
    const sonuc = await hesap.sifreDegistir(
      k.aktor,
      { mevcutSifre: "guvenli123", yeniSifre: "yepyeni456", yeniSifreTekrar: "yepyeni456" },
      k.token,
    );
    expect(sonuc.kapatilan).toBe(1);
    expect(await oturumuCoz(k.token)).not.toBeNull();
    expect(await oturumuCoz(ikinci.token)).toBeNull();
    await expect(girisYap({ eposta: k.eposta, sifre: "yepyeni456" }, baglam())).resolves.toHaveProperty("token");
    expect(await hataKodu(girisYap({ eposta: k.eposta, sifre: "guvenli123" }, baglam()))).toMatch(/^DOGRULAMA:/);
  });

  it("yanlış mevcut şifre, eşleşmeyen tekrar ve zayıf şifre reddedilir; 5 yanlıştan sonra kilitlenir", async () => {
    const k = await yeniKullanici();
    const yanlis = { mevcutSifre: "yanlis999", yeniSifre: "yepyeni456", yeniSifreTekrar: "yepyeni456" };
    expect(await hataKodu(hesap.sifreDegistir(k.aktor, yanlis, k.token))).toBe("DOGRULAMA: Şifre hatalı.");
    expect(
      await hataKodu(
        hesap.sifreDegistir(
          k.aktor,
          { mevcutSifre: "guvenli123", yeniSifre: "yepyeni456", yeniSifreTekrar: "x" },
          k.token,
        ),
      ),
    ).toBe("DOGRULAMA: Yeni şifreler aynı değil.");
    expect(
      await hataKodu(
        hesap.sifreDegistir(
          k.aktor,
          { mevcutSifre: "guvenli123", yeniSifre: "kisa1", yeniSifreTekrar: "kisa1" },
          k.token,
        ),
      ),
    ).toMatch(/en az 8/);
    for (let i = 0; i < 4; i++) await hataKodu(hesap.sifreDegistir(k.aktor, yanlis, k.token));
    const dogru = { mevcutSifre: "guvenli123", yeniSifre: "yepyeni456", yeniSifreTekrar: "yepyeni456" };
    expect(await hataKodu(hesap.sifreDegistir(k.aktor, dogru, k.token))).toMatch(/^HIZ_SINIRI:/);
  });
});

describe("hesap silme", () => {
  it("şifre ve onay olmadan silinmez", async () => {
    const k = await yeniKullanici();
    expect(await hataKodu(hesap.hesabiSil(k.aktor, { sifre: "guvenli123" }))).toBe(
      "DOGRULAMA: Silme işlemini onaylamak için kutuyu işaretle.",
    );
    expect(await hataKodu(hesap.hesabiSil(k.aktor, { sifre: "yanlis", onay: "evet" }))).toBe(
      "DOGRULAMA: Şifre hatalı.",
    );
  });

  it("ayarlanmış buluşması varken silinmez", async () => {
    const satici = await yeniKullanici();
    const alici = await yeniKullanici();
    const { id } = await ilanOlustur(satici.aktor, await ilanGirdisi());
    const t = await teklifVer(alici.aktor, id, { tutar: "100" });
    const nokta = await ilkSatir<{ id: number }>(sql`SELECT id FROM bulusma_noktasi WHERE universite_id = 1 LIMIT 1`);
    await teklifKabulEt(satici.aktor, t.id, { bulusmaNoktasiId: nokta!.id, bulusmaZamani: gelecekZaman() });
    expect(await hataKodu(hesap.hesabiSil(alici.aktor, { sifre: "guvenli123", onay: "evet" }))).toMatch(
      /^CAKISMA: Ayarlanmış bir buluşman var/,
    );
  });

  it("kişisel veriyi anonimleştirir, oturumları kapatır, geçmişsiz ilanları siler, geçmişi korur", async () => {
    const k = await yeniKullanici(1, "Silinecek Kişi");
    const alici = await yeniKullanici();
    const diger = await yeniKullanici();
    // 1) geçmişi olan ilan (tamamlanmış satış + değerlendirme)
    const { id: satilan } = await ilanOlustur(k.aktor, await ilanGirdisi());
    const t = await teklifVer(alici.aktor, satilan, { tutar: "100" });
    const nokta = await ilkSatir<{ id: number }>(sql`SELECT id FROM bulusma_noktasi WHERE universite_id = 1 LIMIT 1`);
    const { islemId } = await teklifKabulEt(k.aktor, t.id, {
      bulusmaNoktasiId: nokta!.id,
      bulusmaZamani: gelecekZaman(),
    });
    await islemiTamamla(alici.aktor, islemId);
    await degerlendir(alici.aktor, islemId, { puan: "5", yorum: "İyi satıcı" });
    // 2) geçmişsiz, bekleyen teklifli ilan
    const { id: aktifIlan } = await ilanOlustur(k.aktor, await ilanGirdisi());
    await teklifVer(diger.aktor, aktifIlan, { tutar: "90" });
    // 3) silinecek kişinin başkasına verdiği bekleyen teklif
    const { id: baskasininIlani } = await ilanOlustur(diger.aktor, await ilanGirdisi());
    const benimTeklifim = await teklifVer(k.aktor, baskasininIlani, { tutar: "80" });

    await hesap.hesabiSil(k.aktor, { sifre: "guvenli123", onay: "evet" });

    const satir = await ilkSatir<{ ad_soyad: string; eposta: string; aktif_mi: boolean; silinme_tarihi: Date | null }>(
      sql`SELECT ad_soyad, eposta, aktif_mi, silinme_tarihi FROM kullanici WHERE id = ${k.aktor.id}`,
    );
    expect(satir).toMatchObject({ ad_soyad: "Silinmiş Kullanıcı", aktif_mi: false });
    expect(satir!.eposta).not.toBe(k.eposta);
    expect(satir!.silinme_tarihi).not.toBeNull();
    expect(await oturumuCoz(k.token)).toBeNull();
    expect(await hataKodu(girisYap({ eposta: k.eposta, sifre: "guvenli123" }, baglam()))).toBe(
      "DOGRULAMA: E-posta veya şifre hatalı.",
    );
    // geçmişsiz ilan silindi; geçmişli satış kaydı ve değerlendirme duruyor
    expect(await ilkSatir(sql`SELECT 1 FROM ilan WHERE id = ${aktifIlan}`)).toBeNull();
    expect((await ilkSatir<{ durum: string }>(sql`SELECT durum FROM ilan WHERE id = ${satilan}`))?.durum).toBe(
      "satildi",
    );
    expect(await ilkSatir(sql`SELECT 1 FROM degerlendirme WHERE islem_id = ${islemId}`)).not.toBeNull();
    expect(
      (await ilkSatir<{ durum: string }>(sql`SELECT durum FROM teklif WHERE id = ${benimTeklifim.id}`))?.durum,
    ).toBe("geri_cekildi");
    // profil artık yok; aynı e-postayla yeniden kayıt olunabilir
    expect(await hataKodu(hesap.profilGoruntule(null, k.aktor.id))).toBe("BULUNAMADI: Kullanıcı bulunamadı.");
  });
});

describe("engelleme ve şikâyet", () => {
  it("engellenen kullanıcının ilanları profilde gizlenir; engel kaldırılabilir; kendini engelleyemezsin", async () => {
    const a = await yeniKullanici();
    const b = await yeniKullanici();
    await ilanOlustur(b.aktor, await ilanGirdisi());
    expect((await hesap.profilGoruntule(a.aktor, b.aktor.id)).ilanlar).toHaveLength(1);
    await hesap.kullaniciyiEngelle(a.aktor, b.aktor.id);
    await hesap.kullaniciyiEngelle(a.aktor, b.aktor.id); // tekrar: hata değil
    const p = await hesap.profilGoruntule(a.aktor, b.aktor.id);
    expect(p.engel.benEngelledim).toBe(true);
    expect(p.ilanlar).toHaveLength(0);
    expect((await hesap.engellediklerim(a.aktor)).map((x) => x.id)).toEqual([b.aktor.id]);
    await hesap.engeliKaldir(a.aktor, b.aktor.id);
    expect(await hesap.engellediklerim(a.aktor)).toHaveLength(0);
    expect(await hataKodu(hesap.kullaniciyiEngelle(a.aktor, a.aktor.id))).toBe("DOGRULAMA: Kendini engelleyemezsin.");
  });

  it("ilan ve kullanıcı şikâyet edilebilir; aynı hedef ikinci kez açıkken şikâyet edilemez; kendi ilanı olmaz", async () => {
    const a = await yeniKullanici();
    const b = await yeniKullanici();
    const { id } = await ilanOlustur(b.aktor, await ilanGirdisi());
    await hesap.sikayetEt(a.aktor, { ilanId: id }, { sebep: "dolandiricilik", aciklama: "Ön ödeme istedi" });
    expect(await hataKodu(hesap.sikayetEt(a.aktor, { ilanId: id }, { sebep: "diger" }))).toBe(
      "CAKISMA: Bunu zaten şikâyet ettin; inceleme sürüyor.",
    );
    await hesap.sikayetEt(a.aktor, { kullaniciId: b.aktor.id }, { sebep: "taciz" });
    expect(await hataKodu(hesap.sikayetEt(b.aktor, { ilanId: id }, { sebep: "diger" }))).toBe(
      "CAKISMA: Kendini veya kendi ilanını şikâyet edemezsin",
    );
    expect(await hataKodu(hesap.sikayetEt(a.aktor, { ilanId: 999999 }, { sebep: "diger" }))).toBe(
      "BULUNAMADI: Şikâyet edilecek kayıt bulunamadı.",
    );
    expect(await hataKodu(hesap.sikayetEt(a.aktor, { ilanId: id }, { sebep: "reklam" }))).toBe(
      "DOGRULAMA: Bir sebep seç.",
    );
  });
});

describe("yönetici", () => {
  it("öğrenci yönetici işlemi yapamaz", async () => {
    const k = await yeniKullanici();
    expect(await hataKodu(admin.ozet(k.aktor))).toMatch(/^YETKI_YOK:/);
    expect(await hataKodu(admin.kullaniciAktifligi(k.aktor, 2, false))).toMatch(/^YETKI_YOK:/);
    expect(await hataKodu(admin.sikayetler(null, "acik"))).toMatch(/^OTURUM_YOK:/);
  });

  it("askıya alma tüm oturumları siler; yöneticiler askıya alınamaz; tekrar aktifleştirilebilir", async () => {
    const yonetici = await demoAktor("admin@siirt.edu.tr");
    const k = await yeniKullanici();
    await admin.kullaniciAktifligi(yonetici, k.aktor.id, false);
    expect(await oturumuCoz(k.token)).toBeNull();
    expect(await hataKodu(girisYap({ eposta: k.eposta, sifre: "guvenli123" }, baglam()))).toMatch(/askıya alınmış/);
    await admin.kullaniciAktifligi(yonetici, k.aktor.id, true);
    await expect(girisYap({ eposta: k.eposta, sifre: "guvenli123" }, baglam())).resolves.toHaveProperty("token");
    expect(await hataKodu(admin.kullaniciAktifligi(yonetici, yonetici.id, false))).toMatch(/^CAKISMA:/);
  });

  it("şikâyet üzerine ilan engellenir ve aynı ilanın tüm açık şikâyetleri kapanır", async () => {
    const yonetici = await demoAktor("admin@siirt.edu.tr");
    const satici = await yeniKullanici();
    const s1 = await yeniKullanici();
    const s2 = await yeniKullanici();
    const { id } = await ilanOlustur(satici.aktor, await ilanGirdisi({ baslik: "Şüpheli ilan" }));
    await hesap.sikayetEt(s1.aktor, { ilanId: id }, { sebep: "yaniltici" });
    await hesap.sikayetEt(s2.aktor, { ilanId: id }, { sebep: "dolandiricilik" });
    const kuyruk = await admin.sikayetler(yonetici, "acik");
    const ilk = kuyruk.find((s) => s.ilan_id === id)!;
    expect(ilk.ayni_hedefe_acik).toBe(2);
    await admin.sikayetiSonuclandir(yonetici, ilk.id, "ilani_engelle");
    expect((await ilanGoruntule(yonetici, id)).ilan.durum).toBe("engellendi");
    expect((await admin.sikayetler(yonetici, "acik")).some((s) => s.ilan_id === id)).toBe(false);
    expect(await hataKodu(admin.sikayetiSonuclandir(yonetici, ilk.id, "reddet"))).toMatch(/zaten sonuçlandırılmış/);
  });

  it("kullanıcı şikâyetinde askıya alma oturumları kapatır", async () => {
    const yonetici = await demoAktor("admin@siirt.edu.tr");
    const hedef = await yeniKullanici();
    const eden = await yeniKullanici();
    await hesap.sikayetEt(eden.aktor, { kullaniciId: hedef.aktor.id }, { sebep: "taciz" });
    const s = (await admin.sikayetler(yonetici, "acik")).find((x) => x.hedef_kullanici_id === hedef.aktor.id)!;
    await admin.sikayetiSonuclandir(yonetici, s.id, "kullaniciyi_askiya_al");
    expect(await oturumuCoz(hedef.token)).toBeNull();
  });

  it("katalog: üniversite, kategori, buluşma noktası eklenir/güncellenir/silinir; ilişkili kayıt silinemez", async () => {
    const y = await demoAktor("admin@siirt.edu.tr");
    await admin.universiteKaydet(y, null, {
      ad: "Deneme Teknik Üniversitesi",
      sehir: "Test",
      epostaAlanAdi: "deneme.edu.tr",
    });
    const uni = (await admin.universiteler(y)).find((u) => u.eposta_alan_adi === "deneme.edu.tr")!;
    expect(
      await hataKodu(admin.universiteKaydet(y, null, { ad: "X Üni", sehir: "Xyz", epostaAlanAdi: "gmail.com" })),
    ).toBe("DOGRULAMA: Alan adı ör. siirt.edu.tr biçiminde olmalı.");
    expect(
      await hataKodu(
        admin.universiteKaydet(y, 1, { ad: "Siirt Üniversitesi", sehir: "Siirt", epostaAlanAdi: "baska.edu.tr" }),
      ),
    ).toMatch(/alan adı değiştirilemez/);
    expect(await hataKodu(admin.universiteSil(y, 1))).toBe("CAKISMA: Bu üniversitenin kullanıcıları var; silinemez.");

    await admin.bulusmaNoktasiEkle(y, { universiteId: String(uni.id), ad: "Ana kapı", aciklama: "" });
    const nokta = (await admin.bulusmaNoktalari(y)).find((n) => n.universite_id === uni.id)!;
    await admin.bulusmaNoktasiGuncelle(y, nokta.id, { ad: "Ana kapı (güvenlik)", aciklama: "Turnike önü" });
    await admin.bulusmaNoktasiSil(y, nokta.id);
    await admin.universiteSil(y, uni.id);

    await admin.kategoriEkle(y, { ad: "Deneme Ana", ustKategoriId: "" });
    const ana = (await admin.kategoriler(y)).find((k) => k.ad === "Deneme Ana")!;
    await admin.kategoriEkle(y, { ad: "Deneme Alt", ustKategoriId: String(ana.id) });
    const alt = (await admin.kategoriler(y)).find((k) => k.id === ana.id)!.altlar[0]!;
    expect(await hataKodu(admin.kategoriEkle(y, { ad: "Üçüncü seviye", ustKategoriId: String(alt.id) }))).toBe(
      "DOGRULAMA: Alt kategorinin altına kategori eklenemez.",
    );
    expect(await hataKodu(admin.kategoriSil(y, ana.id))).toBe(
      "CAKISMA: Bu kategorinin alt kategorileri var; önce onları sil.",
    );
    const dersKitabi = await ilkSatir<{ id: number }>(sql`SELECT id FROM kategori WHERE ad = 'Ders Kitabı'`);
    expect(await hataKodu(admin.kategoriSil(y, dersKitabi!.id))).toBe("CAKISMA: Bu kategoride ilanlar var; silinemez.");
    await admin.kategoriAdiDegistir(y, alt.id, "Deneme Alt 2");
    await admin.kategoriSil(y, alt.id);
    await admin.kategoriSil(y, ana.id);
  });

  it("özet: aggregate değerleri tutarlı", async () => {
    const y = await demoAktor("admin@siirt.edu.tr");
    const { genel, universiteler } = await admin.ozet(y);
    expect(genel.satistaki_ilan).toBeGreaterThan(0);
    expect(Number(genel.toplam_hacim)).toBeGreaterThan(0);
    expect(universiteler.find((u) => u.universite_adi === "Siirt Üniversitesi")?.kullanici).toBeGreaterThan(0);
  });
});
