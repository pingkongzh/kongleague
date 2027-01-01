/** Reihe mit Niveaus zum Eingrenzen, in der Suche und bei den Resultaten. filters: siehe levelFilters. */
export function LevelFilter({ filters, level, onChange, className = '' }) {
  return (
    <div role="group" aria-label="Niveau" className={`flex gap-1.5 max-[359px]:gap-1 ${className}`}>
      {filters.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-pressed={level === f.id}
          onClick={() => onChange(f.id)}
          className={`h-10 flex-auto rounded-full px-2 text-[13px] font-bold whitespace-nowrap max-[359px]:px-1.5 max-[359px]:text-xs ${
            level === f.id ? 'bg-[#F4ECC2] text-[#060708]' : 'bg-[#252830] text-[#C9CDD3]'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
