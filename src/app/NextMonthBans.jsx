import { useState } from 'react';
import { WhatsAppActionButton } from '../components/WhatsApp';
import { lastOnlineText } from '../backend/memberActivity';
import {
  bannedByAdmin,
  isQuiet,
  nameList,
  openRequiredGames,
  outOfReach,
  reminderText,
} from '../backend/requiredGames';
import { monthPhase, zurichParts } from '../rules/deadlines';
import { ListDialog } from './ListDialog';
import { ListRow } from './ListRow';
import { monthName } from './MonthTab';
import { NameList } from './ui';

/** message fehlt, wenn es zum Erinnern zu spät ist oder die Pflichtspiele nicht mehr möglich sind. */
function Row({ entry, final, lastOnline, message, onSelect }) {
  const { player, missing, opponents } = entry;
  const games = `${missing} ${missing === 1 ? 'Spiel' : 'Spiele'}`;
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <div className="text-sm font-bold text-[#F3F4F6]">
          <button
            type="button"
            onClick={() => onSelect?.(player.id)}
            className="mr-2 text-left break-words underline decoration-[#DE754B]/45 underline-offset-2"
          >
            {player.nickname}
          </button>
          <span className="text-xs whitespace-nowrap text-[#DE754B]">
            {message && `noch ${games}`}
            {!message && (final ? `${games} zu wenig` : 'nicht mehr möglich')}
          </span>
        </div>
        {message && opponents.length > 0 && (
          <div className="mt-0.5 text-[11px] text-[#8E95A2]">Offen gegen {nameList(opponents)}</div>
        )}
        {isQuiet(lastOnline) && (
          <div className="mt-0.5 text-[11px] text-[#8E95A2]">
            Online <span className="text-[#F4ECC2]">{lastOnlineText(lastOnline)}</span>
          </div>
        )}
      </div>
      {message && (
        <WhatsAppActionButton
          phone={player.phone}
          message={message}
          label="Erinnern"
          tone="outline"
          title={`${player.nickname} per WhatsApp erinnern`}
        />
      )}
    </li>
  );
}

/**
 * Zeile im Admin-Tab: wer im kommenden Monat gesperrt ist. Ab dem 20. alle, denen Stand heute Pflichtspiele fehlen, mit
 * Erinnerung per WhatsApp; vorher ist es dafür zu früh. Ab der Resultatsperre steht die Liste fest. Wen ein Admin
 * gesperrt hat, steht immer dabei.
 */
export function NextMonthBans({ me, players, activeSeason, running, activeMemberIds, lastOnline, onSelectMember }) {
  const [open, setOpen] = useState(false);
  const phase = activeSeason ? monthPhase(new Date(), activeSeason.deadlines) : 'open';
  const counting = phase !== 'open';
  const byAdmin = bannedByAdmin(players, activeMemberIds);
  if (!activeSeason || (counting ? !running : byAdmin.length === 0)) return null;

  const final = phase === 'resultsLocked';
  const entries = counting ? openRequiredGames({ players, running }) : [];
  const total = entries.length + byAdmin.length;
  const month = monthName(activeSeason.month);
  const nextMonth = monthName(activeSeason.month, 1);
  const deadline = activeSeason.deadlines.resultLock;
  const { day, month: deadlineMonth } = zurichParts(deadline);
  const groups = final
    ? [{ title: 'Pflichtspiele nicht erreicht', items: entries }]
    : [
        { title: 'Noch kein Spiel', items: entries.filter((e) => e.played === 0) },
        { title: 'Schon angefangen', items: entries.filter((e) => e.played > 0) },
      ];
  const close = () => setOpen(false);

  return (
    <>
      <ListRow
        label={`Im ${nextMonth} gesperrt`}
        value={final || !counting ? total : `${total}, Stand heute`}
        highlight
        onClick={() => setOpen(true)}
      />
      {open && (
        <ListDialog title={`Im ${nextMonth} gesperrt`} onClose={close}>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl leading-none font-black text-[#F4ECC2]">{total}</span>
              <span className="text-sm font-bold text-[#8E95A2]">
                {total === 1 ? 'Person' : 'Leute'}
                {counting && !final && ', Stand heute'}
              </span>
            </div>
            {counting && !final && entries.length > 0 && (
              <p className="mt-2 text-xs text-[#9CA3AF]">
                Wer die Pflichtspiele bis {day}.{deadlineMonth}., 22:00 noch spielt, ist im {nextMonth} dabei.
              </p>
            )}
          </div>
          {byAdmin.length > 0 && (
            <div>
              <div className="text-xs font-bold text-[#F4ECC2]">Von einem Admin gesperrt ({byAdmin.length})</div>
              <NameList players={byAdmin} onSelect={onSelectMember} />
            </div>
          )}
          {groups
            .filter((g) => g.items.length > 0)
            .map(({ title, items }) => (
              <div key={title}>
                <div className="text-xs font-bold text-[#F4ECC2]">
                  {title} ({items.length})
                </div>
                <ul className="mt-1 divide-y divide-[#24272D]">
                  {items.map((entry) => (
                    <Row
                      key={entry.player.id}
                      entry={entry}
                      lastOnline={lastOnline?.[entry.player.id]}
                      final={final}
                      message={
                        final || outOfReach(entry)
                          ? null
                          : reminderText({ from: me.nickname, entry, month, nextMonth, deadline })
                      }
                      onSelect={onSelectMember}
                    />
                  ))}
                </ul>
              </div>
            ))}
        </ListDialog>
      )}
    </>
  );
}
