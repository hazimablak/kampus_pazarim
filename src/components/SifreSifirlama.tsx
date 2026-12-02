"use client";

import { useState } from "react";
import { sifreKoduAksiyon, sifreSifirlaAksiyon } from "@/app/actions/dogrulama";
import type { AksiyonSonucu } from "@/app/actions/sonuc";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi } from "@/components/stiller";

/** İki adım: e-posta → kod + yeni şifre. Adres ekranda tutulur, adres çubuğuna yazılmaz. */
export function SifreSifirlama() {
  const [eposta, setEposta] = useState<string | null>(null);

  if (!eposta) {
    const kodIste = async (onceki: AksiyonSonucu, fd: FormData) => {
      const s = await sifreKoduAksiyon(onceki, fd);
      if (!s.hata) setEposta(String(fd.get("eposta") ?? "").trim());
      return s;
    };
    return (
      <AksiyonFormu action={kodIste} className="space-y-4">
        <Alan ad="eposta" etiket="Kayıtlı e-posta adresin" ipucu="Doğruladıysan okul adresini de yazabilirsin.">
          <input id="eposta" name="eposta" type="email" autoComplete="email" required className={girdiSinifi} />
        </Alan>
        <GonderButonu className="w-full">Kod gönder</GonderButonu>
      </AksiyonFormu>
    );
  }

  return (
    <div>
      <p className="mb-4 rounded-xl bg-marka-50 px-3 py-2 text-sm text-marka-900">
        <strong className="break-all">{eposta}</strong> kayıtlıysa 6 haneli bir kod gönderdik. Gereksiz (spam) klasörüne
        de bak.
      </p>
      <AksiyonFormu action={sifreSifirlaAksiyon} className="space-y-4">
        <input type="hidden" name="eposta" value={eposta} />
        <Alan ad="kod" etiket="6 haneli kod">
          <input
            id="kod"
            name="kod"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            className={`${girdiSinifi} rakam text-center text-xl tracking-[0.4em]`}
          />
        </Alan>
        <Alan ad="yeniSifre" etiket="Yeni şifre" ipucu="En az 8 karakter; en az bir harf ve bir rakam.">
          <input id="yeniSifre" name="yeniSifre" type="password" autoComplete="new-password" className={girdiSinifi} />
        </Alan>
        <Alan ad="yeniSifreTekrar" etiket="Yeni şifre (tekrar)">
          <input
            id="yeniSifreTekrar"
            name="yeniSifreTekrar"
            type="password"
            autoComplete="new-password"
            className={girdiSinifi}
          />
        </Alan>
        <GonderButonu className="w-full">Şifremi değiştir ve giriş yap</GonderButonu>
      </AksiyonFormu>
      <button
        type="button"
        onClick={() => setEposta(null)}
        className="mt-4 w-full text-center text-sm text-stone-600 hover:underline"
      >
        Farklı adres yaz ya da yeni kod iste
      </button>
    </div>
  );
}
