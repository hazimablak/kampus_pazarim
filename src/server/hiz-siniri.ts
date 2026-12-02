import "server-only";
import { sayacArtir, sayacOku } from "@/server/depolar/hiz-siniri";
import { UygulamaHatasi } from "@/server/hatalar";

// Hız sınırı kuralları tek yerde (PROJE_PLANI.md §7.1, §7.5, §7.9)
export const SINIRLAR = {
  girisEposta: { limit: 5, pencereSaniye: 15 * 60 }, // e-posta başına başarısız giriş
  girisIp: { limit: 20, pencereSaniye: 15 * 60 }, // IP başına tüm giriş denemeleri
  kayitIp: { limit: 5, pencereSaniye: 60 * 60 }, // IP başına kayıt
  ilan: { limit: 20, pencereSaniye: 24 * 60 * 60 }, // kullanıcı başına günlük yeni ilan
  teklif: { limit: 20, pencereSaniye: 60 * 60 }, // kullanıcı başına saatlik teklif
  sikayet: { limit: 10, pencereSaniye: 24 * 60 * 60 }, // kullanıcı başına günlük şikâyet
  yukleme: { limit: 60, pencereSaniye: 60 * 60 }, // kullanıcı başına saatlik görsel yükleme
  sifre: { limit: 5, pencereSaniye: 15 * 60 }, // şifre değiştirme/hesap silmede yanlış mevcut şifre
  kodKullanici: { limit: 5, pencereSaniye: 15 * 60 }, // kullanıcı başına gönderilen doğrulama kodu
  kodEposta: { limit: 5, pencereSaniye: 60 * 60 }, // aynı adrese gönderilen doğrulama kodu
  sifreSifirlamaIp: { limit: 20, pencereSaniye: 60 * 60 }, // IP başına şifre sıfırlama isteği
} as const;

type Sinir = { limit: number; pencereSaniye: number };

function sinirHatasi(kalanSaniye: number): UygulamaHatasi {
  const dakika = Math.max(1, Math.ceil(kalanSaniye / 60));
  const sure = dakika < 90 ? `${dakika} dakika` : `${Math.ceil(dakika / 60)} saat`;
  return new UygulamaHatasi("HIZ_SINIRI", `Çok fazla deneme. ${sure} sonra tekrar dene.`);
}

/** Bu istek de sayılır; sınır aşıldıysa HIZ_SINIRI fırlatır */
export async function sayVeKontrolEt(anahtar: string, sinir: Sinir): Promise<void> {
  const { sayac, kalan_saniye } = await sayacArtir(anahtar, sinir.pencereSaniye);
  if (sayac > sinir.limit) throw sinirHatasi(kalan_saniye);
}

/** Saymadan kontrol eder (ör. yalnızca başarısız denemelerin sayıldığı durumlar) */
export async function kontrolEt(anahtar: string, sinir: Sinir): Promise<void> {
  const { sayac, kalan_saniye } = await sayacOku(anahtar, sinir.pencereSaniye);
  if (sayac >= sinir.limit) throw sinirHatasi(kalan_saniye);
}
