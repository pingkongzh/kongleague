import { PlayerAvatar } from '../components/PlayerAvatar';
import { startOutlook } from '../backend/monthStart';
import { requiredGames } from '../rules/ranking';
import { KongScene } from './KongScene';
import { CLIMB_SECONDS, climbAt, useMotionTime } from './kongMotion';

const GROUP_SIZE_TEXT = { 3: 'Zu dritt', 4: 'Zu viert', 5: 'Zu fünft' };

function countdownText(days) {
  if (days === 0) return 'bald geht es los';
  return days === 1 ? 'noch 1 Tag' : `noch ${days} Tage`;
}

function ClimbingKong({ days }) {
  const t = useMotionTime(CLIMB_SECONDS);
  return <KongScene {...climbAt(days, t)} />;
}

/** Vor dem ersten Monat: „Deine Liga-Vorschau“ nach heutigem Stand, mit Countdown und kletterndem Kong. */
export function StartOutlook({ players, meId, onSelectMember }) {
  const outlook = startOutlook({ players, meId });
  if (!outlook) return null;
  const { days, tier, mates } = outlook;
  const groupSize = mates.length + 1;
  const required = requiredGames(groupSize);
  return (
    <section className="overflow-hidden rounded-2xl border border-[#24272D] bg-[#181A1E]">
      <div className="relative h-[136px] overflow-hidden border-b border-[#24272D] bg-[#0C0D10]">
        <div className="absolute inset-y-0 -right-5 w-[250px] max-[379px]:-right-12 max-[339px]:-right-16">
          <ClimbingKong days={days} />
        </div>
        <div className="relative flex h-full flex-col items-start justify-center gap-1.5 pl-4">
          <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine Liga-Vorschau</span>
          <span className="text-3xl leading-none font-black text-[#F4ECC2]">Liga {tier}</span>
          <span className="text-[13px] font-bold text-[#8E95A2]">{GROUP_SIZE_TEXT[groupSize]}</span>
          <span className="mt-0.5 rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#F4ECC2]">
            Stand heute, {countdownText(days)}
          </span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-extrabold tracking-wide text-[#F4ECC2] uppercase">
            Deine {mates.length} Spiele gegen
          </span>
          <span className="text-xs font-bold text-[#DE754B]">
            {required} davon {required === 1 ? 'ist' : 'sind'} Pflicht
          </span>
        </div>
        <div className="flex justify-around gap-2">
          {mates.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectMember?.(p.id)}
              className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
            >
              <PlayerAvatar player={p} sizeClass="h-14 w-14 text-lg" />
              <span className="max-w-full truncate text-[13px] font-bold text-[#F3F4F6]">{p.nickname}</span>
              {p.sttClass && (
                <span className="rounded bg-[#0C0D10] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
                  {p.sttClass}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <p className="border-t border-[#DE754B]/45 bg-[#291711] px-4 py-3 text-center text-[13px] font-extrabold text-balance text-[#F4ECC2]">
        Bis zum Start kann sich noch alles ändern.
      </p>
    </section>
  );
}
