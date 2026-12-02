"use client";

import { useState } from "react";
import type { AksiyonSonucu } from "@/app/actions/sonuc";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi, metinAlaniSinifi } from "@/components/stiller";
import { GorselYukleyici } from "@/components/GorselYukleyici";
import { URUN_DURUMLARI } from "@/lib/format";

type Kategori = { id: number; ad: string; ust_kategori_id: number | null };

export type IlanFormVarsayilani = {
  baslik: string;
  aciklama: string;
  fiyat: string;
  kategoriId: number | null;
  urunDurumu: keyof typeof URUN_DURUMLARI | null;
  gorseller: string[];
};

const BOS: IlanFormVarsayilani = {
  baslik: "",
  aciklama: "",
  fiyat: "",
  kategoriId: null,
  urunDurumu: null,
  gorseller: [],
};

export function IlanFormu({
  aksiyon,
  kategoriler,
  varsayilan = BOS,
  gonderEtiketi,
}: {
  aksiyon: (onceki: AksiyonSonucu, fd: FormData) => Promise<AksiyonSonucu>;
  kategoriler: Kategori[];
  varsayilan?: IlanFormVarsayilani;
  gonderEtiketi: string;
}) {
  const [yukleniyor, setYukleniyor] = useState(false);
  const [aciklamaUzunlugu, setAciklamaUzunlugu] = useState(varsayilan.aciklama.length);
  const analar = kategoriler.filter((k) => k.ust_kategori_id === null);

  return (
    <AksiyonFormu action={aksiyon} className="space-y-6">
      <Alan ad="gorseller" etiket="Fotoğraflar" ipucu="En az 1, en fazla 8 fotoğraf. İlk fotoğraf kapak olur.">
        <GorselYukleyici baslangic={varsayilan.gorseller} onYukleniyor={setYukleniyor} />
      </Alan>

      <Alan ad="baslik" etiket="Başlık" ipucu="Ne sattığını açıkça yaz: marka, model, baskı…">
        <input
          id="baslik"
          name="baslik"
          defaultValue={varsayilan.baslik}
          maxLength={120}
          required
          placeholder="Örn. Casio FX-991EX bilimsel hesap makinesi"
          className={girdiSinifi}
        />
      </Alan>

      <div className="grid gap-6 sm:grid-cols-2">
        <Alan ad="kategoriId" etiket="Kategori">
          <select
            id="kategoriId"
            name="kategoriId"
            defaultValue={varsayilan.kategoriId ?? ""}
            required
            className={girdiSinifi}
          >
            <option value="" disabled>
              Seç…
            </option>
            {analar.map((a) => {
              const altlar = kategoriler.filter((k) => k.ust_kategori_id === a.id);
              // Alt kategorisi olmayan ana kategori ("Diğer") doğrudan seçilebilir
              return altlar.length ? (
                <optgroup key={a.id} label={a.ad}>
                  {altlar.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.ad}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <option key={a.id} value={a.id}>
                  {a.ad}
                </option>
              );
            })}
          </select>
        </Alan>
        <Alan ad="fiyat" etiket="Fiyat (₺)" ipucu="Ücretsiz vermek istiyorsan 0 yaz.">
          <div className="relative">
            <input
              id="fiyat"
              name="fiyat"
              defaultValue={varsayilan.fiyat}
              inputMode="decimal"
              required
              placeholder="450"
              className={`${girdiSinifi} pr-10`}
            />
            <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-stone-500">₺</span>
          </div>
        </Alan>
      </div>

      <Alan ad="urunDurumu" etiket="Ürünün durumu">
        <div role="radiogroup" aria-label="Ürünün durumu" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(URUN_DURUMLARI).map(([deger, etiket]) => (
            <label
              key={deger}
              className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-700 transition has-[:checked]:border-marka-600 has-[:checked]:bg-marka-50 has-[:checked]:font-medium has-[:checked]:text-marka-800 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-marka-600/15"
            >
              <input
                type="radio"
                name="urunDurumu"
                value={deger}
                defaultChecked={varsayilan.urunDurumu === deger}
                className="sr-only"
              />
              {etiket}
            </label>
          ))}
        </div>
      </Alan>

      <Alan ad="aciklama" etiket="Açıklama" ipucu={`${aciklamaUzunlugu}/3000 · Kusurlarını da yaz; güven kazandırır.`}>
        <textarea
          id="aciklama"
          name="aciklama"
          defaultValue={varsayilan.aciklama}
          maxLength={3000}
          rows={6}
          onChange={(e) => setAciklamaUzunlugu(e.target.value.length)}
          placeholder="Ne kadar kullanıldı, kutusu var mı, eksik ya da kusuru var mı?"
          className={metinAlaniSinifi}
        />
      </Alan>

      <div className="flex flex-col-reverse gap-3 border-t border-stone-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-stone-500">
          Yayınlayarak ürünün yasal olduğunu ve fotoğrafların sana ait olduğunu onaylarsın.
        </p>
        <GonderButonu boyut="buyuk" devreDisi={yukleniyor} className="sm:min-w-40">
          {yukleniyor ? "Fotoğraflar yükleniyor…" : gonderEtiketi}
        </GonderButonu>
      </div>
    </AksiyonFormu>
  );
}
