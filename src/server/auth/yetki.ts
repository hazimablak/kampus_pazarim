import "server-only";
import { UygulamaHatasi } from "@/server/hatalar";

// Aktör: isteği yapan kullanıcı (null = misafir). Her servis fonksiyonu ilk parametre olarak alır (PROJE_PLANI.md §5.4).
export type Rol = "ogrenci" | "admin";
export type Aktor = { id: number; rol: Rol; universiteId: number } | null;
export type GirisliAktor = NonNullable<Aktor>;

export function aktorGerekli(aktor: Aktor): GirisliAktor {
  if (!aktor) throw new UygulamaHatasi("OTURUM_YOK", "Bu işlem için giriş yapmalısın.");
  return aktor;
}

export function adminGerekli(aktor: Aktor): GirisliAktor {
  const a = aktorGerekli(aktor);
  if (a.rol !== "admin") throw new UygulamaHatasi("YETKI_YOK", "Bu işlem yalnızca yöneticiler içindir.");
  return a;
}
