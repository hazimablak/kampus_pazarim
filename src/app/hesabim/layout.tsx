import { girisZorunlu } from "@/server/auth/istek";
import { SekmeMenusu } from "@/components/SekmeMenusu";

const SEKMELER = [
  { href: "/hesabim", ad: "Genel bakış", tam: true },
  { href: "/hesabim/ilanlar", ad: "İlanlarım" },
  { href: "/hesabim/teklifler", ad: "Teklifler" },
  { href: "/hesabim/alim-satim", ad: "Alım-satımlarım" },
  { href: "/hesabim/favoriler", ad: "Favorilerim" },
  { href: "/hesabim/ayarlar", ad: "Ayarlar" },
];

export default async function HesabimDuzeni({ children }: { children: React.ReactNode }) {
  await girisZorunlu("/hesabim");
  return (
    <div>
      <SekmeMenusu sekmeler={SEKMELER} etiket="Hesabım" />
      {children}
    </div>
  );
}
