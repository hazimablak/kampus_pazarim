import "server-only";
import { pgHatasiCevir } from "@/server/hatalar";

// Server action'ların forma döndürdüğü tek biçim
export type AksiyonSonucu = { hata?: string; alanlar?: Record<string, string>; mesaj?: string };

/** Servis hatasını forma gösterilecek biçime çevirir; beklenmeyen hatalar genel mesaja dönüşür */
export function hataSonucu(e: unknown): AksiyonSonucu {
  const h = pgHatasiCevir(e);
  return { hata: h.message, alanlar: h.alanlar };
}
