import { useEffect } from 'react';
import { Button } from './ui';

/**
 * Kurze Rückfrage. Der erste Knopf ist hervorgehoben und ändert nichts, damit ein
 * versehentlicher Tipp folgenlos bleibt.
 */
export function ConfirmDialog({ title, children, stayLabel, confirmLabel, busy = false, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  return (
    <div
      onClick={() => !busy && onCancel()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-text"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#3A3F49] bg-[#181A1E] p-5 shadow-2xl"
      >
        <h3 id="confirm-dialog-title" className="text-lg font-black text-[#F3F4F6]">
          {title}
        </h3>
        <div id="confirm-dialog-text" className="mt-2 space-y-2 text-sm leading-relaxed text-[#C9CDD5]">
          {children}
        </div>
        <div className="mt-4 space-y-2">
          <Button className="w-full" autoFocus disabled={busy} onClick={onCancel}>
            {stayLabel}
          </Button>
          <Button variant="secondary" className="w-full" disabled={busy} onClick={onConfirm}>
            {busy ? 'Speichern …' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
