import { PlayerAvatar } from '../components/PlayerAvatar';
import { requiredGames } from '../rules/ranking';
import { KongScene } from './KongScene';
import { CLIMB_SECONDS, climbAt, useMotionTime } from './kongMotion';

export function OutlookTitle() {
  return <span className="block text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine Liga-Vorschau</span>;
}

function ClimbingKong({ days }) {
  const t = useMotionTime(CLIMB_SECONDS);
  return <KongScene {...climbAt(days, t)} />;
}

const SIZE_WORDS = { 3: 'zu dritt', 4: 'zu viert', 5: 'zu fünft' };

/**
 * „Deine Liga-Vorschau“: Liga und Countdown neben dem kletternden Kong, darunter die Spiele, die man hätte.
 * days: Tage bis zum neuen Monat (so hoch ist Kong), change: Auf- oder Abstieg, pill: Stand und Countdown,
 * children: Hinweise unter den Leuten, strip: hervorgehobener Satz zuunterst.
 */
export function LeagueOutlookBox({ days, tier, mates, change, pill, strip, onSelectMember, children }) {
  const games = mates.length;
  const required = requiredGames(games + 1);
  const size = SIZE_WORDS[games + 1];
  return (
    <section className="overflow-hidden rounded-2xl border border-[#24272D] bg-[#181A1E]">
      <div className="relative h-[136px] overflow-hidden border-b border-[#24272D] bg-[#0C0D10]">
        <div className="absolute inset-y-0 -right-5 w-[250px] max-[379px]:-right-12 max-[339px]:-right-16">
          <ClimbingKong days={days} />
        </div>
        <div className="relative flex h-full flex-col items-start justify-center gap-1.5 pl-4">
          <OutlookTitle />
          <span className="flex items-baseline gap-2 text-[13px] font-bold text-[#8E95A2]">
            <span className="text-3xl leading-none font-black text-[#F4ECC2]">Liga {tier}</span>
            {change && size}
          </span>
          <span className="text-[13px] font-bold text-[#8E95A2] inline-block first-letter:uppercase">
            {change ?? size}
          </span>
          <span className="mt-0.5 rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#F4ECC2]">
            {pill}
          </span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-extrabold tracking-wide text-[#F4ECC2] uppercase">
            Deine {games} Spiele gegen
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
        {children}
      </div>
      {strip && (
        <p className="border-t border-[#DE754B]/45 bg-[#291711] px-3 py-3 text-center text-[13px] font-extrabold text-balance text-[#F4ECC2]">
          {strip}
        </p>
      )}
    </section>
  );
}
