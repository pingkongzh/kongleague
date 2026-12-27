import { ChevronRight } from 'lucide-react';

export const rowClass = 'flex h-13 w-full items-center gap-2 px-3 text-left text-sm min-[360px]:gap-3 min-[360px]:px-4';

/** Rahmen um mehrere Zeilen. */
export function RowList({ children }) {
  return <div className="divide-y divide-[#24272D] rounded-xl border border-[#24272D] bg-[#0C0D10]">{children}</div>;
}

/** Zeile zum Antippen: links wofür, rechts der Stand. */
export function ListRow({ label, value, highlight = false, ...props }) {
  return (
    <button type="button" {...props} className={rowClass}>
      <span className="font-bold whitespace-nowrap text-[#F4ECC2]">{label}</span>
      <span className={`ml-auto truncate ${highlight ? 'font-bold text-[#DE754B]' : 'text-[#F3F4F6]'}`}>{value}</span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
    </button>
  );
}
