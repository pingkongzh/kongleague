import { CloseButton } from '../components/CloseButton';

/** Fenster mit Titel und langer Liste, wie es die Zeilen im Admin-Tab öffnen. */
export function ListDialog({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#24272D] bg-[#181A1E]"
      >
        <div className="sticky top-0 flex items-center justify-between bg-[#181A1E] p-4">
          <h2 className="text-xs font-black tracking-wide text-[#DE754B] uppercase">{title}</h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className="space-y-4 px-4 pb-4">{children}</div>
      </div>
    </div>
  );
}
