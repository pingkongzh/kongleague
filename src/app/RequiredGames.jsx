import { useState } from 'react';
import { CloseButton } from '../components/CloseButton';
import { WhatsAppActionButton } from '../components/WhatsApp';
import { lastOnlineText } from '../backend/memberActivity';
import { isQuiet, nameList, openRequiredGames, outOfReach, reminderText } from '../backend/requiredGames';
import { useRunningMonth } from '../backend/useRunningMonth';
import { monthPhase, zurichParts } from '../rules/deadlines';
import { monthName } from './MonthTab';

function Row({ entry, lastOnline, message, onSelect }) {
  const { player, missing, opponents } = entry;
  const impossible = outOfReach(entry);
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
            {impossible ? 'nicht mehr möglich' : `noch ${missing} ${missing === 1 ? 'Spiel' : 'Spiele'}`}
          </span>
        </div>
        {opponents.length > 0 && (
          <div className="mt-0.5 text-[11px] text-[#8E95A2]">Offen gegen {nameList(opponents)}</div>
        )}
        {isQuiet(lastOnline) && (
          <div className="mt-0.5 text-[11px] text-[#8E95A2]">
            Online <span className="text-[#F4ECC2]">{lastOnlineText(lastOnline)}</span>
          </div>
        )}
      </div>
      {!impossible && (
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
 * Kleiner Knopf im Admin-Tab: wem noch Pflichtspiele fehlen. Nur ab dem 20. bis zur Resultatsperre, vorher ist es zu
 * früh und danach zeigt die Gruppen-Vorschau, wer sie nicht erreicht hat.
 */
export function RequiredGames({ me, players, activeSeason, lastOnline, onSelectMember }) {
  const [open, setOpen] = useState(false);
  const phase = activeSeason ? monthPhase(new Date(), activeSeason.deadlines) : 'open';
  const visible = phase === 'planning' || phase === 'rosterFrozen';
  const running = useRunningMonth(visible ? activeSeason.id : null, players);
  if (!visible || !running) return null;

  const entries = openRequiredGames({ players, running });
  const month = monthName(activeSeason.month);
  const deadline = activeSeason.deadlines.resultLock;
  const { day, month: deadlineMonth } = zurichParts(deadline);
  const groups = [
    { title: 'Noch kein Spiel', items: entries.filter((e) => e.played === 0) },
    { title: 'Schon angefangen', items: entries.filter((e) => e.played > 0) },
  ].filter((g) => g.items.length > 0);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full bg-[#14161A] px-3 py-2 text-xs font-bold text-[#9CA3AF] ring-1 ring-[#2B2F37] transition hover:text-[#F4ECC2]"
      >
        Pflichtspiele offen <span className="text-[#DE754B]">({entries.length})</span> <span aria-hidden="true">→</span>
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center"
          onClick={close}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="required-games-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#24272D] bg-[#181A1E]"
          >
            <div className="sticky top-0 flex items-center justify-between bg-[#181A1E] p-4">
              <h2 id="required-games-title" className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
                Pflichtspiele im {month}
              </h2>
              <CloseButton onClick={close} />
            </div>
            <div className="space-y-4 px-4 pb-4">
              {entries.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">Alle haben ihre Pflichtspiele gespielt.</p>
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl leading-none font-black text-[#F4ECC2]">{entries.length}</span>
                  <span className="text-sm font-bold text-[#8E95A2]">
                    {entries.length === 1 ? 'Person' : 'Leuten'} fehlen noch Spiele · bis {day}.{deadlineMonth}., 22:00
                  </span>
                </div>
              )}
              {groups.map(({ title, items }) => (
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
                        message={reminderText({
                          from: me.nickname,
                          entry,
                          month,
                          nextMonth: monthName(activeSeason.month, 1),
                          deadline,
                        })}
                        onSelect={onSelectMember}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
