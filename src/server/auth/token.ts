import "server-only";
import { createHash, randomBytes } from "node:crypto";

// Oturum token'ı çerezde düz, veritabanında yalnızca SHA-256 özeti olarak durur:
// veritabanı sızsa bile oradaki değerlerle oturum açılamaz.

export const OTURUM_CEREZI = "oturum";
export const OTURUM_SURESI_GUN = 30;
/** Süresinin bitmesine bu kadar gün kalmış bir oturum kullanılınca 30 gün uzatılır */
export const UZATMA_ESIGI_GUN = 7;

export function yeniToken(): string {
  return randomBytes(32).toString("base64url");
}

export function tokenOzeti(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
