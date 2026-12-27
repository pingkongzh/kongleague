import { useState } from 'react';
import { leagueProgress } from '../backend/monthOverview';
import { ListDialog } from './ListDialog';
import { ListRow } from './ListRow';
import { NameList } from './ui';

function LeagueBar({ league, playersById, onSelectMember }) {
  const { tier, playerIds, played, total } = league;
  return (
    <li className="py-3">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <b className="text-[#F4ECC2]">Liga {tier}</b>
        <span className={played === 0 ? 'text-xs font-bold text-[#DE754B]' : 'text-xs text-[#8E95A2]'}>
          {played === 0 ? 'Noch kein Spiel' : `${played} von ${total}`}
        </span>
      </div>
      <div className="my-2 h-1.5 overflow-hidden rounded-full bg-[#2B2F37]" aria-hidden="true">
        <div className="h-full rounded-full bg-[#DE754B]" style={{ width: `${(played / total) * 100}%` }} />
      </div>
      <NameList players={playerIds.map((id) => playersById[id]).filter(Boolean)} onSelect={onSelectMember} />
    </li>
  );
}

/** Zeile im Admin-Tab: wie viele Partien des laufenden Monats gespielt sind, beim Antippen pro Liga. */
export function MonthProgress({ running, month, playersById, onSelectMember }) {
  const [open, setOpen] = useState(false);
  if (!running) return null;
  const leagues = leagueProgress(running);
  const played = leagues.reduce((sum, l) => sum + l.played, 0);
  const total = leagues.reduce((sum, l) => sum + l.total, 0);
  return (
    <>
      <ListRow label="Gespielt" value={`${played} von ${total} Spielen`} onClick={() => setOpen(true)} />
      {open && (
        <ListDialog title={`Spiele im ${month}`} onClose={() => setOpen(false)}>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl leading-none font-black text-[#F4ECC2]">{played}</span>
              <span className="text-sm font-bold text-[#8E95A2]">von {total} Spielen</span>
            </div>
            <p className="mt-2 text-xs text-[#9CA3AF]">Zuerst die Ligen, in denen noch am wenigsten läuft.</p>
          </div>
          <ul className="divide-y divide-[#24272D] border-t border-[#24272D]">
            {leagues.map((league) => (
              <LeagueBar key={league.id} league={league} playersById={playersById} onSelectMember={onSelectMember} />
            ))}
          </ul>
        </ListDialog>
      )}
    </>
  );
}
