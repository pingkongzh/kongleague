import { useEffect, useState } from 'react';
import { sttRank } from '../rules/placement';
import { Level, ProgressBar, ResultRow, RowsBox, recentResults, timeAgo } from './RecentResults';
import { nameLink } from './nameLink';

const FIRST = 8;
const MORE = 10;
const WEEK = 7 * 86_400_000;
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

/** „Krimi“ bei 3:2, „Überraschung“ beim Sieg gegen eine deutlich höhere Klassierung, sonst null. */
export function highlightKind(m, playersById) {
  // Uneinig zählt erst, wenn ein Admin entschieden hat; ein Forfait wurde nicht gespielt
  if (m.status === 'disputed' || m.forfeitBy) return null;
  const [winner, loser] = m.score1 > m.score2 ? [m.player1Id, m.player2Id] : [m.player2Id, m.player1Id];
  const [w, l] = [playersById[winner], playersById[loser]];
  if (w && l && sttRank(l.sttClass) - sttRank(w.sttClass) >= SURPRISE) return 'Überraschung';
  return Math.abs(m.score1 - m.score2) === 1 ? 'Krimi' : null;
}

/** Je die neuste Überraschung und der neuste Krimi der letzten sieben Tage. */
export function highlights(season, playersById, now = new Date()) {
  const week = recentResults(season).filter((m) => now - new Date(m.enteredAt) < WEEK);
  return ['Überraschung', 'Krimi']
    .map((kind) => ({ kind, match: week.find((m) => highlightKind(m, playersById) === kind) }))
    .filter((h) => h.match);
}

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

/** Ein Höhepunkt: „Mika gewinnt gegen Noa“, rechts die Sätze, bei den Namen die Klassierung. */
function Highlight({ kind, match: m, leagueName, playersById, onSelectMember }) {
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
          {person(winner)} gewinnt gegen {person(loser)}
        </p>
      </div>
      <span className="shrink-0 text-sm font-bold whitespace-nowrap text-[#F4ECC2] tabular-nums">
        {Math.max(m.score1, m.score2)} : {Math.min(m.score1, m.score2)}
      </span>
    </div>
  );
}

function Dot({ className = 'h-1.5 w-1.5' }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full bg-[#DE754B] ${className}`} />;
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

const newText = (n) => (n === 1 ? '1 neues Resultat' : `${n} neue Resultate`);

/** Zeile über der Tabelle, die zu den Resultaten führt: „2 neue Resultate“, sonst „Alle Resultate“. */
export function ResultsRow({ newCount, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-2.5 rounded-3xl border border-[#24272D] bg-[#181A1E] px-3.5 py-3.5 text-left text-sm font-bold text-[#F3F4F6] transition hover:bg-[#1D2025]"
    >
      {newCount > 0 && <Dot />}
      <span className="flex-1">{newCount > 0 ? newText(newCount) : 'Alle Resultate'}</span>
      <span aria-hidden="true" className="text-[#DE754B]">
        →
      </span>
    </button>
  );
}

/** Teaser zuoberst in „Meine Spiele“, nur wenn es Neues gibt: eine flache Zeile mit Anzahl und neustem Resultat. */
export function ResultsTeaser({ results, playersById, onOpen }) {
  if (results.length === 0) return null;
  const [m] = results;
  const [winner, loser] = m.score1 > m.score2 ? [m.player1Id, m.player2Id] : [m.player2Id, m.player1Id];
  const name = (id) => playersById[id]?.nickname || 'Ehemaliges Mitglied';
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[50px] w-full items-center gap-2.5 rounded-3xl border border-[#24272D] bg-[#181A1E] px-3.5 text-left text-sm transition hover:bg-[#1D2025]"
    >
      <Dot />
      <span className="flex min-w-0 flex-1 items-baseline gap-2.5">
        <b className="shrink-0 text-[#F3F4F6]">{newText(results.length)}</b>
        <span className="truncate text-xs text-[#9CA3AF]">
          {m.forfeitBy ? `${name(winner)} – ${name(loser)}, Forfait` : `${name(winner)} schlägt ${name(loser)}`}
        </span>
      </span>
      <span aria-hidden="true" className="font-extrabold text-[#DE754B]">
        →
      </span>
    </button>
  );
}

/** Tab „Tabelle“, Ansicht „Resultate“: Fortschritt, Höhepunkte und alle Resultate des Monats, das neuste zuerst. */
export function ResultsTab({ season, me, playersById, onSelectMember, onSeen, onBack }) {
  const [count, setCount] = useState(FIRST);
  const [seen] = useState(readSeen); // Stand beim Öffnen, damit „Neu“ stehen bleibt, solange man schaut
  const results = recentResults(season);
  const latest = results[0]?.enteredAt;
  useEffect(() => {
    if (!latest) return;
    saveSeen(latest);
    onSeen(latest);
  }, [latest, onSeen]);

  const leagues = Object.fromEntries(season.leagues.map((l) => [l.id, l]));
  const fresh = new Set(seen ? newResults(season, me, seen).map((m) => m.id) : []);
  const top = highlights(season, playersById);
  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-label="Zurück zur Tabelle"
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
      {top.length > 0 && (
        <RowsBox>
          {top.map((h) => (
            <Highlight
              key={h.kind}
              {...h}
              leagueName={leagues[h.match.leagueId]?.name}
              playersById={playersById}
              onSelectMember={onSelectMember}
            />
          ))}
        </RowsBox>
      )}
      {results.length === 0 ? (
        <RowsBox>
          <p className="py-4 text-sm text-[#C9CDD3]">Noch keine Resultate. Das erste erscheint hier.</p>
        </RowsBox>
      ) : (
        <RowsBox>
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
            <button
              type="button"
              onClick={() => setCount((c) => c + MORE)}
              className="w-full py-2.5 text-xs font-extrabold text-[#DE754B]"
            >
              Mehr anzeigen
            </button>
          )}
        </RowsBox>
      )}
    </div>
  );
}
