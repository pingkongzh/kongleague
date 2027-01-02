import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { monthName } from './MonthTab';
import { MatchScore } from './MatchScore';
import { nameLink } from './nameLink';
import { shortLevel } from './shortLevel';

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

/** Klassierung, klein und grau beim Namen. */
export function Level({ player }) {
  return player ? (
    <span className="shrink-0 text-[11px] font-normal text-[#8E95A2]">{shortLevel(player.sttClass)}</span>
  ) : null;
}

/** Eine Partie wie in der Tabelle: „Mika D1 – Noa D3“, rechts das Resultat, darunter klein Liga und Zeitpunkt. Gewonnen ist hell. */
export function ResultRow({ match: m, playersById, onSelectMember, children }) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        {/* Reicht der Platz nicht, wird nur der längere Name gekürzt */}
        <div className="grid grid-cols-[minmax(0,max-content)_max-content_max-content_minmax(0,max-content)_max-content] items-center justify-start gap-1.5 text-sm">
          <Name player={playersById[m.player1Id]} lost={m.score1 < m.score2} onSelect={onSelectMember} />
          <span className="flex shrink-0 pt-2">
            <Level player={playersById[m.player1Id]} />
          </span>
          <span className="pt-2 text-[#6B7280]">–</span>
          <Name player={playersById[m.player2Id]} lost={m.score2 < m.score1} onSelect={onSelectMember} />
          <span className="flex shrink-0 pt-2">
            <Level player={playersById[m.player2Id]} />
          </span>
        </div>
        <div className="pb-2.5 text-[11px] leading-4 text-[#8E95A2]">{children}</div>
      </div>
      <span className="shrink-0 text-sm font-bold whitespace-nowrap text-[#D1D5DB] tabular-nums">
        <MatchScore match={m} />
      </span>
    </div>
  );
}

/** Zählt schon, aber das Gegenüber hat noch nicht geantwortet; ein Forfait kann man bis dahin zurücknehmen. */
const isPending = (match, now = new Date()) =>
  !['disputed', 'decided'].includes(match.status) && !match.confirmedAt && now < new Date(match.correctionUntil ?? 0);

const DoneCheck = (props) => <Check className="h-[18px] w-[18px] shrink-0 text-[#DE754B]" strokeWidth={3} {...props} />;

/**
 * Eigene Partie aus eigener Sicht: nur das Gegenüber und die eigenen Sätze zuerst, darunter „Wartet auf Bestätigung“
 * und danach „Gewonnen“ oder „Verloren“.
 */
function OwnRow({ match: m, me, playersById, onSelectMember, done, children }) {
  const isFirst = m.player1Id === me.id;
  const [mine, theirs] = isFirst ? [m.score1, m.score2] : [m.score2, m.score1];
  const won = mine > theirs;
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex pt-1.5 text-base">
          <Name player={playersById[isFirst ? m.player2Id : m.player1Id]} onSelect={onSelectMember} />
        </div>
        <div className="pb-4 text-xs leading-5 text-[#8E95A2]">
          {isPending(m) && !m.forfeitBy
            ? 'Wartet auf Bestätigung'
            : [won ? 'Gewonnen' : 'Verloren', !m.forfeitBy && timeAgo(m.enteredAt)].filter(Boolean).join(' · ')}
        </div>
      </div>
      {children}
      {done && <DoneCheck role="img" aria-label="Abgeschlossen" />}
      <span
        className={`shrink-0 ${m.forfeitBy ? 'text-sm' : 'text-xl'} font-bold whitespace-nowrap tabular-nums ${won ? 'text-[#F4ECC2]' : 'text-[#9CA3AF]'}`}
      >
        {m.forfeitBy ? 'Forfait' : `${mine} : ${theirs}`}
      </span>
    </div>
  );
}

const boxClass = 'divide-y divide-[#22252B] rounded-3xl border border-[#24272D] bg-[#181A1E] px-3.5 text-[13px]';

export function RowsBox({ children }) {
  return <div className={boxClass}>{children}</div>;
}

function RowButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-xl bg-[#252830] px-3 py-2.5 text-xs leading-none font-black text-[#D1D5DB]"
    >
      {children}
    </button>
  );
}

/**
 * Hier kann man noch etwas tun oder wartet auf eine Antwort oder einen Entscheid: solche Partien bleiben immer
 * sichtbar. Ein Forfait auch beim Gegenüber, sonst bliebe es unbemerkt.
 */
const needsAttention = (match, state) =>
  match.status === 'disputed' || (state.canRecord && state.recordLabel === 'Ändern') || isPending(match);

/**
 * Eigene Partien mit Resultat, in einer Box unter den offenen (OpenGames). Die abgeschlossenen sind hinter einer Zeile
 * eingeklappt, ausser wenn schon alles gespielt ist; der Haken steht aufgeklappt bei jeder Partie. Ändern oder ein Forfait zurücknehmen steht in der Zeile der
 * Partie. Bis wann das geht, steht in den Regeln: Danach verschwindet der Knopf von selbst. Was man noch bestätigen
 * soll, steht in ResultConfirm.
 */
export function OwnResults({ season, me, playersById, describeMatch, onRecord, onRevoke, onSelectMember }) {
  const [toggled, setToggled] = useState(null); // null: noch nicht angetippt
  const isMine = (m) => m.player1Id === me.id || m.player2Id === me.id;
  const played = recentResults(season).filter(isMine);
  const mine = played.filter((m) => !describeMatch(m).needsAnswer);
  if (mine.length === 0) return null;
  const shown = toggled ?? played.length === season.matches.filter(isMine).length;
  const fresh = mine.filter((m) => needsAttention(m, describeMatch(m)));
  const rest = mine.filter((m) => !fresh.includes(m));

  const renderRow = (m) => {
    const st = describeMatch(m);
    return (
      <div key={m.id}>
        <OwnRow match={m} me={me} playersById={playersById} onSelectMember={onSelectMember} done={rest.includes(m)}>
          {st.canRevoke && <RowButton onClick={() => onRevoke(m)}>Zurücknehmen</RowButton>}
          {st.canRecord && <RowButton onClick={() => onRecord(m)}>{st.recordLabel}</RowButton>}
        </OwnRow>
        {['disputed', 'decided'].includes(m.status) && (
          <p
            className={`-mt-2 pb-4 text-xs leading-5 ${m.status === 'disputed' ? 'text-[#DE754B]' : 'text-[#C9CDD3]'}`}
          >
            {st.label}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="divide-y divide-[#22252B] rounded-3xl border border-[#24272D] bg-[#181A1E] px-4">
      {fresh.map(renderRow)}
      {rest.length > 0 && (
        <button
          type="button"
          aria-expanded={shown}
          onClick={() => setToggled(!shown)}
          className="flex h-14 w-full items-center justify-between text-left text-[15px] text-[#C9CDD3]"
        >
          <span className="flex items-center gap-2">
            {!shown && <DoneCheck aria-hidden="true" />}
            {rest.length} {fresh.length > 0 && (rest.length === 1 ? 'weiteres ' : 'weitere ')}abgeschlossen
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-[#DE754B] ${shown ? 'rotate-180' : ''}`}
            strokeWidth={2}
          />
        </button>
      )}
      {shown && rest.map(renderRow)}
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
