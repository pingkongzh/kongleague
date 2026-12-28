import { useState } from 'react';
import { monthName } from './MonthTab';
import { nameLink } from './nameLink';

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

function Name({ player, lost, onSelect }) {
  return (
    <button
      type="button"
      disabled={!player}
      onClick={() => onSelect(player.id)}
      className={`min-w-0 truncate pt-2.5 pb-0.5 text-left ${player ? nameLink : ''} ${lost ? 'text-[#9CA3AF]' : 'font-semibold text-[#E5E7EB]'}`}
    >
      {player?.nickname || 'Ehemaliges Mitglied'}
    </button>
  );
}

/** Eine Partie wie in der Tabelle: „Mika – Noa“, rechts das Resultat, darunter klein Liga und Zeitpunkt. Gewonnen ist hell. */
export function ResultRow({ match: m, playersById, onSelectMember, children }) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm">
          <Name player={playersById[m.player1Id]} lost={m.score1 < m.score2} onSelect={onSelectMember} />
          <span className="pt-2 text-[#6B7280]">–</span>
          <Name player={playersById[m.player2Id]} lost={m.score2 < m.score1} onSelect={onSelectMember} />
        </div>
        <div className="pb-2.5 text-[11px] leading-4 text-[#8E95A2]">{children}</div>
      </div>
      <span className="shrink-0 text-sm font-bold whitespace-nowrap text-[#D1D5DB] tabular-nums">
        {m.score1} : {m.score2}
      </span>
    </div>
  );
}

/** Eigene Partie aus eigener Sicht: nur das Gegenüber, „Gewonnen“ oder „Verloren“ und die eigenen Sätze zuerst. */
function OwnRow({ match: m, me, playersById, onSelectMember, children }) {
  const isFirst = m.player1Id === me.id;
  const [mine, theirs] = isFirst ? [m.score1, m.score2] : [m.score2, m.score1];
  const won = mine > theirs;
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex text-sm">
          <Name player={playersById[isFirst ? m.player2Id : m.player1Id]} onSelect={onSelectMember} />
        </div>
        <div className="pb-2.5 text-[11px] leading-4 text-[#8E95A2]">
          {[won ? 'Gewonnen' : 'Verloren', timeAgo(m.enteredAt)].filter(Boolean).join(' · ')}
        </div>
      </div>
      {children}
      <span
        className={`shrink-0 text-sm font-bold whitespace-nowrap tabular-nums ${won ? 'text-[#F4ECC2]' : 'text-[#9CA3AF]'}`}
      >
        {mine} : {theirs}
      </span>
    </div>
  );
}

const boxClass = 'divide-y divide-[#22252B] rounded-2xl border border-[#24272D] bg-[#181A1E] px-3.5 text-[13px]';

export function RowsBox({ children }) {
  return <div className={boxClass}>{children}</div>;
}

function RowButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-lg bg-[#252830] px-3 py-2 text-[11px] leading-none font-black text-[#D1D5DB]"
    >
      {children}
    </button>
  );
}

/** Stand einer Partie, über die ein Admin entscheidet oder entschieden hat; sonst leer. */
function adminNote(match, state) {
  if (match.status === 'disputed') return 'Angefochten, ein Admin entscheidet';
  return match.status === 'decided' ? state.label : '';
}

/**
 * Eigene Partien mit Resultat, kompakt in einer Box unter den offenen (OpenGames). Ein einzelner Knopf steht in der
 * Zeile der Partie, zwei (Anfechten und Korrigieren) darunter. Bis wann sie gehen, steht in den Regeln: Danach
 * verschwinden sie von selbst.
 */
export function OwnResults({ season, me, playersById, describeMatch, onRecord, onDispute, onSelectMember }) {
  const mine = recentResults(season).filter((m) => m.player1Id === me.id || m.player2Id === me.id);
  if (mine.length === 0) return null;
  return (
    <div className={boxClass}>
      {mine.map((m) => {
        const st = describeMatch(m);
        const note = adminNote(m, st);
        const record = st.canRecord && <RowButton onClick={() => onRecord(m)}>{st.recordLabel}</RowButton>;
        return (
          <div key={m.id}>
            <OwnRow match={m} me={me} playersById={playersById} onSelectMember={onSelectMember}>
              {!st.canDispute && record}
            </OwnRow>
            {note && (
              <p
                className={`-mt-1 pb-2.5 text-[11px] leading-4 ${m.status === 'disputed' ? 'text-[#DE754B]' : 'text-[#C9CDD3]'}`}
              >
                {note}
              </p>
            )}
            {st.canDispute && (
              <div className="flex justify-end gap-2 pb-2.5">
                <RowButton onClick={() => onDispute(m)}>Anfechten</RowButton>
                {record}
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

export function ProgressBar({ season }) {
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

/** „Meine Spiele“, unter den eigenen Partien: was sonst in der KONGLeague gespielt wurde. Nur zum Ansehen.
 * Die eigenen Partien stehen schon oben; der Balken zählt sie mit. */
export function RecentResults({ season, me, playersById, onSelectMember }) {
  const [count, setCount] = useState(FIRST);
  const results = recentResults(season).filter((m) => m.player1Id !== me.id && m.player2Id !== me.id);
  const leagueNames = Object.fromEntries(season.leagues.map((l) => [l.id, l.name]));
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-bold text-[#9CA3AF]">{monthName(season.month)}-Spiele aus allen Ligen</h2>
      <div className={boxClass}>
        <ProgressBar season={season} />
        {results.slice(0, count).map((m) => (
          <ResultRow key={m.id} match={m} playersById={playersById} onSelectMember={onSelectMember}>
            {[leagueNames[m.leagueId], timeAgo(m.enteredAt)].filter(Boolean).join(' · ')}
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
