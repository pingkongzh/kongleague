import { Search, X } from 'lucide-react';
import { TextInput } from './ui';

/** Suchfeld mit × zum Leeren, für Admins. */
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
 * „Wer spielt wo“ mit Lupe im runden Knopf öffnet die Suche. Danach steht am selben Ort ein × zum Schliessen, so
 * springt nichts.
 */
export function SearchButton({ open, onClick }) {
  const Icon = open ? X : Search;
  return (
    <button
      type="button"
      aria-label={open ? 'Suche schliessen' : undefined}
      aria-expanded={open}
      onClick={onClick}
      className="group -my-2 flex shrink-0 items-center gap-2.5 rounded-full text-[13px] font-medium whitespace-nowrap text-[#8E95A2] hover:text-[#C9CDD3]"
    >
      {!open && 'Wer spielt wo'}
      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#24272D] bg-[#181A1E] group-hover:bg-[#1D2025]">
        <Icon aria-hidden="true" className="h-5 w-5 text-[#DE754B]" strokeWidth={2.5} />
      </span>
    </button>
  );
}

/**
 * Offene Suche im Tab „Ligen“: Das Feld steht anstelle des Monats, das × zum Schliessen genau dort, wo vorher die Lupe
 * war. Ohne autoFocus: Die Tastatur würde die Gesichter verdecken.
 */
export function SearchRow({ value, onChange, onClose }) {
  return (
    <div className="flex items-center gap-2 px-0.5 pt-1.5 pb-1.5">
      <div className="-my-1.5 flex h-11 min-w-0 flex-1 items-center rounded-full border border-[#24272D] bg-[#181A1E] pl-4 focus-within:border-[#DE754B]/60">
        <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          aria-label="Nickname suchen"
          placeholder="Nickname suchen"
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-base font-medium text-[#F3F4F6] outline-none placeholder:text-[#8E95A2]"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Eingabe löschen"
            className="group flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2B2F37] text-[#C9CDD3] group-hover:text-[#F4ECC2]">
              <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
          </button>
        )}
      </div>
      <SearchButton open onClick={onClose} />
    </div>
  );
}
