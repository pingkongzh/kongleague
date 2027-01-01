import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { leagueProgress, monthShares, quietestFirst } from '../backend/monthOverview';
import { ListDialog } from './ListDialog';
import { timeAgo } from './RecentResults';
import { NameList } from './ui';

function LeagueBar({ league, playersById, onSelectMember }) {
  const { tier, playerIds, played, total, lastAt } = league;
  return (
    <li className="py-3">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <b className="text-[#F4ECC2]">Liga {tier}</b>
        <span className={played === 0 ? 'text-xs font-bold text-[#DE754B]' : 'text-xs text-[#8E95A2]'}>
          {played === 0 ? 'Noch kein Spiel' : [`${played} von ${total}`, timeAgo(lastAt)].filter(Boolean).join(' · ')}
        </span>
      </div>
      <div className="my-2 h-1.5 overflow-hidden rounded-full bg-[#2B2F37]" aria-hidden="true">
        <div className="h-full rounded-full bg-[#DE754B]" style={{ width: `${(played / total) * 100}%` }} />
      </div>
      <NameList players={playerIds.map((id) => playersById[id]).filter(Boolean)} onSelect={onSelectMember} />
    </li>
  );
}

function ShareBar({ label, unit = '', share: { done, total, percent } }) {
  return (
    <span className="block">
      <span className="flex items-baseline gap-2 text-sm">
        <span className="font-bold text-[#F4ECC2]">{label}</span>
        <span className="ml-auto text-xs whitespace-nowrap text-[#8E95A2]">
          {done} von {total} {unit}
        </span>
        <b className="w-11 text-right whitespace-nowrap text-[#F3F4F6]">{percent} %</b>
      </span>
      <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#2B2F37]">
        <span className="block h-full rounded-full bg-[#DE754B]" style={{ width: `${percent}%` }} />
      </span>
    </span>
  );
}

/** Alle Ligen nebeneinander: je höher gefüllt, desto mehr ihrer Partien sind gespielt. Läuft es anderswo schon, ist die Nummer ohne Spiel orange. */
function LeagueColumns({ leagues }) {
  const begun = leagues.some((l) => l.played > 0);
  return (
    <span className="block">
      <span className="block text-sm font-bold text-[#F4ECC2]">Pro Liga</span>
      <span className="mt-2 flex gap-1">
        {leagues.map(({ id, tier, played, total }) => (
          <span key={id} className="max-w-8 min-w-0 flex-1">
            <span className="sr-only">
              Liga {tier}: {played} von {total}
            </span>
            <span aria-hidden="true" className="flex h-12 items-end overflow-hidden rounded bg-[#2B2F37]">
              <span className="block w-full rounded-t bg-[#DE754B]" style={{ height: `${(played / total) * 100}%` }} />
            </span>
            <span
              aria-hidden="true"
              className={`mt-1 block text-center text-[11px] tabular-nums ${begun && played === 0 ? 'font-bold text-[#DE754B]' : 'text-[#8E95A2]'}`}
            >
              {tier}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

/** Im Admin-Tab: wie viele Partien des laufenden Monats gespielt sind, wie viele Leute ihre Pflichtspiele haben und wie weit jede Liga ist, beim Antippen genauer. */
export function MonthProgress({ running, month, playersById, onSelectMember }) {
  const [open, setOpen] = useState(false);
  if (!running) return null;
  const leagues = leagueProgress(running);
  const { games, required } = monthShares(running);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 px-3 py-4 text-left min-[360px]:gap-3 min-[360px]:px-4"
      >
        <span className="min-w-0 flex-1 space-y-4">
          <ShareBar label="Alle Spiele" share={games} />
          <ShareBar label="Pflicht erfüllt" unit="Leuten" share={required} />
          <LeagueColumns leagues={leagues} />
        </span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
      </button>
      {open && (
        <ListDialog title={`Spiele im ${month}`} onClose={() => setOpen(false)}>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl leading-none font-black text-[#F4ECC2]">{games.done}</span>
              <span className="text-sm font-bold text-[#8E95A2]">von {games.total} Spielen</span>
            </div>
            <p className="mt-2 text-xs text-[#9CA3AF]">Zuerst die Ligen, in denen noch am wenigsten läuft.</p>
          </div>
          <ul className="divide-y divide-[#24272D] border-t border-[#24272D]">
            {quietestFirst(leagues).map((league) => (
              <LeagueBar key={league.id} league={league} playersById={playersById} onSelectMember={onSelectMember} />
            ))}
          </ul>
        </ListDialog>
      )}
    </>
  );
}
