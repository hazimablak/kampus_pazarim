// Form alanı sınıfları. "use client" dosyasından dışa açılan sabitler sunucu bileşeninde metin değil istemci
// referansı olur; bu yüzden sınıf adları ayrı, sıradan bir modülde.

export const girdiSinifi =
  "block h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 shadow-xs placeholder:text-stone-400 focus:border-marka-600 focus:ring-4 focus:ring-marka-600/15 focus:outline-none disabled:bg-stone-100 aria-[invalid=true]:border-red-400 sm:text-sm";

/** Çok satırlı metin alanı (h-11 yerine otomatik yükseklik) */
export const metinAlaniSinifi = girdiSinifi.replace("h-11", "min-h-28 py-2.5");
