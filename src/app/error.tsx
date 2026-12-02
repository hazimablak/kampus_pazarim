"use client";

import { TriangleAlert } from "lucide-react";
import { BosDurum, butonSinifi } from "@/components/ui";

/** Beklenmeyen sunucu hatası: ayrıntı kullanıcıya gösterilmez (sunucu loguna yazıldı) */
export default function Hata({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-10">
      <BosDurum
        ikon={<TriangleAlert className="size-6" aria-hidden />}
        baslik="Bir şeyler ters gitti"
        aciklama="Sayfa yüklenirken beklenmeyen bir hata oluştu. Biraz sonra tekrar dene."
      >
        <button type="button" onClick={reset} className={butonSinifi("ana", "orta")}>
          Tekrar dene
        </button>
      </BosDurum>
    </div>
  );
}
