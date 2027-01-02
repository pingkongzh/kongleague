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

const ROUND =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#24272D] bg-[#181A1E] hover:bg-[#1D2025]';

/**
 * Lupe im runden Knopf öffnet die Suche. Nur der Knopf bleibt beim Scrollen unter dem Menü (68 px hoch) stehen: Die
 * Hülle ist 0 px hoch und liegt über der Zeile, die danach kommt.
 */
export function SearchButton({ onClick }) {
  return (
    <div className="pointer-events-none sticky top-[76px] z-20 mb-0 flex h-0 justify-end px-0.5">
      <button
        type="button"
        aria-label="Wer spielt wo"
        onClick={onClick}
        className={`pointer-events-auto shadow-[0_2px_12px_rgba(0,0,0,0.7)] ${ROUND}`}
      >
        <Search aria-hidden="true" className="h-5 w-5 text-[#DE754B]" strokeWidth={2.5} />
      </button>
    </div>
  );
}

/** Fassung „Lupe neben dem Menü“: in jedem Tab da, öffnet und schliesst die Suche am selben Ort. */
export function SearchMenuButton({ open, onClick }) {
  const Icon = open ? X : Search;
  return (
    <button
      type="button"
      aria-label={open ? 'Suche schliessen' : 'Wer spielt wo'}
      aria-expanded={open}
      onClick={onClick}
      className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-[#14161A] ring-1 ring-[#24272D] hover:bg-[#1D2025] max-[359px]:w-11"
    >
      <Icon aria-hidden="true" className="h-5 w-5 text-[#DE754B]" strokeWidth={2.5} />
    </button>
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
 * Offene Suche im Tab „Ligen“: Feld und × stehen im Kopf der App anstelle von Kong und Foto. Wischen verschiebt hier
 * nichts (touch-none), auch nicht bei offener Tastatur. Ohne autoFocus: Die Tastatur würde die Gesichter verdecken.
 */
export function SearchRow({ value, onChange, onClose }) {
  return (
    <header className="shrink-0 touch-none bg-[#060708]">
      <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2">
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
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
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
        {onClose && (
          <button type="button" aria-label="Suche schliessen" onClick={onClose} className={ROUND}>
            <X aria-hidden="true" className="h-5 w-5 text-[#DE754B]" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </header>
  );
}

/** Alles unter Suchfeld und Menü. Nur dieser Bereich scrollt; 1 px höher als der Platz, damit ihn ein Wischen immer trifft. */
export function SearchScroller({ box, children }) {
  return (
    <div ref={box} className="-mx-4 min-h-0 flex-1 overflow-y-auto overscroll-none px-4">
      <div className="min-h-[calc(100%+1px)] space-y-4 pb-8">{children}</div>
    </div>
  );
}
