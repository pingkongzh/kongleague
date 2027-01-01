import { useEffect, useState } from 'react';
import { groupWins } from '../backend/leagueWinner';
import { matchesName, matchesOf } from '../backend/memberSearch';
import { sttRank } from '../rules/placement';
import { Level, ProgressBar, ResultRow, RowsBox, recentResults, timeAgo } from './RecentResults';
import { useHoldUpdate } from './appUpdate';
import { monthName } from './MonthTab';
import { nameLink } from './nameLink';
import { SearchButton, SearchField } from './SearchField';

const FIRST = 8;
const MORE = 10;
const WEEK = 7 * 86_400_000;
const TOP_HIGHLIGHTS = 3; // so viele stehen offen da, der Rest klappt auf; beides mit dem Sieg in Liga 1
const MAX_HIGHLIGHTS = 10;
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

/** Wer eine Partie gewonnen hat; null ohne Resultat, bei einem Forfait oder solange man uneinig ist. */
function realWinner(m) {
  if (m.score1 === null || m.score2 === null || m.status === 'disputed' || m.forfeitBy) return null;
  return m.score1 > m.score2 ? m.player1Id : m.player2Id;
}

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
function allHighlights(results, playersById, season) {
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

/** Die Highlights der letzten sieben Tage: zuerst `top` verschiedene Arten, die wichtigste zuerst, dann die neusten. */
export function highlights(season, playersById, { top = TOP_HIGHLIGHTS, max = MAX_HIGHLIGHTS, now = new Date() } = {}) {
  const week = recentResults(season).filter((m) => now - new Date(m.enteredAt) < WEEK);
  const all = allHighlights(week, playersById, season);
  const first = firstOfEachKind(all).slice(0, top);
  return [...first, ...all.filter((h) => !first.includes(h))].slice(0, max);
}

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

function WinnerRow({ title, player, onSelectMember, children }) {
  return (
    <div className="py-3">
      <div className="text-[11px] font-bold text-[#DE754B]">{title}</div>
      <p className="mt-1 text-sm leading-5 text-[#C9CDD3]">
        <span className="whitespace-nowrap">
          <Name player={player} onSelect={onSelectMember} /> {player && <Level player={player} />}
        </span>{' '}
        {children}
      </p>
    </div>
  );
}

/** Zuoberst in den ersten sieben Tagen eines Monats: wer Liga 1 im Vormonat gewonnen hat. */
function WinnerHighlight({ winner, playersById, onSelectMember }) {
  return (
    <WinnerRow title="Sieg in Liga 1" player={playersById[winner.playerId]} onSelectMember={onSelectMember}>
      gewinnt den {monthName(winner.month)}
    </WinnerRow>
  );
}

/** „Gruppensieg in Liga 5“, sobald niemand mehr aufholen kann. */
function GroupWinHighlight({ playerId, leagueName, playersById, onSelectMember }) {
  return (
    <WinnerRow title={`${GROUP_WIN} in ${leagueName}`} player={playersById[playerId]} onSelectMember={onSelectMember}>
      gewinnt die Gruppe
    </WinnerRow>
  );
}

/** Ein Höhepunkt: „Mika gewinnt gegen Noa“, rechts die Sätze, bei den Namen die Klassierung. */
function Highlight({ kind, match: m, season, leagueName, playersById, onSelectMember }) {
  const perfect = isPerfect(kind);
  const firstWon = m.score1 > m.score2;
  const [winner, loser] = firstWon ? [m.player1Id, m.player2Id] : [m.player2Id, m.player1Id];
  const person = (id) => (
    <span className="whitespace-nowrap">
      <Name player={playersById[id]} onSelect={onSelectMember} /> <Level player={playersById[id]} />
    </span>
  );
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold text-[#DE754B]">
          {kind} in {leagueName}
        </div>
        <p className="mt-1 text-sm leading-5 text-[#C9CDD3]">
          {person(winner)} gewinnt {perfect ? allGames(m, season) : <>gegen {person(loser)}</>}
        </p>
      </div>
      {!perfect && (
        <span className="shrink-0 text-sm font-bold whitespace-nowrap text-[#F4ECC2] tabular-nums">
          {Math.max(m.score1, m.score2)} : {Math.min(m.score1, m.score2)}
        </span>
      )}
    </div>
  );
}

function Dot({ className = 'h-1.5 w-1.5', color = 'bg-[#DE754B]' }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full ${color} ${className}`} />;
}

/** Oranger Punkt für Neues, mit Text für Vorleseprogramme. */
export function NewDot({ className = '', label = 'neue Resultate', color }) {
  return (
    <>
      <Dot className={`h-1.5 w-1.5 ${className}`} color={color} />
      <span className="sr-only"> {label} </span>
    </>
  );
}

/** „neu“ im Menü bei „Ligen“. narrow: Auf sehr schmalen Handys fehlt mit vier Tabs der Platz, dort steht ein Punkt. active: dunkel auf dem orangen Tab. */
export function NewBadge({ narrow = false, active = false }) {
  return (
    <>
      <span
        className={`caps-pill -my-1 ml-1.5 rounded-full px-1.5 text-[0.72em] tracking-wide uppercase [--pill-beside:1.39em] [--pill-h:1.89em] ${
          active ? 'bg-[#060708]/15 text-[#060708]' : 'bg-[#DE754B]/20 text-[#DE754B]'
        } ${narrow ? 'max-[375px]:hidden' : ''}`}
      >
        <span className="sr-only">, </span>
        neu
      </span>
      {narrow && (
        <NewDot className="mb-0.5 ml-1.5 min-[375px]:hidden" label="neu" color={active ? 'bg-[#060708]' : undefined} />
      )}
    </>
  );
}

const MORE_BUTTON = 'w-full py-2.5 text-xs font-extrabold text-[#DE754B]';
const SHORT = 'block min-w-0 truncate text-[13px] font-normal text-[#9CA3AF]';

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

function Badge({ children }) {
  return (
    <span className="caps-pill shrink-0 rounded-full bg-[#8E95A2]/20 px-2.5 text-[11px] tracking-wide text-[#F4ECC2] uppercase [--pill-beside:13px] [--pill-h:22px]">
      {children}
    </span>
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

/** Das Highlight in einem Satz: „Noa D2 schlägt Mika D1 3:2“, „Noa D2 gewinnt Liga 5“, „… alle 3 Spiele“. */
function ShortHighlight({ kind, match: m, groupWinner, season, playersById }) {
  const person = (id) => <ShortName levelIfRoom player={playersById[id]} />;
  const winner = groupWinner || realWinner(m);
  const loser = winner === m.player1Id ? m.player2Id : m.player1Id;
  return (
    <span className={SHORT}>
      {person(winner)} {groupWinner && <>gewinnt {season.leagues.find((l) => l.id === m.leagueId).name}</>}
      {isPerfect(kind) && <>gewinnt {allGames(m, season)}</>}
      {!groupWinner && !isPerfect(kind) && (
        <>
          schlägt {person(loser)} {Math.max(m.score1, m.score2)}:{Math.min(m.score1, m.score2)}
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

/**
 * Zeile zu den Resultaten, in „Meine Spiele“ und „Ligen“ gleich, immer nur ein Satz: „Highlight“ mit dem wichtigsten
 * neuen Highlight, sonst „2 neu“ mit dem letzten Resultat. Ohne Neues: „Alle Resultate“.
 * winner: Sieg in Liga 1 im Vormonat, solange neu; er geht den anderen Highlights vor.
 */
export function ResultsRow({ results, winner = null, season, playersById, onOpen }) {
  const [last] = results;
  const [top] = firstOfEachKind(allHighlights(results, playersById, season));
  const isHighlight = Boolean(winner || top);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-2.5 rounded-3xl border border-[#24272D] bg-[#181A1E] px-3.5 py-3.5 text-left text-sm font-bold text-[#F3F4F6] transition hover:bg-[#1D2025]"
    >
      <span className="flex min-w-0 flex-1 items-baseline gap-2.5">
        {last || winner ? (
          <Badge>
            {isHighlight ? 'Highlight' : `${results.length} neu`}
            <span className="sr-only"> bei den Resultaten </span>
          </Badge>
        ) : (
          'Alle Resultate'
        )}
        {winner && <ShortWinner winner={winner} playersById={playersById} />}
        {!winner && top && <ShortHighlight {...top} season={season} playersById={playersById} />}
        {!isHighlight && last && <ShortResult match={last} playersById={playersById} />}
      </span>
      <span aria-hidden="true" className="text-[#DE754B]">
        →
      </span>
    </button>
  );
}

const BoxTitle = ({ children }) => <h2 className="pt-4 pb-3 text-sm font-black text-[#F4ECC2]">{children}</h2>;

/** Resultate in einer Box, zuerst ein paar, der Rest auf Wunsch. fresh: Partien mit „neu“-Punkt. */
function ResultList({ title, results, season, me, playersById, onSelectMember, fresh = new Set() }) {
  const [count, setCount] = useState(FIRST);
  const leagues = Object.fromEntries(season.leagues.map((l) => [l.id, l]));
  return (
    <RowsBox>
      <BoxTitle>{title}</BoxTitle>
      {results.slice(0, count).map((m) => {
        const own = leagues[m.leagueId]?.playerIds.includes(me.id);
        return (
          <ResultRow key={m.id} match={m} playersById={playersById} onSelectMember={onSelectMember}>
            {fresh.has(m.id) && <NewDot className="mr-1.5 mb-px" label="neu" />}
            {own ? 'Deine Liga' : leagues[m.leagueId]?.name} · {timeAgo(m.enteredAt)}
          </ResultRow>
        );
      })}
      {results.length > count && (
        <button type="button" onClick={() => setCount((c) => c + MORE)} className={MORE_BUTTON}>
          Mehr anzeigen
        </button>
      )}
    </RowsBox>
  );
}

/** Die Resultate der gesuchten Leute, das neuste zuerst. */
export function FoundResults({ season, query, playersById, ...props }) {
  const results = matchesOf(recentResults(season), playersById, query);
  const isKnown = season.leagues.some((l) => l.playerIds.some((id) => matchesName(playersById[id], query)));
  if (results.length === 0) {
    return (
      <RowsBox>
        <p className="py-4 text-sm text-[#C9CDD3]">
          {isKnown ? 'Noch kein Resultat in diesem Monat.' : 'Niemand mit diesem Namen in den Ligen von diesem Monat.'}
        </p>
      </RowsBox>
    );
  }
  return (
    <ResultList key={query} title="Resultate" results={results} season={season} playersById={playersById} {...props} />
  );
}

/** Tab „Ligen“, Ansicht „Resultate“: Fortschritt, Höhepunkte und alle Resultate des Monats, das neuste zuerst. */
export function ResultsTab({ season, me, playersById, onSelectMember, onSeen, onBack }) {
  const [query, setQuery] = useState(null); // null: Suchfeld zu
  const searching = Boolean(query?.trim());
  useHoldUpdate(searching);
  const [allOpen, setAllOpen] = useState(false);
  const [seen] = useState(readSeen); // Stand beim Öffnen, damit „Neu“ stehen bleibt, solange man schaut
  const results = recentResults(season);
  const winner = season.lastWinner;
  // Auch ohne Resultate gilt der Sieg im Vormonat danach als angeschaut
  const latest = results[0]?.enteredAt ?? (winner && season.createdAt.toISOString());
  useEffect(() => {
    if (!latest) return;
    saveSeen(latest);
    onSeen(latest);
  }, [latest, onSeen]);

  const leagues = Object.fromEntries(season.leagues.map((l) => [l.id, l]));
  const fresh = new Set(seen ? newResults(season, me, seen).map((m) => m.id) : []);
  const taken = winner ? 1 : 0;
  const topCount = TOP_HIGHLIGHTS - taken;
  const top = highlights(season, playersById, { top: topCount, max: MAX_HIGHLIGHTS - taken });
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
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
        <SearchButton open={query !== null} onClick={() => setQuery(query === null ? '' : null)} />
      </div>
      {query !== null && (
        <SearchField autoFocus value={query} onChange={setQuery} label="Name suchen" placeholder="Name suchen" />
      )}
      {searching && <FoundResults {...{ season, query, me, playersById, onSelectMember }} />}
      {!searching && (
        <RowsBox>
          <ProgressBar season={season} />
        </RowsBox>
      )}
      {!searching && (winner || top.length > 0) && (
        <RowsBox>
          <BoxTitle>Highlights</BoxTitle>
          {winner && <WinnerHighlight winner={winner} playersById={playersById} onSelectMember={onSelectMember} />}
          {top.slice(0, allOpen ? undefined : topCount).map((h) => {
            const shared = { leagueName: leagues[h.match.leagueId]?.name, playersById, onSelectMember };
            return h.groupWinner ? (
              <GroupWinHighlight key={h.match.id} playerId={h.groupWinner} {...shared} />
            ) : (
              <Highlight key={h.match.id} {...h} season={season} {...shared} />
            );
          })}
          {top.length > topCount && (
            <button type="button" aria-expanded={allOpen} onClick={() => setAllOpen((o) => !o)} className={MORE_BUTTON}>
              {allOpen ? 'Weniger anzeigen' : `${top.length - topCount} weitere anzeigen`}
            </button>
          )}
        </RowsBox>
      )}
      {!searching && results.length === 0 && (
        <RowsBox>
          <p className="py-4 text-sm text-[#C9CDD3]">Noch keine Resultate. Das erste erscheint hier.</p>
        </RowsBox>
      )}
      {!searching && results.length > 0 && (
        <ResultList title="Alle Resultate" {...{ results, season, me, playersById, onSelectMember, fresh }} />
      )}
    </div>
  );
}
