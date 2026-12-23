import { PlayerAvatar } from '../components/PlayerAvatar';
import { KongScene } from './KongScene';
import { CLIMB_SECONDS, climbAt, useMotionTime } from './kongMotion';

export function OutlookTitle() {
  return <span className="block text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine Liga-Vorschau</span>;
}

function ClimbingKong({ days }) {
  const t = useMotionTime(CLIMB_SECONDS);
  return <KongScene {...climbAt(days, t)} />;
}

/**
 * „Deine Liga-Vorschau“: Liga und Countdown neben dem kletternden Kong, darunter die Leute der Liga.
 * days: Tage bis zum neuen Monat (so hoch ist Kong), note: Zeile unter der Liga, pill: Stand und Countdown.
 */
export function LeagueOutlookBox({ days, tier, mates, note, pill, onSelectMember, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#24272D] bg-[#181A1E]">
      <div className="relative h-[136px] overflow-hidden border-b border-[#24272D] bg-[#0C0D10]">
        <div className="absolute inset-y-0 -right-5 w-[250px] max-[379px]:-right-12 max-[339px]:-right-16">
          <ClimbingKong days={days} />
        </div>
        <div className="relative flex h-full flex-col items-start justify-center gap-1.5 pl-4">
          <OutlookTitle />
          <span className="text-3xl leading-none font-black text-[#F4ECC2]">Liga {tier}</span>
          <span className="text-[13px] font-bold text-[#8E95A2]">{note}</span>
          <span className="mt-0.5 rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#F4ECC2]">
            {pill}
          </span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="text-[11px] font-extrabold tracking-wide text-[#F4ECC2] uppercase">Mit dir in der Liga</div>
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
        {children}
      </div>
    </section>
  );
}
