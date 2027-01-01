import { Search, X } from 'lucide-react';
import { TextInput } from './ui';

/** Suchfeld mit × zum Leeren. autoFocus: gleich lostippen, wenn das Feld erst auf Wunsch erscheint. */
export function SearchField({ value, onChange, label, placeholder, autoFocus = false }) {
  return (
    <div className="relative">
      <TextInput
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoFocus={autoFocus}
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

/** Lupe, die das Suchfeld öffnet und wieder schliesst. */
export function SearchButton({ open, onClick }) {
  const Icon = open ? X : Search;
  return (
    <button
      type="button"
      aria-label={open ? 'Suche schliessen' : 'Name suchen'}
      aria-expanded={open}
      onClick={onClick}
      className="-my-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#24272D] bg-[#181A1E] text-[#DE754B] transition hover:bg-[#1D2025]"
    >
      <Icon aria-hidden="true" className="h-4.5 w-4.5" strokeWidth={2.5} />
    </button>
  );
}
