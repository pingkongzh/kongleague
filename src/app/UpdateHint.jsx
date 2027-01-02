import { reloadForUpdate, useAppUpdate } from './appUpdate';
import { CloseIcon } from '../components/CloseButton';

/** Kleiner Hinweis auf eine neue App-Version. Oben, wenn unten gerade ein Fenster offen ist. */
export function UpdateHint() {
  const { available, held, dismiss } = useAppUpdate();
  if (!available) return null;
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-3 ${
        held ? 'top-[calc(env(safe-area-inset-top)+0.5rem)]' : 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]'
      }`}
    >
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-[#DE754B]/60 bg-[#291711] py-2 pr-2 pl-3.5 shadow-2xl"
      >
        <div className="min-w-0 flex-1">
          <div className="text-sm font-black text-[#F4ECC2]">Neue Version der App</div>
          <div className="text-[11px] text-[#E5E7EB]">
            {held ? 'Erst speichern, dann tippen.' : 'Dauert nur einen Moment.'}
          </div>
        </div>
        <button
          type="button"
          onClick={reloadForUpdate}
          className="shrink-0 rounded-xl bg-[#DE754B] px-3 py-2 text-xs font-black text-[#060708] hover:bg-[#E8875F]"
        >
          Aktualisieren
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Später aktualisieren"
          className="shrink-0 px-2 py-2 text-sm font-bold text-[#8E95A2]"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
