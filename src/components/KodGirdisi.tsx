"use client";

import { useState } from "react";
import { girdiSinifi } from "@/components/stiller";

/**
 * 6 haneli doğrulama kodu kutusu.
 * - Yalnızca rakam kabul eder; yapıştırılan "123 456" ya da "Kod: 123456" metninden rakamları alır.
 * - Tarayıcı bu kutuyu kullanıcı adı sanıp kayıtlı e-postayı önermesin diye: ad "kod" değil,
 *   autocomplete "one-time-code", parola yöneticileri için yok sayma işaretleri.
 */
export function KodGirdisi({ id, ortala = false }: { id: string; ortala?: boolean }) {
  const [deger, setDeger] = useState("");
  return (
    <input
      id={id}
      name="kod"
      type="text"
      inputMode="numeric"
      pattern="[0-9]{6}"
      autoComplete="one-time-code"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      data-1p-ignore
      data-lpignore="true"
      data-form-type="other"
      maxLength={6}
      placeholder="••••••"
      value={deger}
      onChange={(e) => setDeger(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className={`${girdiSinifi} rakam text-center text-xl tracking-[0.4em] ${ortala ? "" : "max-w-48"}`}
    />
  );
}
