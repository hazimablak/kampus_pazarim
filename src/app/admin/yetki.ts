import "server-only";
import { notFound } from "next/navigation";
import { aktor, girisZorunlu } from "@/server/auth/istek";
import type { GirisliAktor } from "@/server/auth/yetki";

/** Her admin sayfasının ilk satırı: düzen (layout) ile sayfa aynı anda çalıştığı için sayfa da kendini korur */
export async function adminSayfasi(yol: string): Promise<GirisliAktor> {
  const k = await girisZorunlu(yol);
  if (k.rol !== "admin") notFound();
  return (await aktor())!;
}
