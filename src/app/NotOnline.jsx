import { useState } from 'react';
import { WhatsAppActionButton } from '../components/WhatsApp';
import { lastOnlineText, notOnlineSince, showNotOnline, welcomeText } from '../backend/memberActivity';
import { ListDialog } from './ListDialog';
import { ListRow } from './ListRow';
import { monthName } from './MonthTab';
import { nameLink } from './nameLink';

const dayFormatter = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long' });

/**
 * Zeile im Admin-Tab: wer im laufenden Monat spielt, aber seit dem Start nie in der App war. Von der zweiten Woche bis
 * zum 20.; danach zeigt NextMonthBans, wem Spiele fehlen. Wer sich anmeldet, verschwindet aus der Liste.
 */
export function NotOnline({ me, players, activeSeason, activeMemberIds, lastOnline, onSelectMember }) {
  const [open, setOpen] = useState(false);
  if (!activeSeason || !lastOnline || !showNotOnline(activeSeason)) return null;
  const people = notOnlineSince(
    players.filter((p) => activeMemberIds.has(p.id)),
    activeSeason.createdAt,
    lastOnline,
  );
  if (people.length === 0) return null;
  const month = monthName(activeSeason.month);
  return (
    <>
      <ListRow label="Noch nicht online" value={people.length} highlight onClick={() => setOpen(true)} />
      {open && (
        <ListDialog title={`Im ${month} noch nicht online`} onClose={() => setOpen(false)}>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl leading-none font-black text-[#F4ECC2]">{people.length}</span>
              <span className="text-sm font-bold text-[#8E95A2]">{people.length === 1 ? 'Person' : 'Leute'}</span>
            </div>
            <p className="mt-2 text-xs text-[#9CA3AF]">
              Eingeteilt, aber seit dem Start am {dayFormatter.format(activeSeason.createdAt)} nicht in der App.
            </p>
          </div>
          <ul className="divide-y divide-[#24272D] border-t border-[#24272D]">
            {people.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectMember(p.id)}
                    className={`text-left text-sm font-bold break-words text-[#F3F4F6] ${nameLink}`}
                  >
                    {p.nickname}
                  </button>
                  <div className="mt-0.5 text-[11px] text-[#8E95A2]">Online {lastOnlineText(lastOnline[p.id])}</div>
                </div>
                <WhatsAppActionButton
                  phone={p.phone}
                  message={welcomeText({ from: me.nickname, player: p, month })}
                  label="Schreiben"
                  tone="outline"
                  title={`${p.nickname} per WhatsApp schreiben`}
                />
              </li>
            ))}
          </ul>
        </ListDialog>
      )}
    </>
  );
}
