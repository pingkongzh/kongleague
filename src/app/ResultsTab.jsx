import { useEffect, useState } from 'react';
import { sttRank } from '../rules/placement';
import { ProgressBar, ResultRow, RowsBox, recentResults, timeAgo } from './RecentResults';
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

/** Ein Höhepunkt; wer verloren hat, wird bei einer Überraschung nicht genannt. */
function Highlight({ kind, match: m, leagueName, playersById, onSelectMember }) {
  const name = (id) => <Name player={playersById[id]} onSelect={onSelectMember} />;
  const [winner, loser] = m.score1 > m.score2 ? [m.player1Id, m.player2Id] : [m.player2Id, m.player1Id];
  return (
    <div className="py-3">
      <div className="text-[11px] font-bold text-[#DE754B]">
        {kind} in {leagueName}
      </div>
      <p className="mt-1 text-sm leading-5 text-[#C9CDD3]">
        {kind === 'Krimi' ? (
          <>
            {name(m.player1Id)} und {name(m.player2Id)} über fünf Sätze
          </>
        ) : (
          <>
            {name(winner)} ({playersById[winner].sttClass}) gewinnt gegen {playersById[loser].sttClass}
          </>
        )}
      </p>
    </div>
  );
}

export function NewDot({ className = '' }) {
  return (
    <>
      <span aria-hidden="true" className={`inline-block h-1.5 w-1.5 rounded-full bg-[#DE754B] ${className}`} />
      <span className="sr-only"> neue Resultate</span>
    </>
  );
}

/** Skizze: drei Gestaltungen für den Wechsel zwischen Tabelle und Resultaten (design 1 bis 3). */
export function StandingsSwitch({ view, onChange, newCount, design }) {
  const results = view === 'results';
  const title = 'text-lg font-bold';
  if (design === 1) {
    return (
      <div className="flex items-baseline gap-4 px-0.5 pt-1">
        {[
          ['table', 'Tabelle'],
          ['results', 'Resultate'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => onChange(id)}
            className={`${title} ${view === id ? 'text-[#F3F4F6]' : 'text-[#6B7280]'}`}
          >
            {label}
            {id === 'results' && newCount > 0 && <NewDot className="mb-2 ml-1" />}
          </button>
        ))}
      </div>
    );
  }
  if (design === 2) {
    return (
      <div className="flex items-center justify-between px-0.5 pt-1">
        <h2 className={`${title} text-[#F3F4F6]`}>{results ? 'Resultate' : 'Tabelle'}</h2>
        <button
          type="button"
          onClick={() => onChange(results ? 'table' : 'results')}
          className="flex items-center gap-1.5 py-1.5 text-sm font-semibold text-[#DE754B]"
        >
          {!results && newCount > 0 && <NewDot />}
          {results ? 'Tabelle' : 'Resultate'}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    );
  }
  if (results) {
    return (
      <button
        type="button"
        onClick={() => onChange('table')}
        className={`flex items-center gap-2.5 px-0.5 pt-1 ${title} text-[#F3F4F6]`}
      >
        <span aria-hidden="true" className="text-[#DE754B]">
          ←
        </span>
        Resultate
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onChange('results')}
      className="flex w-full items-center gap-2.5 rounded-2xl border border-[#24272D] bg-[#181A1E] px-3.5 py-3.5 text-left text-sm font-bold text-[#F3F4F6]"
    >
      {newCount > 0 && <NewDot />}
      <span className="flex-1">
        {newCount > 0 ? `${newCount} ${newCount === 1 ? 'neues Resultat' : 'neue Resultate'}` : 'Alle Resultate'}
      </span>
      <span aria-hidden="true" className="text-[#DE754B]">
        →
      </span>
    </button>
  );
}

/** Alle Resultate des Monats, das neuste zuerst. variant: 'box' = Höhepunkte oben, 'tag' = Wort in der Zeile. */
export function ResultsTab({ season, me, playersById, onSelectMember, onSeen, variant = 'box' }) {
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
  const top = variant === 'box' ? highlights(season, playersById) : [];
  return (
    <div className="space-y-3">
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
            const kind = variant === 'tag' && highlightKind(m, playersById);
            const own = leagues[m.leagueId]?.playerIds.includes(me.id);
            return (
              <ResultRow key={m.id} match={m} playersById={playersById} onSelectMember={onSelectMember}>
                {fresh.has(m.id) && <NewDot className="mr-1.5 mb-px" />}
                {own ? 'Deine Liga' : leagues[m.leagueId]?.name} · {timeAgo(m.enteredAt)}
                {kind && <span className="font-bold text-[#DE754B]"> · {kind}</span>}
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
