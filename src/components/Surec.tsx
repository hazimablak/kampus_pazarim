"use client";

import { useState } from "react";
import { CalendarClock, Star } from "lucide-react";
import type { AksiyonSonucu } from "@/app/actions/sonuc";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi, metinAlaniSinifi } from "@/components/stiller";
import { butonSinifi } from "@/components/ui";

type Aksiyon = (onceki: AksiyonSonucu, fd: FormData) => Promise<AksiyonSonucu>;

/** İstanbul saatiyle "YYYY-MM-DDTHH:mm" (datetime-local alanı için) */
function yerelZaman(d: Date): string {
  return new Date(d.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 16);
}

/** Satıcı "Kabul et"e basınca buluşma noktası ve zamanı seçtiren form açılır */
export function KabulFormu({
  aksiyon,
  noktalar,
  aliciAd,
  tutar,
}: {
  aksiyon: Aksiyon;
  noktalar: { id: number; ad: string; aciklama: string | null }[];
  aliciAd: string;
  tutar: string;
}) {
  const [acik, setAcik] = useState(false);
  if (!acik) {
    return (
      <button type="button" onClick={() => setAcik(true)} className={butonSinifi("ana", "kucuk")}>
        Kabul et
      </button>
    );
  }
  const simdi = new Date();
  // Varsayılan: yarın saat 12:00
  const yarin = new Date(simdi.getTime() + 24 * 3600 * 1000);
  const varsayilan = `${yerelZaman(yarin).slice(0, 10)}T12:00`;
  return (
    <div className="mt-3 w-full rounded-xl border border-marka-200 bg-marka-50/60 p-4">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-marka-900">
        <CalendarClock className="size-4" aria-hidden /> {aliciAd} ile {tutar} için buluşma ayarla
      </p>
      <AksiyonFormu action={aksiyon} className="space-y-3">
        <Alan ad="bulusmaNoktasiId" etiket="Buluşma noktası" ipucu="Kampüste kalabalık, herkesin bildiği bir yer.">
          <select id="bulusmaNoktasiId" name="bulusmaNoktasiId" defaultValue="" required className={girdiSinifi}>
            <option value="" disabled>
              Seç…
            </option>
            {noktalar.map((n) => (
              <option key={n.id} value={n.id}>
                {n.ad}
                {n.aciklama ? ` — ${n.aciklama}` : ""}
              </option>
            ))}
          </select>
        </Alan>
        <Alan ad="bulusmaZamani" etiket="Gün ve saat">
          <input
            id="bulusmaZamani"
            name="bulusmaZamani"
            type="datetime-local"
            required
            defaultValue={varsayilan}
            min={yerelZaman(simdi)}
            max={yerelZaman(new Date(simdi.getTime() + 30 * 24 * 3600 * 1000))}
            className={girdiSinifi}
          />
        </Alan>
        <p className="text-xs text-stone-600">
          Kabul edince ilan rezerve olur ve bu ilana gelen diğer teklifler otomatik reddedilir.
        </p>
        <div className="flex gap-2">
          <GonderButonu boyut="kucuk">Kabul et ve buluşmayı ayarla</GonderButonu>
          <button type="button" onClick={() => setAcik(false)} className="px-3 text-sm text-stone-600 hover:underline">
            Vazgeç
          </button>
        </div>
      </AksiyonFormu>
    </div>
  );
}

/** 1-5 yıldız + isteğe bağlı yorum */
export function DegerlendirmeFormu({ aksiyon, kimi }: { aksiyon: Aksiyon; kimi: string }) {
  const [puan, setPuan] = useState(0);
  const [uzerinde, setUzerinde] = useState(0);
  const etiketler = ["", "Çok kötü", "Kötü", "Fena değil", "İyi", "Harika"];
  const gosterilen = uzerinde || puan;
  return (
    <AksiyonFormu action={aksiyon} className="space-y-3">
      <Alan ad="puan" etiket={`${kimi} adlı kişiyle alışverişin nasıldı?`}>
        <div className="flex items-center gap-3">
          <div role="radiogroup" aria-label="Puan" className="flex" onMouseLeave={() => setUzerinde(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer p-0.5" onMouseEnter={() => setUzerinde(n)}>
                <input
                  type="radio"
                  name="puan"
                  value={n}
                  className="peer sr-only"
                  onChange={() => setPuan(n)}
                  aria-label={`${n} yıldız — ${etiketler[n]}`}
                />
                <Star
                  className={`size-8 transition peer-focus-visible:scale-110 ${n <= gosterilen ? "fill-amber-400 text-amber-400" : "text-stone-300"}`}
                  aria-hidden
                />
              </label>
            ))}
          </div>
          <span className="text-sm text-stone-600">{etiketler[gosterilen]}</span>
        </div>
      </Alan>
      <Alan ad="yorum" etiket="Yorum (isteğe bağlı)">
        <textarea
          id="yorum"
          name="yorum"
          maxLength={500}
          rows={3}
          placeholder="Zamanında geldi mi, ürün anlatıldığı gibi miydi?"
          className={metinAlaniSinifi}
        />
      </Alan>
      <GonderButonu boyut="kucuk">Değerlendirmeyi gönder</GonderButonu>
    </AksiyonFormu>
  );
}
