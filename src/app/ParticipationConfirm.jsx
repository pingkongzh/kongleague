import { useEffect } from 'react';
import { Button } from './ui';

/** Texte der Rückfrage. Den Platz in der Liga kann nur verlieren, wer gerade in einer spielt. */
export function confirmTexts({ target, nextMonth, inCurrentLeague }) {
  if (target === 'paused') {
    return {
      title: `Im ${nextMonth} pausieren?`,
      text:
        `Du bist ab ${nextMonth} nicht mehr dabei, bis du wieder einsteigst.` +
        (inCurrentLeague ? ' Deinen Platz in deiner letzten Liga können wir dir dann nicht garantieren.' : ''),
      emphasis: 'Bitte pausiere nur in Ausnahmefällen.',
      yes: 'Ja, pausieren',
      no: 'Weiter mitspielen',
    };
  }
  return {
    title: `Im ${nextMonth} wieder mitspielen?`,
    text: `Du bist ab ${nextMonth} wieder jeden Monat automatisch dabei.`,
    emphasis: null,
    yes: 'Ja, ich spiele mit',
    no: 'Weiter pausieren',
  };
}

/** Rückfrage vor dem Wechsel, damit ein versehentlicher Tipp nichts ändert. */
export function ParticipationConfirm({ target, nextMonth, inCurrentLeague, busy, onConfirm, onCancel }) {
  const { title, text, emphasis, yes, no } = confirmTexts({ target, nextMonth, inCurrentLeague });

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  // Hervorgehoben und oben steht immer „mitspielen“, egal in welche Richtung
  const yesButton = (
    <Button
      key="yes"
      variant={target === 'active' ? 'primary' : 'secondary'}
      className="w-full"
      disabled={busy}
      onClick={onConfirm}
    >
      {busy ? 'Speichern …' : yes}
    </Button>
  );
  const noButton = (
    <Button
      key="no"
      variant={target === 'active' ? 'secondary' : 'primary'}
      className="w-full"
      autoFocus
      disabled={busy}
      onClick={onCancel}
    >
      {no}
    </Button>
  );

  return (
    <div
      onClick={() => !busy && onCancel()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="participation-confirm-title"
        aria-describedby="participation-confirm-text"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#3A3F49] bg-[#181A1E] p-5 shadow-2xl"
      >
        <h3 id="participation-confirm-title" className="text-lg font-black text-[#F3F4F6]">
          {title}
        </h3>
        <p id="participation-confirm-text" className="mt-2 text-sm leading-relaxed text-[#C9CDD5]">
          {text}
          {emphasis && <strong className="font-bold text-[#F3F4F6]"> {emphasis}</strong>}
        </p>
        <div className="mt-4 space-y-2">{target === 'active' ? [yesButton, noButton] : [noButton, yesButton]}</div>
      </div>
    </div>
  );
}
