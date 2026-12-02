import "server-only";
import bcrypt from "bcryptjs";

// bcrypt: tuzlu (salted) ve bilerek yavaş hash. 10 tur, seed'deki pgcrypto hash'leriyle aynı biçim ($2a$10$…).
const TUR = 10;

export function sifreHashle(sifre: string): Promise<string> {
  return bcrypt.hash(sifre, TUR);
}

let sahteHash: string | undefined;

/**
 * Kullanıcı yoksa da gerçek bir bcrypt karşılaştırması yapılır.
 * Böylece yanıt süresinden e-postanın kayıtlı olup olmadığı anlaşılamaz (zamanlama saldırısı).
 */
export async function sifreDogrula(sifre: string, hash: string | null): Promise<boolean> {
  sahteHash ??= await bcrypt.hash("zamanlama-saldirisina-karsi", TUR);
  const sonuc = await bcrypt.compare(sifre, hash ?? sahteHash);
  return hash !== null && sonuc;
}
