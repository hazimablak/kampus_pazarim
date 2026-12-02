// İstemcide ve sunucuda kullanılabilen saf biçimlendirme yardımcıları (veritabanına dokunmaz).

const ZAMAN_DILIMI = "Europe/Istanbul";

const fiyatBicimi = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 14500.5 → "₺14.500,5" ; "450.00" → "₺450" */
export function fiyat(deger: number | string): string {
  return fiyatBicimi.format(Number(deger));
}

/** "14.500,50", "14500.50", "₺ 1.200" → sayı; anlaşılamazsa null (kullanıcı girişi) */
export function fiyatAyristir(girdi: string): number | null {
  let s = girdi.replace(/[₺\s]|TL/gi, "").trim();
  if (!s) return null;
  if (s.includes(",")) {
    // Türkçe biçim: nokta binlik ayırıcı, virgül ondalık
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.200" veya "14.500.000" → binlik ayırıcı
    s = s.replace(/\./g, "");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const sayi = Number(s);
  return Number.isFinite(sayi) ? sayi : null;
}

export function tarih(d: Date | string): string {
  return new Date(d).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: ZAMAN_DILIMI,
  });
}

export function tarihSaat(d: Date | string): string {
  return new Date(d).toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ZAMAN_DILIMI,
  });
}

/** "az önce", "5 dakika önce", "3 gün önce", 30 günden eskiyse tarih */
export function goreliZaman(d: Date | string, simdi: Date = new Date()): string {
  const sn = Math.round((simdi.getTime() - new Date(d).getTime()) / 1000);
  if (sn < 60) return "az önce";
  const dk = Math.floor(sn / 60);
  if (dk < 60) return `${dk} dakika önce`;
  const sa = Math.floor(dk / 60);
  if (sa < 24) return `${sa} saat önce`;
  const gun = Math.floor(sa / 24);
  if (gun === 1) return "dün";
  if (gun < 30) return `${gun} gün önce`;
  return tarih(d);
}

/** Üyelik süresi: "Kasım 2026'dan beri" */
export function uyelikTarihi(d: Date | string): string {
  const ay = new Date(d).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: ZAMAN_DILIMI });
  return `${ay} tarihinden beri üye`;
}

export const URUN_DURUMLARI = {
  sifir: "Sıfır",
  az_kullanilmis: "Az kullanılmış",
  iyi: "İyi durumda",
  yipranmis: "Yıpranmış",
} as const;
export type UrunDurumu = keyof typeof URUN_DURUMLARI;

export const ILAN_DURUMLARI = {
  aktif: "Satışta",
  rezerve: "Rezerve",
  satildi: "Satıldı",
  kaldirildi: "Yayında değil",
  engellendi: "Yönetici kaldırdı",
} as const;
export type IlanDurumu = keyof typeof ILAN_DURUMLARI;

export const TEKLIF_DURUMLARI = {
  beklemede: "Yanıt bekliyor",
  kabul_edildi: "Kabul edildi",
  reddedildi: "Reddedildi",
  geri_cekildi: "Geri çekildi",
  iptal: "İptal edildi",
} as const;
export type TeklifDurumu = keyof typeof TEKLIF_DURUMLARI;

export const ISLEM_DURUMLARI = {
  bekliyor: "Buluşma bekleniyor",
  tamamlandi: "Teslim edildi",
  iptal: "İptal edildi",
} as const;
export type IslemDurumu = keyof typeof ISLEM_DURUMLARI;

export const SIKAYET_SEBEPLERI = {
  yaniltici: "Yanıltıcı ilan / sahte fotoğraf",
  yasakli_urun: "Yasaklı ürün",
  dolandiricilik: "Dolandırıcılık şüphesi",
  taciz: "Taciz veya hakaret",
  uygunsuz_icerik: "Uygunsuz içerik",
  diger: "Diğer",
} as const;
export type SikayetSebebi = keyof typeof SIKAYET_SEBEPLERI;

/** "Ayşe Yılmaz" → "AY" (avatar için) */
export function basHarfler(ad: string): string {
  return ad
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("tr-TR"))
    .join("");
}

/** "Ayşe Yılmaz" → "Ayşe Y." (herkese açık yerlerde soyadın tamamı gösterilmez) */
export function kisaAd(ad: string): string {
  const parcalar = ad.trim().split(/\s+/);
  if (parcalar.length < 2) return parcalar[0] ?? "";
  const soyad = parcalar.at(-1)!;
  return `${parcalar.slice(0, -1).join(" ")} ${soyad[0]!.toLocaleUpperCase("tr-TR")}.`;
}
