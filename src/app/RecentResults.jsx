import { useState } from 'react';
import { monthName } from './MonthTab';

const FIRST = 5;
const MORE = 10;

/** Alle Partien des Monats mit Resultat, über alle Ligen, das zuletzt eingetragene zuerst. */
export function recentResults(season) {
  return season.matches
    .filter((m) => m.score1 !== null && m.score2 !== null)
    .sort((a, b) => new Date(b.enteredAt || 0) - new Date(a.enteredAt || 0));
}

const zurichDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' }); // JJJJ-MM-TT

/** „vor 5 Minuten“, „vor 3 Stunden“, „gestern“, „vor 4 Tagen“ (Tage nach Schweizer Kalender). */
export function timeAgo(date, now = new Date()) {
  if (!date) return '';
  const then = new Date(date);
  const minutes = Math.floor((now - then) / 60_000);
  if (minutes < 1) return 'gerade eben';
  if (minutes < 60) return `vor ${minutes} ${minutes === 1 ? 'Minute' : 'Minuten'}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `vor ${hours} ${hours === 1 ? 'Stunde' : 'Stunden'}`;
  const days = Math.round((new Date(zurichDay.format(now)) - new Date(zurichDay.format(then))) / 86_400_000);
  return days === 1 ? 'gestern' : `vor ${days} Tagen`;
}

/** Name, unterstrichen wie überall, wo ein Tipp die Spielerkarte öffnet. */
function Name({ player, won, alignRight, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => player && onSelect?.(player.id)}
      className={`min-w-0 truncate py-2.5 underline decoration-[#DE754B]/45 underline-offset-2 ${alignRight ? 'text-right' : 'text-left'} ${
        won ? 'font-extrabold text-[#F3F4F6]' : 'font-medium text-[#9CA3AF]'
      }`}
    >
      {player?.nickname || 'Ehemaliges Mitglied'}
    </button>
  );
}

/** Eine Zeile „Mika 3 : 1 Noa“, links klein, was dazu gehört (Liga, Zeitpunkt). Gewonnen ist hell. */
function ResultRow({ match: m, playersById, onSelectMember, children }) {
  return (
    <div className="grid grid-cols-[4.875rem_1fr_auto_1fr] items-center gap-2">
      <span className="text-[10px] leading-4 whitespace-nowrap text-[#8E95A2]">{children}</span>
      <Name player={playersById[m.player1Id]} won={m.score1 > m.score2} alignRight onSelect={onSelectMember} />
      <span className="font-black whitespace-nowrap text-[#F4ECC2] tabular-nums">
        {m.score1} : {m.score2}
        {m.forfeitBy && (
          <span className="-mt-1 block text-center text-[10px] leading-4 font-medium text-[#8E95A2]">Forfait</span>
        )}
      </span>
      <Name player={playersById[m.player2Id]} won={m.score2 > m.score1} onSelect={onSelectMember} />
    </div>
  );
}

const boxClass = 'divide-y divide-[#24272D] rounded-2xl border border-[#24272D] bg-[#181A1E] px-3.5 text-[13px]';

/**
 * Eigene Partien mit Resultat, kompakt unter den offenen. Ändern, Forfait zurücknehmen und der Stand
 * stehen in einer zweiten Zeile, solange es dazu etwas gibt. Was man noch bestätigen soll, steht in ResultConfirm.
 */
export function OwnResults({ season, me, playersById, describeMatch, onRecord, onRevoke, onSelectMember }) {
  const mine = recentResults(season).filter(
    (m) => (m.player1Id === me.id || m.player2Id === me.id) && !describeMatch(m).needsAnswer,
  );
  if (mine.length === 0) return null;
  return (
    <div className={boxClass}>
      {mine.map((m) => {
        const st = describeMatch(m);
        const label = ['disputed', 'decided'].includes(m.status) ? st.label : '';
        return (
          <div key={m.id}>
            <ResultRow match={m} playersById={playersById} onSelectMember={onSelectMember}>
              {timeAgo(m.enteredAt)}
            </ResultRow>
            {(label || st.note || st.canRecord || st.canRevoke) && (
              <div className="flex items-center justify-between gap-3 pb-2.5">
                <span className="text-[10px] leading-4 text-[#8E95A2]">
                  {label && <b className="block text-[#C9CDD3]">{label}</b>}
                  {st.note}
                </span>
                <span className="flex shrink-0 gap-2">
                  {st.canRevoke && (
                    <button
                      type="button"
                      onClick={() => onRevoke(m)}
                      className="rounded-lg bg-[#252830] px-3 py-2 text-[11px] leading-none font-black text-[#D1D5DB]"
                    >
                      Zurücknehmen
                    </button>
                  )}
                  {st.canRecord && (
                    <button
                      type="button"
                      onClick={() => onRecord(m)}
                      className="rounded-lg bg-[#252830] px-3 py-2 text-[11px] leading-none font-black text-[#D1D5DB]"
                    >
                      {st.recordLabel}
                    </button>
                  )}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Wie viele Partien des Monats gespielt sind; 100 % erst, wenn wirklich alle ein Resultat haben. */
export function monthProgress(season) {
  const total = season.matches.length;
  const played = recentResults(season).length;
  const percent = played === 0 ? 0 : Math.max(1, Math.floor((played / total) * 100));
  return { played, total, percent };
}

function ProgressBar({ season }) {
  const { played, total, percent } = monthProgress(season);
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <b className="text-[#F3F4F6]">{percent} % gespielt</b>
        <span className="text-[11px] text-[#8E95A2]">
          {played} von {total} Spielen
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`Gespielte Partien im ${monthName(season.month)}`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#2B2F37]"
      >
        <div className="h-full rounded-full bg-[#DE754B]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** „Meine Spiele“, unter den eigenen Partien: was in der ganzen KONGLeague gespielt wurde. Nur zum Ansehen. */
export function RecentResults({ season, playersById, onSelectMember }) {
  const [count, setCount] = useState(FIRST);
  const results = recentResults(season);
  const leagueNames = Object.fromEntries(season.leagues.map((l) => [l.id, l.name]));
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-bold text-[#9CA3AF]">{monthName(season.month)}-Spiele aus allen Ligen</h2>
      <div className={boxClass}>
        <ProgressBar season={season} />
        {results.slice(0, count).map((m) => (
          <ResultRow key={m.id} match={m} playersById={playersById} onSelectMember={onSelectMember}>
            <span className="block text-[11px]">{leagueNames[m.leagueId]}</span>
            <span className="text-[#6B7280]">{timeAgo(m.enteredAt)}</span>
          </ResultRow>
        ))}
        {results.length > count && (
          <button
            type="button"
            onClick={() => setCount((c) => c + MORE)}
            className="w-full py-2.5 text-xs font-extrabold text-[#DE754B]"
          >
            Mehr anzeigen
          </button>
        )}
      </div>
    </section>
  );
}
