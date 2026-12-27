/** Gezeichnetes ✕: sitzt anders als das Schriftzeichen auf jedem Handy genau in der Mitte. */
export function CloseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 5 19 19M19 5 5 19" />
    </svg>
  );
}

/** Schliessen-Knopf für alle Fenster, immer oben rechts. */
export function CloseButton({ onClick, label = 'Schliessen', className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#202329] text-[#D1D5DB] hover:text-[#F4ECC2] ${className}`}
    >
      <CloseIcon />
    </button>
  );
}
