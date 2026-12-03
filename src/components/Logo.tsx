// Bedesten maskotu: mezuniyet kepi takmış, gülen fiyat etiketi. "Öğrenciden öğrenciye satış."
// Renkler sabit (marka rengi): koyu ya da açık zeminde aynı görünür; kesim kenarı beyaz.

type MaskotOzellik = { className?: string; kenar?: boolean };

/** Tam maskot: yanaklar ve püskülüyle. Büyük kullanımlar (karşılama, boş durum, afiş). */
export function Maskot({ className = "size-24", kenar = true }: MaskotOzellik) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <g transform="rotate(-12 32 34)">
        {kenar && (
          <path
            d="M18 18H50Q54 18 54 22V50Q54 54 50 54H18L7 36Z"
            fill="#fff"
            stroke="#fff"
            strokeWidth="6"
            strokeLinejoin="round"
          />
        )}
        <path
          d="M18 18H50Q54 18 54 22V50Q54 54 50 54H18L7 36Z"
          fill="#c8f53b"
          stroke="#17141f"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="16.5" cy="36" r="2.4" fill="#fff" stroke="#17141f" strokeWidth="1.8" />
        <circle cx="31" cy="33" r="2.6" fill="#17141f" />
        <circle cx="43" cy="33" r="2.6" fill="#17141f" />
        <circle cx="27.5" cy="40" r="2.2" fill="#ff4fa3" opacity=".75" />
        <circle cx="46.5" cy="40" r="2.2" fill="#ff4fa3" opacity=".75" />
        <path d="M31 40.5Q37 46.5 43 40.5" fill="none" stroke="#17141f" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 40 12)">
        <path d="M28 15V20Q38 24 48 20V15Z" fill="#17141f" stroke="#fff" strokeWidth="1.4" />
        <path d="M38 4 56 11 38 18 20 11Z" fill="#17141f" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M38 11 53 13.5V21" fill="none" stroke="#c8f53b" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="53" cy="22.4" r="1.8" fill="#c8f53b" />
      </g>
    </svg>
  );
}

/** Küçük işaret (üst menü, sekme simgesi boyutu): yanak ve püskül yok, çizgiler kalın. */
export function LogoIsareti({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <g transform="rotate(-12 32 34)">
        <path
          d="M18 18H50Q54 18 54 22V50Q54 54 50 54H18L7 36Z"
          fill="#c8f53b"
          stroke="#17141f"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="31" cy="33" r="3" fill="#17141f" />
        <circle cx="43" cy="33" r="3" fill="#17141f" />
        <path d="M31 40.5Q37 46.5 43 40.5" fill="none" stroke="#17141f" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 40 12)">
        <path d="M28 15V20Q38 24 48 20V15Z" fill="#17141f" />
        <path d="M38 4 56 11 38 18 20 11Z" fill="#17141f" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-1.5">
      <LogoIsareti />
      <span className="font-marka text-[1.45rem] leading-none font-bold tracking-tight text-murekkep">bedesten</span>
    </span>
  );
}
