import { notFound } from "next/navigation";
import { girisZorunlu } from "@/server/auth/istek";
import { SekmeMenusu } from "@/components/SekmeMenusu";

const SEKMELER = [
  { href: "/admin", ad: "Özet", tam: true },
  { href: "/admin/sikayetler", ad: "Şikâyetler" },
  { href: "/admin/kullanicilar", ad: "Kullanıcılar" },
  { href: "/admin/katalog", ad: "Üniversite, kategori, nokta" },
];

export const metadata = { title: { default: "Yönetim", template: "%s · Yönetim · Kampüs Pazarım" } };

/** Öğrenci /admin'e girerse sayfa yokmuş gibi davranılır; asıl yetki kontrolü servislerde (adminGerekli) */
export default async function AdminDuzeni({ children }: { children: React.ReactNode }) {
  const k = await girisZorunlu("/admin");
  if (k.rol !== "admin") notFound();
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide text-marka-700 uppercase">Yönetim paneli</p>
      <SekmeMenusu sekmeler={SEKMELER} etiket="Yönetim" />
      {children}
    </div>
  );
}
