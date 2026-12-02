"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import type { AksiyonSonucu } from "@/app/actions/sonuc";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi, metinAlaniSinifi } from "@/components/stiller";
import { SIKAYET_SEBEPLERI } from "@/lib/format";

/** "Şikâyet et" bağlantısı; tıklanınca yerinde açılan kısa form */
export function SikayetFormu({
  aksiyon,
  hedef,
}: {
  aksiyon: (onceki: AksiyonSonucu, fd: FormData) => Promise<AksiyonSonucu>;
  hedef: "ilan" | "kullanici";
}) {
  const [acik, setAcik] = useState(false);
  if (!acik) {
    return (
      <button
        type="button"
        onClick={() => setAcik(true)}
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-red-700"
      >
        <Flag className="size-4" aria-hidden />
        {hedef === "ilan" ? "İlanı şikâyet et" : "Kullanıcıyı şikâyet et"}
      </button>
    );
  }
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-stone-900">
        {hedef === "ilan" ? "Bu ilanda ne sorun var?" : "Bu kullanıcıyla ilgili ne sorun var?"}
      </p>
      <AksiyonFormu action={aksiyon} className="space-y-3">
        <Alan ad="sebep" etiket="Sebep">
          <select id="sebep" name="sebep" defaultValue="" required className={girdiSinifi}>
            <option value="" disabled>
              Seç…
            </option>
            {Object.entries(SIKAYET_SEBEPLERI).map(([d, e]) => (
              <option key={d} value={d}>
                {e}
              </option>
            ))}
          </select>
        </Alan>
        <Alan ad="aciklama" etiket="Açıklama (isteğe bağlı)">
          <textarea id="aciklama" name="aciklama" maxLength={500} rows={3} className={metinAlaniSinifi} />
        </Alan>
        <div className="flex gap-2">
          <GonderButonu tur="tehlike" boyut="kucuk">
            Şikâyeti gönder
          </GonderButonu>
          <button type="button" onClick={() => setAcik(false)} className="px-3 text-sm text-stone-600 hover:underline">
            Vazgeç
          </button>
        </div>
      </AksiyonFormu>
    </div>
  );
}
