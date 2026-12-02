import { SearchX } from "lucide-react";
import { BosDurum, LinkButon } from "@/components/ui";

export default function Bulunamadi() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <BosDurum
        ikon={<SearchX className="size-6" aria-hidden />}
        baslik="Aradığın sayfa bulunamadı"
        aciklama="İlan satılmış, kaldırılmış ya da adres yanlış yazılmış olabilir."
      >
        <LinkButon href="/">İlanlara dön</LinkButon>
      </BosDurum>
    </div>
  );
}
