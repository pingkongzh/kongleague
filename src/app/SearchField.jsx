import { Search, X } from 'lucide-react';
import { TextInput } from './ui';

/** Suchfeld mit × zum Leeren. */
export function SearchField({ value, onChange, label, placeholder }) {
  return (
    <div className="relative">
      <TextInput
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        aria-label={label}
        placeholder={placeholder}
        className="pr-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Suche löschen"
          className="absolute inset-y-0 right-0 w-11 text-lg font-black text-[#8E95A2] hover:text-[#F4ECC2]"
        >
          ×
        </button>
      )}
    </div>
  );
}

/**
 * „Wer spielt wo“ (label) mit Lupe im runden Knopf öffnet die Suche. Danach steht am selben Ort ein × zum Schliessen, so
 * springt nichts.
 */
export function SearchButton({ open, onClick, label = 'Wer spielt wo' }) {
  const Icon = open ? X : Search;
  return (
    <button
      type="button"
      aria-label={open ? 'Suche schliessen' : undefined}
      aria-expanded={open}
      onClick={onClick}
      className="group -my-2 flex shrink-0 items-center gap-2.5 rounded-full text-[13px] font-medium whitespace-nowrap text-[#8E95A2] hover:text-[#C9CDD3]"
    >
      {!open && label}
      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#24272D] bg-[#181A1E] group-hover:bg-[#1D2025]">
        <Icon aria-hidden="true" className="h-5 w-5 text-[#DE754B]" strokeWidth={2.5} />
      </span>
    </button>
  );
}
