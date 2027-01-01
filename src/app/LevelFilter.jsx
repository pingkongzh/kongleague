/**
 * Niveaus und die eigene Liga zum Eingrenzen, in der Suche und bei den Resultaten. filters: siehe levelFilters. Leere sind
 * ausgegraut. Alles auf einer Zeile: Auf schmalen Handys steht „Niveau“ statt „Mein Niveau“, und reicht es mit einer breiteren Schrift trotzdem nicht, lässt
 * sich die Zeile wischen.
 */
export function LevelFilter({ filters, level, onChange, className = '' }) {
  return (
    <div role="group" aria-label="Filter" className={`flex gap-1 overflow-x-auto ${className}`}>
      {filters.map((f) => {
        const [, prefix = '', label = f.label] = f.label.match(/^(Mein )(.+)$/) ?? [];
        return (
          <button
            key={f.id}
            type="button"
            aria-pressed={level === f.id}
            aria-label={f.label}
            disabled={f.empty}
            onClick={() => onChange(f.id)}
            className={`h-10 flex-auto rounded-full px-1.5 text-xs font-bold whitespace-nowrap min-[410px]:text-[13px] ${
              level === f.id ? 'bg-[#F4ECC2] text-[#060708]' : 'bg-[#252830] text-[#C9CDD3] disabled:opacity-35'
            }`}
          >
            {prefix && <span className="max-[359px]:hidden">{prefix}</span>}
            {label}
          </button>
        );
      })}
    </div>
  );
}
