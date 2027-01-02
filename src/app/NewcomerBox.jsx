import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';
import { countdownText, timeUntil } from '../backend/monthStart';
import { formatDay } from './MonthPreview';
import { nameLink } from './nameLink';
import { shortLevel } from './shortLevel';

/** So viele Leute stehen zuerst da, der Rest kommt auf Wunsch dazu. */
const FIRST_PEOPLE = 4;

/** Erster Tag des Monats nach einem Liga-Monat: '2027-12-01' → '2028-01-01'. */
export function followingMonth(month) {
  const [year, m] = month.split('-').map(Number);
  return m === 12 ? `${year + 1}-01-01` : `${year}-${String(m + 1).padStart(2, '0')}-01`;
}

/** Wen man zum Trainieren anschreiben kann: das eigene Niveau, die ähnlichste Klassierung zuerst, sonst alle anderen. */
export function trainingPartners(preview) {
  const same = preview.sameLevel;
  return { people: same.length ? same : preview.others.flatMap((g) => g.players), sameLevel: same.length > 0 };
}

/** Begrüssung als Neuzugang mit Countdown, darunter die Zeile zur eigenen Vorschau ab dem 20. */
function Welcome({ me, isNew, countdown, nextMonth, previewFrom, previewReady, onOpenMonth }) {
  return (
    <section className="rounded-3xl border border-[#24272D] bg-[#181A1E]">
      <div className="px-4 pt-5 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[28px] leading-none font-black tracking-tight text-[#DE754B] uppercase max-[379px]:text-2xl max-[359px]:text-[22px]">
            {isNew ? 'Neuzugang' : 'Comeback'}
          </h2>
          <span className="rounded-full bg-[#24272D] px-3 py-1.5 text-[13px] leading-tight font-bold whitespace-nowrap text-[#F4ECC2] max-[379px]:px-2.5 max-[379px]:text-xs">
            {countdown}
          </span>
        </div>
        <p className="mt-3 text-base leading-6 [overflow-wrap:anywhere] text-[#E5E7EB]">
          Hoi {me.nickname}, du spielst ab 1. {nextMonth} mit.
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenMonth}
        className="flex min-h-14 w-full items-center justify-between gap-3 border-t border-[#24272D] px-4 py-2 text-left"
      >
        <b className="text-sm text-[#F3F4F6]">Deine {nextMonth}-Vorschau</b>
        <span
          className={`flex shrink-0 items-center gap-1 text-[13px] font-bold ${previewReady ? 'text-[#DE754B]' : 'text-[#8E95A2]'}`}
        >
          {previewReady ? 'Ansehen' : `ab ${formatDay(previewFrom)}`}
          <ChevronRight aria-hidden="true" className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </button>
    </section>
  );
}

/** „Lust, vorab zu trainieren?“: Leute, die im nächsten Monat auch dabei sind, mit fertiger Nachricht für WhatsApp. */
function Training({ me, isNew, preview, onSelectMember }) {
  const [showAll, setShowAll] = useState(false);
  const { people, sameLevel } = trainingPartners(preview);
  if (people.length === 0) return null;
  // Für eine einzige weitere Person lohnt sich der Knopf nicht
  const shown = showAll || people.length <= FIRST_PEOPLE + 1 ? people : people.slice(0, FIRST_PEOPLE);
  return (
    <section className="rounded-3xl border border-[#24272D] bg-[#181A1E] px-4 pt-5 pb-1">
      <h2 className="text-xl leading-6 font-black text-[#F4ECC2]">Lust, vorab zu trainieren?</h2>
      <p className="mt-1 mb-2 text-sm text-[#9CA3AF]">
        {sameLevel ? 'Schreib jemandem auf deinem Niveau' : 'Schreib jemandem aus der Liga'}
      </p>
      <ul className="divide-y divide-[#24272D]">
        {shown.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-3">
            <button
              type="button"
              onClick={() => onSelectMember(p.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <PlayerAvatar player={p} sizeClass="h-12 w-12 text-base" />
              <span className="min-w-0">
                <span
                  className={`line-clamp-2 text-base leading-5 font-semibold break-words text-[#F3F4F6] ${nameLink}`}
                >
                  {p.nickname}
                </span>
                <span className="mt-0.5 block text-sm text-[#8E95A2]">{shortLevel(p.sttClass)}</span>
              </span>
            </button>
            <a
              href={buildWhatsAppLink(p.phone, getContextWhatsAppMessage('training', me, p, { isNew }))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`WhatsApp an ${p.nickname}`}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#252830] text-[#DE754B] transition hover:bg-[#2F333C]"
            >
              <WhatsAppIcon className="h-6 w-6" />
            </a>
          </li>
        ))}
      </ul>
      {shown.length < people.length && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="h-12 w-full border-t border-[#24272D] text-[13px] font-bold text-[#DE754B]"
        >
          {people.length - shown.length} weitere zeigen
        </button>
      )}
    </section>
  );
}

/**
 * „Meine Spiele“ für alle, die im laufenden Monat keine Liga haben, aber für den nächsten angemeldet sind: Begrüssung
 * als Neuzugang und Leute zum Trainieren bis zum Start.
 * isNew: noch nie in einer Liga, sonst ein Comeback. preview: siehe nextMonthPreview, phase: siehe rules/deadlines.
 */
export function NewcomerBox({ me, isNew, season, phase, nextMonth, preview, onOpenMonth, onSelectMember }) {
  const { days, hours } = timeUntil(followingMonth(season.month), new Date());
  return (
    <div className="space-y-4">
      <Welcome
        me={me}
        isNew={isNew}
        countdown={countdownText(days, hours)}
        nextMonth={nextMonth}
        previewFrom={season.deadlines.planningFrom}
        previewReady={phase !== 'open'}
        onOpenMonth={onOpenMonth}
      />
      <Training me={me} isNew={isNew} preview={preview} onSelectMember={onSelectMember} />
    </div>
  );
}
