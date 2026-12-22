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

function Name({ player, won, alignRight, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => player && onSelect?.(player.id)}
      className={`min-w-0 truncate py-2.5 ${alignRight ? 'text-right' : 'text-left'} ${
        won ? 'font-extrabold text-[#F3F4F6]' : 'font-medium text-[#9CA3AF]'
      }`}
    >
      {player?.nickname || 'Ehemaliges Mitglied'}
    </button>
  );
}

/** „Meine Spiele“, unter den eigenen Partien: was in der ganzen KONGLeague gespielt wurde. Nur zum Ansehen. */
export function RecentResults({ season, playersById, onSelectMember }) {
  const [count, setCount] = useState(FIRST);
  const results = recentResults(season);
  const leagueNames = Object.fromEntries(season.leagues.map((l) => [l.id, l.name]));
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-bold text-[#9CA3AF]">Vergangene Spiele aus allen Ligen</h2>
      <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] px-3.5 text-[13px]">
        {results.length === 0 && (
          <p className="py-3 text-xs text-[#9CA3AF]">Im {monthName(season.month)} gibt es noch keine Resultate.</p>
        )}
        {results.slice(0, count).map((m) => (
          <div
            key={m.id}
            className="grid grid-cols-[3rem_1fr_auto_1fr] items-center gap-2 border-[#24272D] not-first:border-t"
          >
            <span className="text-[11px] whitespace-nowrap text-[#8E95A2]">{leagueNames[m.leagueId]}</span>
            <Name player={playersById[m.player1Id]} won={m.score1 > m.score2} alignRight onSelect={onSelectMember} />
            <span className="font-black whitespace-nowrap text-[#F4ECC2] tabular-nums">
              {m.score1} : {m.score2}
            </span>
            <Name player={playersById[m.player2Id]} won={m.score2 > m.score1} onSelect={onSelectMember} />
          </div>
        ))}
        {results.length > count && (
          <button
            type="button"
            onClick={() => setCount((c) => c + MORE)}
            className="w-full border-t border-[#24272D] py-2.5 text-xs font-extrabold text-[#DE754B]"
          >
            Mehr anzeigen
          </button>
        )}
      </div>
    </section>
  );
}
