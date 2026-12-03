import "server-only";

// Bağlantı hatasının NEDENİNİ, adresi ve şifreyi sızdırmadan anlaşılır bir cümleye çevirir.
// Kurulum sırasında (Vercel ortam değişkenleri, Neon adresi) neyin yanlış olduğunu görmek için.

type BaglantiHatasi = { code?: string; message?: string; cause?: unknown };

/** Drizzle sürücü hatasını DrizzleQueryError içine sarar: asıl hata (kodlu olan) cause zincirindedir */
function asilHata(hata: unknown): BaglantiHatasi {
  let h = (hata ?? {}) as BaglantiHatasi;
  for (let i = 0; i < 5 && !h.code && h.cause; i++) h = h.cause as BaglantiHatasi;
  return h.code ? h : ((hata ?? {}) as BaglantiHatasi);
}

export function baglantiHatasiNedeni(hata: unknown, adresTanimliMi: boolean): string {
  if (!adresTanimliMi) return "DATABASE_URL tanımlı değil (Vercel'de değişkeni ekleyip Redeploy et).";
  const h = asilHata(hata);
  const mesaj = h.message ?? "";
  switch (h.code) {
    case "ENOTFOUND":
    case "EAI_AGAIN":
      return "Sunucu adı bulunamadı: adres hatalı kopyalanmış olabilir.";
    case "ECONNREFUSED":
    case "ETIMEDOUT":
    case "ECONNRESET":
      return "Sunucuya bağlanılamadı (ağ veya sunucu kapalı).";
    case "28P01":
      return "Kullanıcı adı veya şifre hatalı.";
    case "28000":
      return "Bu kullanıcının bağlanma izni yok.";
    case "3D000":
      return "Adresteki veritabanı adı Neon'da yok.";
    case "ERR_INVALID_URL":
      return "Adres biçimi hatalı: yalnızca postgresql:// ile başlayan kısmı yapıştır (başında psql veya tırnak olmamalı).";
  }
  if (/invalid url|cannot read properties|searchParams/i.test(mesaj)) {
    return "Adres biçimi hatalı: yalnızca postgresql:// ile başlayan kısmı yapıştır (başında psql veya tırnak olmamalı).";
  }
  if (/ssl|certificate|tls/i.test(mesaj)) return "SSL hatası: DATABASE_SSL değerini ve adresteki sslmode ayarını kontrol et.";
  if (/channel.?binding|SCRAM/i.test(mesaj)) {
    return "Kimlik doğrulama (channel binding) hatası: adresin sonundaki &channel_binding=require kısmını sil.";
  }
  return "Bilinmeyen bağlantı hatası (ayrıntı Vercel → Logs bölümünde).";
}
