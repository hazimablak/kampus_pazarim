/** Marka işareti: kampüs çatısı altında etiket. Tek renkli, her boyutta okunur. */
export function LogoIsareti({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-marka-700" />
      <path
        d="M7 13.5 16 7l9 6.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 15.5h7.2c.5 0 1 .2 1.4.6l3.6 3.6a1.4 1.4 0 0 1 0 2l-3.6 3.6c-.4.4-.9.6-1.4.6h-7.2a1 1 0 0 1-1-1v-8.4a1 1 0 0 1 1-1Z"
        fill="#fff"
      />
      <circle cx="13.3" cy="20.7" r="1.5" className="fill-marka-700" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoIsareti />
      <span className="text-[1.05rem] font-bold tracking-tight text-stone-900">
        Kampüs<span className="text-marka-700">Pazarım</span>
      </span>
    </span>
  );
}
