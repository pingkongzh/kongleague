import { useEffect, useState } from 'react';
import { funFacts, realWinner } from '../backend/funFacts';
import { groupWins } from '../backend/leagueWinner';
import { fitsLevel, levelFilters, myLeague } from '../backend/peopleOrder';
import { sttRank } from '../rules/placement';
import { Level, ProgressBar, ResultRow, RowsBox, monthProgress, recentResults, timeAgo } from './RecentResults';
import { monthName } from './MonthTab';
import { nameLink } from './nameLink';
import { LevelFilter } from './LevelFilter';

const FIRST = 8;
const MORE = 10;
const FILTERS_FROM = 20; // so viele Resultate braucht es im Monat, bis sich das Eingrenzen lohnt
const SURPRISE = 4; // Abstand der Klassierung (sttRank), ab dem ein Sieg als Überraschung gilt
const STORE_KEY = 'kongleague_results_seen_v1';

/** Letzter Blick auf die Resultate, nur auf diesem Gerät gemerkt; null beim ersten Mal. */
export function readSeen() {
  try {
    return window.localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
}

function saveSeen(date) {
  try {
    window.localStorage.setItem(STORE_KEY, date);
  } catch {
    // ohne Speicher bleibt der Punkt einfach stehen
  }
}

const isMine = (m, me) => m.player1Id === me.id || m.player2Id === me.id;

/** Partien der anderen, die seit dem letzten Blick eingetragen wurden. */
export function newResults(season, me, seen) {
  return recentResults(season).filter((m) => !isMine(m, me) && (!seen || new Date(m.enteredAt) > new Date(seen)));
}

/** Wer den Vormonat in Liga 1 gewonnen hat, solange man es seit dem Monatswechsel nicht angeschaut hat; sonst null. */
export function newWinner(season, seen) {
  if (!season?.lastWinner || (seen && new Date(seen) >= season.createdAt)) return null;
  return season.lastWinner;
}

/** Nach Wichtigkeit: Eine Partie gehört nur zur ersten Art, die passt. */
const GROUP_WIN = 'Gruppensieg';
const KINDS = ['Ohne Satzverlust', 'Ungeschlagen', GROUP_WIN, 'Überraschung', 'Krimi'];

/** Hat die Person alle ihre Partien des Monats gewonnen, und ist diese die letzte davon? */
function completesPerfectMonth(m, winner, season) {
  const mine = season.matches.filter((x) => x.player1Id === winner || x.player2Id === winner);
  return (
    mine.length > 1 &&
    mine.every((x) => realWinner(x) === winner) &&
    mine.every((x) => new Date(x.enteredAt) <= new Date(m.enteredAt))
  );
}

/**
 * Art des Highlights oder null: beim letzten Spiel eines Monats ohne Niederlage „Ungeschlagen“, wenn alle 3:0 ausgingen
 * „Ohne Satzverlust“, „Überraschung“ beim Sieg gegen eine deutlich höhere Klassierung, „Krimi“ bei 3:2.
 * Uneinig zählt erst, wenn ein Admin entschieden hat; ein Forfait wurde nicht gespielt.
 */
export function highlightKind(m, playersById, season) {
  const winner = realWinner(m);
  if (!winner) return null;
  if (completesPerfectMonth(m, winner, season)) {
    const lostSet = season.matches.some(
      (x) => (x.player1Id === winner && x.score2 > 0) || (x.player2Id === winner && x.score1 > 0),
    );
    return lostSet ? 'Ungeschlagen' : 'Ohne Satzverlust';
  }
  const [w, l] = [playersById[winner], playersById[winner === m.player1Id ? m.player2Id : m.player1Id]];
  if (w && l && sttRank(l.sttClass) - sttRank(w.sttClass) >= SURPRISE) return 'Überraschung';
  return Math.abs(m.score1 - m.score2) === 1 ? 'Krimi' : null;
}

/**
 * Alle Highlights aus `results` in deren Reihenfolge, jede Partie höchstens einmal. Wer ungeschlagen ist, hat auch die
 * Gruppe gewonnen und erscheint dafür nicht noch einmal.
 */
export function allHighlights(results, playersById, season) {
  const wins = groupWins(season);
  const perfect = new Set(
    season.matches.filter((m) => isPerfect(highlightKind(m, playersById, season))).map((m) => realWinner(m)),
  );
  return results.flatMap((match) => {
    const kind = highlightKind(match, playersById, season);
    const groupWinner = wins.get(match.id);
    if (groupWinner && !isPerfect(kind) && !perfect.has(groupWinner)) return [{ kind: GROUP_WIN, match, groupWinner }];
    return kind ? [{ kind, match }] : [];
  });
}

/** Von jeder Art das erste, die wichtigste Art zuerst. */
const firstOfEachKind = (list) => KINDS.map((kind) => list.find((h) => h.kind === kind)).filter(Boolean);

const isPerfect = (kind) => kind === 'Ungeschlagen' || kind === 'Ohne Satzverlust';

/** „alle 3 Spiele“ für einen Monat ohne Niederlage. */
const allGames = (m, season) => {
  const winner = realWinner(m);
  return `alle ${season.matches.filter((x) => x.player1Id === winner || x.player2Id === winner).length} Spiele`;
};

function Name({ player, onSelect }) {
  return (
    <button
      type="button"
      disabled={!player}
      onClick={() => onSelect(player.id)}
      className={`font-semibold text-[#F3F4F6] ${player ? nameLink : ''}`}
    >
      {player?.nickname || 'Ehemaliges Mitglied'}
    </button>
  );
}

/** Zuoberst in den ersten sieben Tagen eines Monats: wer Liga 1 im Vormonat gewonnen hat. Dazu gibt es hier keine Partie. */
function WinnerRow({ winner, playersById, onSelectMember }) {
  const player = playersById[winner.playerId];
  return (
    <div className="py-2.5">
      <p className="text-sm text-[#C9CDD3]">
        <Name player={player} onSelect={onSelectMember} /> {player && <Level player={player} />}
      </p>
      <div className="mt-0.5 text-[11px] leading-4 text-[#8E95A2]">
        <Kind>Sieg in Liga 1</Kind> · {monthName(winner.month)}
      </div>
    </div>
  );
}

/** Art eines Highlights, bei der Partie vor der Liga. */
const Kind = ({ children }) => <span className="font-bold text-[#DE754B]">{children}</span>;

function Dot({ className = 'h-1.5 w-1.5', color = 'bg-[#DE754B]' }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full ${color} ${className}`} />;
}

/** Oranger Punkt für Neues, mit Text für Vorleseprogramme. */
export function NewDot({ className = '', label = 'neue Resultate' }) {
  return (
    <>
      <Dot className={`h-1.5 w-1.5 ${className}`} />
      <span className="sr-only"> {label} </span>
    </>
  );
}

/** Anzahl neuer Resultate in einem Kreis. Nur in der Zeile, nicht auch am Tab: Dort wäre sie doppelt. */
function NewCount({ count }) {
  return (
    <span className="caps-pill min-w-4 rounded-full bg-[#DE754B] px-1 text-center text-[10px] font-black tracking-normal text-[#060708] [--pill-beside:16px] [--pill-h:16px]">
      {count}
    </span>
  );
}

const MORE_BUTTON = 'w-full py-2.5 text-xs font-extrabold text-[#DE754B]';

const SHORT = 'text-[13px] font-normal text-[#9CA3AF]';

/** levelIfRoom: Auf sehr schmalen Handys ohne Klassierung, damit der ganze Satz Platz hat. */
function ShortName({ player, levelIfRoom = false }) {
  return (
    <>
      {player?.nickname || 'Ehemaliges Mitglied'}
      {player?.sttClass && (
        <span className={levelIfRoom ? 'max-[360px]:hidden' : ''}>
          {' '}
          <Level player={player} />
        </span>
      )}
    </>
  );
}

/** „Noa D2 schlägt Mika D1“ */
function ShortResult({ match: m, playersById }) {
  const [winner, loser] = m.score1 > m.score2 ? [m.player1Id, m.player2Id] : [m.player2Id, m.player1Id];
  return (
    <span className={SHORT}>
      <ShortName player={playersById[winner]} /> {m.forfeitBy ? '–' : 'schlägt'}{' '}
      <ShortName player={playersById[loser]} />
      {m.forfeitBy && ', Forfait'}
    </span>
  );
}

const leagueName = (season, m) => season.leagues.find((l) => l.id === m.leagueId)?.name;

/** Das Highlight in einem Satz, immer mit der Liga: „Noa D2 schlägt Mika D1 3:2 in Liga 5“, „Noa D2 gewinnt Liga 5“. */
function ShortHighlight({ kind, match: m, groupWinner, season, playersById }) {
  const person = (id) => <ShortName levelIfRoom player={playersById[id]} />;
  const winner = groupWinner || realWinner(m);
  const loser = winner === m.player1Id ? m.player2Id : m.player1Id;
  return (
    <span className={SHORT}>
      {person(winner)} {groupWinner && <>gewinnt {leagueName(season, m)}</>}
      {isPerfect(kind) && <>gewinnt {allGames(m, season)}</>}
      {!groupWinner && !isPerfect(kind) && (
        <>
          schlägt{' '}
          <span className="whitespace-nowrap">
            {person(loser)} {Math.max(m.score1, m.score2)}:{Math.min(m.score1, m.score2)}
          </span>
        </>
      )}
      {!groupWinner && (
        <>
          {' '}
          <span className="whitespace-nowrap">in {leagueName(season, m)}</span>
        </>
      )}
    </span>
  );
}

/** „Noa D2 gewinnt Liga 1 im Januar“ */
function ShortWinner({ winner, playersById }) {
  return (
    <span className={SHORT}>
      <ShortName levelIfRoom player={playersById[winner.playerId]} /> gewinnt Liga 1 im {monthName(winner.month)}
    </span>
  );
}

/** Zahl am Tab und in der Zeile: Der Sieg in Liga 1 im Vormonat zählt als eine Neuigkeit, solange sonst nichts neu ist. */
const newsCount = (results, winner) => results.length || (winner ? 1 : 0);

/**
 * Zeile zu den Resultaten, in „Meine Spiele“ und „Ligen“ gleich: „Neue Resultate“ mit der Anzahl, darunter ein Satz,
 * das wichtigste neue Highlight, sonst das letzte neue Resultat. Davor
 * steht „Highlight“ und die Liga im Satz, sonst die Liga. Ohne Neues „Alle Resultate“, „Ansehen“ beim Pfeil und wie viel schon gespielt ist.
 * winner: Sieg in Liga 1 im Vormonat, solange neu; er geht den anderen Highlights vor.
 */
export function ResultsRow({ results, winner = null, season, playersById, onOpen }) {
  const [last] = results;
  const [top] = firstOfEachKind(allHighlights(results, playersById, season));
  const { played, total } = monthProgress(season);
  const count = newsCount(results, winner);
  const label = winner || top ? 'Highlight' : last && leagueName(season, last);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full rounded-3xl border border-[#24272D] bg-[#181A1E] px-3.5 py-3 text-left font-bold text-[#F3F4F6] transition hover:bg-[#1D2025]"
    >
      <span className="mb-0.5 flex items-baseline gap-2 text-base leading-6">
        {count === 0 ? 'Alle Resultate' : count === 1 ? 'Neues Resultat' : 'Neue Resultate'}{' '}
        {count > 0 && <NewCount count={count} />}{' '}
        <span className="ml-auto text-[13px] whitespace-nowrap text-[#DE754B]">
          {count === 0 && 'Ansehen '}
          <span aria-hidden="true">→</span>
        </span>
      </span>{' '}
      {/* Bricht um statt zu kürzen, damit nichts fehlt */}
      <span className="block text-[13px] leading-[19px]">
        {label && <span className="mr-0.5 text-[13px] text-[#DE754B]">{label} </span>}
        {winner && <ShortWinner winner={winner} playersById={playersById} />}
        {!winner && top && <ShortHighlight {...top} season={season} playersById={playersById} />}
        {!winner && !top && last && <ShortResult match={last} playersById={playersById} />}
        {!winner && !last && (
          <span className={SHORT}>
            {played > 0 ? `${played} von ${total} Spielen gespielt` : 'Noch kein Spiel gespielt'}
          </span>
        )}
      </span>
    </button>
  );
}

const BoxTitle = ({ children }) => <h2 className="pt-4 pb-3 text-sm font-black text-[#F4ECC2]">{children}</h2>;

/** Was orange bei einer Partie steht, höchstens etwas: das Highlight, sonst ein Fun Fact. Nur der häufige Krimi geht ihm nach. */
function matchLabels(results, playersById, season, earlier) {
  const nameOf = (id) => playersById[id]?.nickname || 'Ehemaliges Mitglied';
  const kinds = new Map(allHighlights(results, playersById, season).map((h) => [h.match.id, h]));
  const facts = funFacts(season, nameOf, earlier);
  return ({ id }) => {
    const { kind, groupWinner } = kinds.get(id) ?? {};
    // Den Gruppensieg kann auch jemand holen, der hier nicht gespielt hat
    if (groupWinner) return `${kind} ${nameOf(groupWinner)}`;
    return kind && kind !== 'Krimi' ? kind : (facts.get(id) ?? kind);
  };
}

/**
 * Alle Resultate in einer Liste, das neuste zuerst, der Rest auf Wunsch. Ein Highlight oder Fun Fact steht orange bei der Partie, die es
 * entschieden hat. fresh: Partien mit „neu“-Punkt. winner: siehe WinnerRow. earlier: siehe useEarlierMatches.
 */
function ResultList({ title, results, winner, season, me, playersById, onSelectMember, fresh = new Set(), earlier }) {
  const [count, setCount] = useState(FIRST);
  const leagues = Object.fromEntries(season.leagues.map((l) => [l.id, l]));
  const labels = matchLabels(results, playersById, season, earlier);
  return (
    <RowsBox>
      {title && <BoxTitle>{title}</BoxTitle>}
      {winner && <WinnerRow {...{ winner, playersById, onSelectMember }} />}
      {results.slice(0, count).map((m) => {
        const own = leagues[m.leagueId]?.playerIds.includes(me.id);
        const label = labels(m);
        return (
          <ResultRow key={m.id} match={m} playersById={playersById} onSelectMember={onSelectMember}>
            {fresh.has(m.id) && <NewDot className="mr-1.5 mb-px" label="neu" />}
            {label && (
              <>
                <Kind>{label}</Kind> ·{' '}
              </>
            )}
            {own ? 'Deine Liga' : leagues[m.leagueId]?.name} · {timeAgo(m.enteredAt)}
          </ResultRow>
        );
      })}
      {results.length === 0 && (
        <p className="py-4 text-sm text-[#C9CDD3]">Noch keine Resultate. Das erste erscheint hier.</p>
      )}
      {results.length > count && (
        <button type="button" onClick={() => setCount((c) => c + MORE)} className={MORE_BUTTON}>
          Mehr anzeigen
        </button>
      )}
    </RowsBox>
  );
}

/** Die Resultate der gesuchten Person, das neuste zuerst. */
export function FoundResults({ season, found, ...props }) {
  const results = recentResults(season).filter((m) => [m.player1Id, m.player2Id].includes(found.id));
  if (results.length === 0) {
    return (
      <RowsBox>
        <p className="py-4 text-sm text-[#C9CDD3]">Noch kein Resultat in diesem Monat.</p>
      </RowsBox>
    );
  }
  return <ResultList key={found.id} title="Resultate" results={results} season={season} {...props} />;
}

/**
 * Filter wie in der Suche, dazu meine Liga. „Alle“ ist gewählt: So sieht man beim Öffnen alles Neue.
 * Am Monatsanfang fehlen sie, bis es genug Resultate gibt; danach sind jene ohne Resultate ausgegraut.
 * Eine Partie passt, sobald eine der beiden Personen passt.
 */
function useLevelFilter(results, season, me, playersById) {
  const [chosen, setLevel] = useState('all');
  const enough = results.length >= FILTERS_FROM;
  const level = enough ? chosen : 'all';
  const people = results.flatMap((m) => [playersById[m.player1Id], playersById[m.player2Id]]).filter(Boolean);
  const league = myLeague(season, me);
  const filters = enough ? levelFilters(people, me, league) : [];
  const fits = (id) => level === 'all' || Boolean(playersById[id] && fitsLevel(playersById[id], level, me, league));
  return { filters, level, setLevel, fits, keep: (m) => fits(m.player1Id) || fits(m.player2Id) };
}

/** Tab „Ligen“, Ansicht „Resultate“: Fortschritt und alle Resultate des Monats in einer Liste. */
export function ResultsTab({ season, earlier, me, playersById, onSelectMember, onSeen, onBack }) {
  const [seen] = useState(readSeen); // Stand beim Öffnen, damit „Neu“ stehen bleibt, solange man schaut
  const results = recentResults(season);
  const { filters, level, setLevel, fits, keep } = useLevelFilter(results, season, me, playersById);
  const lastWinner = season.lastWinner;
  const winner = lastWinner && fits(lastWinner.playerId) ? lastWinner : null;
  // Auch ohne Resultate gilt der Sieg im Vormonat danach als angeschaut
  const latest = results[0]?.enteredAt ?? (lastWinner && season.createdAt.toISOString());
  useEffect(() => {
    if (!latest) return;
    saveSeen(latest);
    onSeen(latest);
  }, [latest, onSeen]);

  const fresh = new Set(seen ? newResults(season, me, seen).map((m) => m.id) : []);
  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-label="Zurück zu den Ligen"
        onClick={onBack}
        className="flex items-center gap-2.5 px-0.5 py-1 text-lg font-bold text-[#F3F4F6]"
      >
        <span aria-hidden="true" className="text-[#DE754B]">
          ←
        </span>
        Resultate
      </button>
      <RowsBox>
        <ProgressBar season={season} />
      </RowsBox>
      {filters.length > 0 && <LevelFilter filters={filters} level={level} onChange={setLevel} />}
      <ResultList
        key={level}
        results={results.filter(keep)}
        {...{ winner, season, earlier, me, playersById, onSelectMember, fresh }}
      />
    </div>
  );
}
