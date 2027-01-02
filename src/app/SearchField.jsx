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

/** „Wer spielt wo?“ mit Lupe, fein umrandet, öffnet die Suche, danach schliesst sie ein ×. */
export function SearchButton({ open, onClick }) {
  return (
    <button
      type="button"
      aria-label={open ? 'Suche schliessen' : undefined}
      aria-expanded={open}
      onClick={onClick}
      className={`-my-2 flex h-11 shrink-0 items-center justify-center rounded-full ${
        open ? 'w-11 border border-[#24272D] bg-[#181A1E]' : 'text-[#F4ECC2] hover:text-white'
      }`}
    >
      {open ? (
        <X aria-hidden="true" className="h-4.5 w-4.5 text-[#DE754B]" strokeWidth={2.5} />
      ) : (
        // Die Linie ist niedriger als die Fläche zum Antippen
        <span className="flex h-8.5 items-center gap-1.5 rounded-full border border-[#3A3F49] px-3 text-[13px] font-bold whitespace-nowrap">
          Wer spielt wo?
          <Search aria-hidden="true" className="h-4 w-4 text-[#DE754B]" strokeWidth={2.5} />
        </span>
      )}
    </button>
  );
}
