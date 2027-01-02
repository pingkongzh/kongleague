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
 * Lupe im runden Knopf öffnet die Suche, danach steht am selben Ort ein × zum Schliessen. Nur der Knopf bleibt beim
 * Scrollen unter dem Menü (68 px hoch) stehen: Die Hülle ist 0 px hoch und liegt über der Zeile, die danach kommt.
 */
export function SearchButton({ open, onClick }) {
  const Icon = open ? X : Search;
  return (
    <div className="pointer-events-none sticky top-[76px] z-20 mb-0 flex h-0 justify-end px-0.5">
      <button
        type="button"
        aria-label={open ? 'Suche schliessen' : 'Wer spielt wo'}
        aria-expanded={open}
        onClick={onClick}
        className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#24272D] bg-[#181A1E] shadow-[0_2px_12px_rgba(0,0,0,0.7)] hover:bg-[#1D2025]"
      >
        <Icon aria-hidden="true" className="h-5 w-5 text-[#DE754B]" strokeWidth={2.5} />
      </button>
    </div>
  );
}

/** „Wer spielt wo“ neben dem Knopf, scrollt mit. Öffnet dasselbe, darum liest ein Screenreader nur den Knopf vor. */
export function SearchLabel({ onClick }) {
  return (
    <button
      type="button"
      aria-hidden="true"
      tabIndex={-1}
      onClick={onClick}
      className="-my-2 mr-11 flex h-11 shrink-0 items-center pr-2.5 text-[13px] font-medium whitespace-nowrap text-[#8E95A2] hover:text-[#C9CDD3]"
    >
      Wer spielt wo
    </button>
  );
}

/**
 * Offene Suche im Tab „Ligen“: Das Feld steht anstelle des Monats, rechts daneben der Knopf (SearchButton).
 * Beides bleibt beim Scrollen stehen, zusammen mit den Filtern (PeoplePicker): Nur die Gesichter bewegen sich. Ohne autoFocus: Die Tastatur würde die Gesichter verdecken.
 */
export function SearchRow({ value, onChange }) {
  return (
    <div className="sticky top-[67px] z-10 -mx-4 -mt-[9px] mb-0 bg-[#060708] pt-[9px] pr-[70px] pb-4 pl-[18px] shadow-[0_1px_0_#060708]">
      <div className="flex h-11 min-w-0 flex-1 items-center rounded-full border border-[#24272D] bg-[#181A1E] pl-4 focus-within:border-[#DE754B]/60">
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
    </div>
  );
}
