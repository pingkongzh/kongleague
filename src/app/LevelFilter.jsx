/**
 * Niveaus und die eigene Liga zum Eingrenzen, in der Suche und bei den Resultaten. filters: siehe levelFilters. Mit
 * „Meine Liga“ wird es für eine Zeile zu eng, dann stehen die einzelnen Niveaus darunter.
 */
export function LevelFilter({ filters, level, onChange, className = '' }) {
  const rows = filters.some((f) => f.id === 'group')
    ? [filters.filter((f) => f.own), filters.filter((f) => !f.own)].filter((row) => row.length > 0)
    : [filters];
  return (
    <div role="group" aria-label="Filter" className={`space-y-1.5 ${className}`}>
      {rows.map((row) => (
        <div key={row[0].id} className="flex gap-1.5 max-[359px]:gap-1">
          {row.map((f) => (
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
      ))}
    </div>
  );
}
