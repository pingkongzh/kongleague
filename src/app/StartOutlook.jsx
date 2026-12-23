import { PlayerAvatar } from '../components/PlayerAvatar';
import { startOutlook } from '../backend/monthStart';
import { requiredGames } from '../rules/ranking';
import { KongScene } from './KongScene';
import { CLIMB_SECONDS, climbAt, useMotionTime } from './kongMotion';

function countdownText(days) {
  if (days === 0) return 'bald geht es los';
  return days === 1 ? 'noch 1 Tag' : `noch ${days} Tage`;
}

function ClimbingKong({ days }) {
  const t = useMotionTime(CLIMB_SECONDS);
  return <KongScene {...climbAt(days, t)} />;
}

/** Vor dem ersten Monat: z. B. „Deine Januar-Vorschau“ nach heutigem Stand, mit Countdown und kletterndem Kong. */
export function StartOutlook({ players, meId, month, onSelectMember }) {
  const outlook = startOutlook({ players, meId });
  if (!outlook) return null;
  const { days, tier, mates } = outlook;
  const groupSize = mates.length + 1;
  const required = requiredGames(groupSize);
  return (
    <section className="overflow-hidden rounded-2xl border border-[#24272D] bg-[#181A1E]">
      <div className="relative h-[176px] overflow-hidden border-b border-[#24272D] bg-[#0C0D10]">
        <div className="absolute inset-y-0 -right-5 w-[250px] max-[379px]:-right-12 max-[339px]:-right-[72px]">
          <ClimbingKong days={days} />
        </div>
        <div className="relative flex h-full flex-col items-start justify-center gap-1.5 pl-4">
          <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine {month}-Vorschau</span>
          <span className="text-3xl leading-none font-black text-[#F4ECC2]">Liga {tier}</span>
          <span className="text-[13px] font-bold text-[#8E95A2]">{groupSize}er-Gruppe</span>
          <span className="mt-0.5 rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#F4ECC2]">
            Stand heute, {countdownText(days)}
          </span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-extrabold text-[#F4ECC2]">Deine {mates.length} Spiele gegen</span>
          <span className="rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#DE754B]">
            {required} davon Pflicht
          </span>
        </div>
        {/* Alle Karten in einer Reihe, nur vier auf schmalen Handys in zwei */}
        <div
          className={`grid auto-cols-fr gap-2 ${mates.length === 4 ? 'grid-cols-2 min-[360px]:grid-cols-4' : 'grid-flow-col'}`}
        >
          {mates.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectMember?.(p.id)}
              className="flex min-w-0 flex-col items-center rounded-xl bg-[#24272D]/70 px-1.5 pt-3 pb-2.5 hover:bg-[#24272D]"
            >
              <PlayerAvatar player={p} sizeClass="h-14 w-14 text-lg" />
              <span className="mt-2 max-w-full truncate text-[13px] font-bold text-[#F3F4F6]">{p.nickname}</span>
              {p.sttClass && (
                <span className="max-w-full truncate text-[11px] font-semibold text-[#9CA3AF]">{p.sttClass}</span>
              )}
            </button>
          ))}
        </div>
        <p className="pt-1 text-center text-[13px] font-semibold text-balance text-[#C9CCD3]">
          Bis zum Start kann sich noch alles ändern.
        </p>
      </div>
    </section>
  );
}
