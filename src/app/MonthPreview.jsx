import { useState } from 'react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { LEVEL_BANDS } from '../backend/nextMonthPreview';

const lastDay = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long' });
const monthOnly = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', month: 'long' });

/** Letzter Tag und Uhrzeit, z. B. „31. Januar, 22:00“ */
export const formatLock = (resultLock) => `${lastDay.format(resultLock)}, 22:00`;

// Für Angemeldete, die (auf ihrem Niveau oder insgesamt) noch allein sind
const ONLY_YOU = 'Bisher bist nur du dabei.';

/** Wie viele im nächsten Monat mitspielen, in einer Zeile. sameLevel zählt ohne mich. */
function countText({ registered, total, sameLevel }) {
  if (total === 0) return 'Noch niemand dabei';
  if (registered && total === 1) return 'Bisher bist nur du dabei';
  const all = `${total} ${total === 1 ? 'Person' : 'Leute'} dabei`;
  if (sameLevel > 0) return `${all}, ${sameLevel} auf deinem Niveau`;
  return registered ? `${all}, auf deinem Niveau nur du` : `${all}, niemand auf deinem Niveau`;
}

/** Zeile mit rundem Symbol, einer fetten und einer grauen Zeile. */
function InfoRow({ icon, title, detail, className = '' }) {
  return (
    <div className={`flex items-center gap-3 py-3 ${className}`}>
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#DE754B] text-sm font-black text-[#DE754B]"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm text-[#F3F4F6]">{title}</b>
        <span className="block text-xs text-[#9CA3AF]">{detail}</span>
      </span>
    </div>
  );
}

function Person({ player, isNew, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(player.id)}
      className="flex min-w-0 items-center gap-1.5 text-left text-[13px] font-bold text-[#F3F4F6]"
    >
      <PlayerAvatar player={player} sizeClass="h-7 w-7 text-[11px]" />
      <span className="truncate">{player.nickname}</span>
      {player.sttClass && (
        <span className="shrink-0 rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
          {player.sttClass}
        </span>
      )}
      {isNew && (
        <span className="shrink-0 rounded bg-[#DE754B] px-1.5 py-0.5 text-[9px] font-extrabold text-[#060708]">
          Neu
        </span>
      )}
    </button>
  );
}

function People({ players, newIds, onSelect }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-2">
      {players.map((p) => (
        <Person key={p.id} player={p} isNew={newIds?.has(p.id)} onSelect={onSelect} />
      ))}
    </div>
  );
}

/** Box für alle, die zum ersten Mal mitspielen, mit grösserem Profilbild. */
function Newcomers({ players, onSelect }) {
  return (
    <div className="space-y-3 rounded-xl border border-[#24272D] bg-[#0C0D10] p-3">
      <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#F4ECC2] uppercase">
        <span>Neu in der Liga</span>
        <span>{players.length}</span>
      </div>
      <div className="grid grid-cols-3 gap-x-2 gap-y-4">
        {players.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect?.(p.id)}
            className="flex min-w-0 flex-col items-center gap-1.5"
          >
            <PlayerAvatar player={p} sizeClass="h-16 w-16 text-xl" />
            <span className="max-w-full truncate text-[13px] font-bold text-[#F3F4F6]">{p.nickname}</span>
            {p.sttClass && (
              <span className="rounded bg-[#181A1E] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
                {p.sttClass}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

/** „Wer spielt im …?“ – Angemeldete nach Niveau, das eigene Niveau zuerst und hervorgehoben, dann die Pausierten und zuunterst die Neuen. Die übrigen Niveaus sind zuerst zugeklappt. totals: Leute und Ligen (siehe leagueTotals), null solange die Zahl der Ligen noch nicht feststeht. */
export function MonthPreview({ preview, nextMonth, totals, registered, onSelectMember }) {
  const [showAll, setShowAll] = useState(false);
  // Ganz allein braucht es keinen Hinweis, dass man neu ist
  const newcomers = preview.total > 1 ? preview.newcomers : [];
  const myBandLabel = LEVEL_BANDS.find((b) => b.id === preview.myBand)?.label;
  return (
    <section className="space-y-3 rounded-2xl border border-[#24272D] bg-[#181A1E] p-4">
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Wer spielt im {nextMonth}?</div>
      <div className="space-y-2">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl leading-none font-black text-[#F4ECC2]">{totals?.people ?? preview.total}</span>
          <span className="text-sm font-bold text-[#8E95A2]">
            {totals ? (
              <>
                Leute in{' '}
                <span className="text-[#F4ECC2]">
                  {totals.leagues} {totals.leagues === 1 ? 'Liga' : 'Ligen'}
                </span>
              </>
            ) : preview.total === 1 ? (
              'Person ist dabei'
            ) : (
              'Leute sind dabei'
            )}
          </span>
        </div>
        {newcomers.length > 0 && (
          <p className="text-[13px] font-semibold text-[#8E95A2]">
            {newcomers.length === 1 ? '1 Person ist' : `${newcomers.length} Leute sind`} neu dabei
          </p>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-[#DE754B]/45 bg-[#291711] p-3">
        <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#F4ECC2] uppercase">
          <span>Auf deinem Niveau ({myBandLabel})</span>
          {preview.sameLevel.length > 0 && <span>{preview.sameLevel.length}</span>}
        </div>
        {preview.sameLevel.length > 0 ? (
          <People players={preview.sameLevel} newIds={preview.newIds} onSelect={onSelectMember} />
        ) : (
          <p className="text-xs text-[#C9CDD3]">{registered ? ONLY_YOU : 'Noch niemand dabei.'}</p>
        )}
      </div>

      {showAll &&
        preview.others.map(({ band, players }) => (
          <div key={band.id} className="space-y-2">
            <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#9CA3AF] uppercase">
              <span>{band.label}</span>
              <span>{players.length}</span>
            </div>
            <People players={players} newIds={preview.newIds} onSelect={onSelectMember} />
          </div>
        ))}

      {preview.others.length > 0 && (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
          className="h-11 w-full rounded-xl border border-[#24272D] text-sm font-bold text-[#DE754B]"
        >
          {showAll ? 'Nur mein Niveau zeigen' : `Alle ${preview.total} anzeigen`}
        </button>
      )}

      {preview.paused.length > 0 && (
        <div className="space-y-2 border-t border-[#24272D] pt-3">
          <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#BFD7F2] uppercase">
            <span>Pausiert</span>
            <span>{preview.paused.length}</span>
          </div>
          <People players={preview.paused} onSelect={onSelectMember} />
        </div>
      )}

      {newcomers.length > 0 && <Newcomers players={newcomers} onSelect={onSelectMember} />}
    </section>
  );
}

/**
 * Stand für den nächsten Monat, wie ihn „Meine Spiele“ zeigt: dabei oder pausiert und wie viele mitspielen.
 * Eine Sperre gilt nur für den laufenden Monat, für den nächsten zählt sie wie eine Pause.
 * phase: Phase des laufenden Monats (siehe rules/deadlines), ohne laufenden Monat 'open'.
 */
export function nextMonthStatus({ status, phase, nextMonth, total, sameLevel }) {
  if (status === 'excluded') return null;
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  const registered = status === 'active';
  return {
    registered,
    title: registered ? `Du bist im ${nextMonth} angemeldet` : `Du pausierst im ${nextMonth}`,
    detail: countText({ registered, total, sameLevel }),
    note: frozen ? 'Anmeldung geschlossen' : null,
    action: registered || frozen ? 'Ansehen' : 'Mitspielen',
  };
}

/** Hinweis auf offene Spiele: fehlende Pflichtspiele, oder dass sie geschafft und noch andere Spiele offen sind. */
export function openGamesText({ missing, open }, { resultLock, nextMonth }) {
  const until = formatLock(resultLock);
  if (missing > 0) {
    return {
      icon: missing,
      title: `Noch ${missing} ${missing === 1 ? 'Pflichtspiel' : 'Pflichtspiele'} im ${monthOnly.format(resultLock)}`,
      detail: `Bis ${until}, sonst im ${nextMonth} gesperrt`,
    };
  }
  return {
    icon: '✓',
    title: 'Pflichtspiele geschafft',
    detail: `Noch ${open} ${open === 1 ? 'Spiel' : 'Spiele'} offen, bis ${until}`,
  };
}

/** Box ganz oben in „Meine Spiele“: Begrüssung (falls es eine gibt) und Stand für den nächsten Monat. */
export function NextMonthCard({ greeting, me, preview, phase, nextMonth, games, resultLock, onOpen }) {
  const st = nextMonthStatus({
    status: me.status,
    phase,
    nextMonth,
    total: preview.total,
    sameLevel: preview.sameLevel.length,
  });
  if (!greeting && !st) return null;
  return (
    <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] px-4">
      {greeting && (
        <div className="space-y-1.5 pt-4 pb-3">
          <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">{greeting.title}</div>
          <p className="text-sm text-[#E5E7EB]">{greeting.text}</p>
        </div>
      )}
      {games && (
        <InfoRow
          className={greeting ? 'border-t border-[#24272D]' : ''}
          {...openGamesText(games, { resultLock, nextMonth })}
        />
      )}
      {st && (
        <button
          type="button"
          onClick={onOpen}
          className={`flex w-full items-center gap-3 py-3 text-left ${greeting || games ? 'border-t border-[#24272D]' : ''}`}
        >
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-black ${
              st.registered ? 'bg-[#DE754B] text-[#060708]' : 'bg-[#1E2A3A] text-[#BFD7F2]'
            }`}
          >
            {st.registered ? (
              '✓'
            ) : (
              <svg width="10" height="12" viewBox="0 0 10 12">
                <path d="M2 0v12M8 0v12" stroke="currentColor" strokeWidth="2.5" />
              </svg>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <b className="text-sm text-[#F3F4F6]">{st.title}</b>
              <span className="shrink-0 text-xs font-extrabold whitespace-nowrap text-[#DE754B]">
                {st.action === 'Ansehen' ? <span className="sr-only">Ansehen</span> : st.action}{' '}
                <span aria-hidden="true">→</span>
              </span>
            </span>
            <span className="block text-xs text-[#9CA3AF]">{st.detail}</span>
            {st.note && <span className="block text-xs text-[#9CA3AF]">{st.note}</span>}
          </span>
        </button>
      )}
    </div>
  );
}
