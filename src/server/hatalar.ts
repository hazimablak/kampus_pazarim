import "server-only";

// Tek hata modeli (PROJE_PLANI.md §5.2). Servisler UygulamaHatasi fırlatır;
// server action'lar { hata } olarak, REST uçları ilgili HTTP durumuyla döndürür.

export type HataKodu = "DOGRULAMA" | "OTURUM_YOK" | "YETKI_YOK" | "BULUNAMADI" | "CAKISMA" | "HIZ_SINIRI" | "SUNUCU";

export const HTTP_DURUMU: Record<HataKodu, number> = {
  DOGRULAMA: 400,
  OTURUM_YOK: 401,
  YETKI_YOK: 403,
  BULUNAMADI: 404,
  CAKISMA: 409,
  HIZ_SINIRI: 429,
  SUNUCU: 500,
};

export class UygulamaHatasi extends Error {
  constructor(
    public readonly kod: HataKodu,
    mesaj: string,
    public readonly alanlar?: Record<string, string>,
  ) {
    super(mesaj);
    this.name = "UygulamaHatasi";
  }
}

type PgHatasi = { code?: string; constraint?: string; message?: string };

// Kısıt adı → kullanıcıya gösterilecek mesaj (db/migrations/0001_sema.sql'deki adlar)
const KISIT_MESAJLARI: Record<string, string> = {
  ux_kullanici_eposta: "Bu e-posta adresiyle zaten bir hesap var.",
  ux_teklif_tek_bekleyen: "Bu ilanda zaten bekleyen bir teklifin var; önce onu geri çekmelisin.",
  ux_teklif_tek_kabul: "Bu ilanda zaten kabul edilmiş bir teklif var.",
  ux_sikayet_acik: "Bunu zaten şikâyet ettin; inceleme sürüyor.",
  ux_kategori_ad: "Bu isimde bir kategori zaten var.",
  uq_bulusma_noktasi: "Bu kampüste bu isimde bir buluşma noktası zaten var.",
  uq_degerlendirme_kisi: "Bu işlemi zaten değerlendirdin.",
  uq_universite_ad: "Bu üniversite zaten kayıtlı.",
  uq_universite_alan_adi: "Bu e-posta alan adı başka bir üniversiteye ait.",
  uq_gorsel_sira: "Görsel sırası tekrar ediyor.",
  ux_kullanici_ogrenci_eposta: "Bu okul e-posta adresi başka bir hesapta kullanılıyor.",
  kullanici_engel_pkey: "Bu kullanıcıyı zaten engelledin.",
  favori_pkey: "Bu ilan zaten favorilerinde.",
  chk_engel_kendisi: "Kendini engelleyemezsin.",
  chk_kullanici_silinme: "Silinmiş bir hesap yeniden etkinleştirilemez.",
  chk_ilan_fiyat: "Fiyat negatif olamaz.",
  chk_ilan_baslik: "Başlık en az 3 karakter olmalı.",
  chk_teklif_tutar: "Teklif tutarı sıfırdan büyük olmalı.",
  chk_degerlendirme_puan: "Puan 1 ile 5 arasında olmalı.",
  chk_gorsel_sira: "Bir ilana en fazla 8 görsel eklenebilir.",
  chk_gorsel_url: "Görsel adresi geçersiz.",
  chk_kullanici_eposta: "Geçerli bir e-posta adresi gir.",
  chk_universite_alan_adi: "E-posta alan adı .edu.tr ile bitmeli.",
};

// Yabancı anahtar ihlali (silme/güncelleme engellendi) için kısıt adına göre mesaj
const FK_MESAJLARI: Record<string, string> = {
  kullanici_universite_id_fkey: "Bu üniversitenin kullanıcıları var; silinemez.",
  ilan_kategori_id_fkey: "Bu kategoride ilanlar var; silinemez.",
  kategori_ust_kategori_id_fkey: "Bu kategorinin alt kategorileri var; önce onları sil.",
  islem_teklif_id_fkey: "Bu kaydın işlem geçmişi var; silinemez. Bunun yerine yayından kaldırabilirsin.",
};

/** Bilinmeyen her şeyi UygulamaHatasi'na çevirir. Zaten UygulamaHatasi ise olduğu gibi döner. */
/**
 * Asıl PostgreSQL hatasını bulur. Drizzle sorgu hatalarını DrizzleQueryError içine sarar (cause = pg hatası);
 * ham pg hatası da doğrudan gelebilir. SQLSTATE beş karakterlik koddur.
 */
export function pgHatasi(hata: unknown): PgHatasi | null {
  let h: unknown = hata;
  for (let i = 0; i < 5 && h && typeof h === "object"; i++) {
    const kod = (h as PgHatasi).code;
    if (typeof kod === "string" && /^[0-9A-Z]{5}$/.test(kod)) return h as PgHatasi;
    h = (h as { cause?: unknown }).cause;
  }
  return null;
}

export function pgHatasiCevir(hata: unknown): UygulamaHatasi {
  if (hata instanceof UygulamaHatasi) return hata;
  const h = pgHatasi(hata) ?? ({} as PgHatasi);
  const kisit = h.constraint ?? "";

  switch (h.code) {
    case "23505": // unique_violation
      return new UygulamaHatasi("CAKISMA", KISIT_MESAJLARI[kisit] ?? "Bu kayıt zaten mevcut.");
    case "23503": // foreign_key_violation (PostgreSQL 16-17'de RESTRICT de bu kodu verir)
    case "23001": // restrict_violation (PostgreSQL 18+)
      return new UygulamaHatasi(
        "CAKISMA",
        FK_MESAJLARI[kisit] ?? "Bu kayıt başka kayıtlarla ilişkili olduğu için işlem yapılamadı.",
      );
    case "23514": // check_violation: adı olan kısıt = geçersiz veri; adsız = trigger'daki iş kuralı
      if (kisit) return new UygulamaHatasi("DOGRULAMA", KISIT_MESAJLARI[kisit] ?? "Geçersiz veri.");
      return new UygulamaHatasi("CAKISMA", h.message ?? "Bu işlem şu an yapılamaz.");
    case "42501": // insufficient_privilege (durum makinesi fonksiyonları)
      return new UygulamaHatasi("YETKI_YOK", h.message ?? "Bu işlem için yetkin yok.");
    case "P0002": // no_data_found
      return new UygulamaHatasi("BULUNAMADI", h.message ?? "Kayıt bulunamadı.");
    default:
      // Sorgu parametreleri (e-posta, şifre özeti…) loga yazılmasın: yalnızca kod ve mesaj
      console.error("Beklenmeyen hata:", h.code ?? (hata as Error)?.name, h.message ?? (hata as Error)?.message);
      return new UygulamaHatasi("SUNUCU", "Beklenmeyen bir hata oluştu. Lütfen tekrar dene.");
  }
}
