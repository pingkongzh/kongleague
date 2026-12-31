import { PlayerAvatar } from '../components/PlayerAvatar';
import { requiredGames } from '../rules/ranking';
import { KongScene } from './KongScene';
import { CLIMB_SECONDS, climbAt, useMotionTime } from './kongMotion';
import { shortLevel } from './shortLevel';

export function OutlookTitle({ month }) {
  return (
    <span className="block text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine {month}-Vorschau</span>
  );
}

export function ClimbingKong({ days, hours }) {
  const t = useMotionTime(CLIMB_SECONDS);
  return <KongScene {...climbAt(days, t, hours)} />;
}

/**
 * Z. B. „Deine Februar-Vorschau“: Liga und Countdown neben dem kletternden Kong, darunter die Spiele, die man hätte.
 * days: Tage bis zum neuen Monat (so hoch ist Kong), hours: in Stunden, change: Auf- oder Abstieg, countdown: Zeit bis zum Start,
 * final: steht die Einteilung fest? Sonst steht „Stand heute“ dabei,
 * children: Hinweise unter den Leuten, footer: Satz zuunterst, falls es einen gibt.
 */
export function LeagueOutlookBox({
  month,
  days,
  hours,
  tier,
  leagueCount,
  mates,
  change,
  countdown,
  final = false,
  footer,
  onSelectMember,
  children,
}) {
  const games = mates.length;
  const required = requiredGames(games + 1);
  return (
    <section className="overflow-hidden rounded-3xl border border-[#24272D] bg-[#181A1E]">
      <div className="relative overflow-hidden border-b border-[#24272D] bg-[#0C0D10]">
        <div className="absolute -right-5 bottom-0 h-[176px] w-[250px] max-[379px]:-right-12 max-[339px]:-right-[72px]">
          <ClimbingKong days={days} hours={hours} />
        </div>
        {/* Gleich viel Platz über und unter der Schrift, die Box wächst mit den Zeilen. Oben braucht ihn der Flieger. */}
        <div className="relative flex flex-col items-start gap-1.5 pt-9 pb-10 pl-4">
          <OutlookTitle month={month} />
          <span className="text-3xl leading-none font-black text-[#F4ECC2]">
            Liga {tier}{' '}
            {leagueCount > 1 && <span className="text-[15px] font-bold text-[#8E95A2]">von {leagueCount}</span>}
          </span>
          {change && <span className="text-[13px] leading-tight font-bold text-[#8E95A2]">{change}</span>}
          <span className="text-[13px] leading-tight font-bold text-[#8E95A2]">
            {games + 1}er-Gruppe{!final && ', Stand heute'}
          </span>
          <span className="mt-1 rounded-full bg-[#24272D] px-3 py-1.5 text-sm leading-tight font-bold text-[#F4ECC2]">
            {countdown}
          </span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-extrabold text-[#F4ECC2]">Deine {games} Spiele gegen</span>
          <span className="rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#DE754B]">
            {required} davon Pflicht
          </span>
        </div>
        {/* Alle Karten in einer Reihe, nur vier auf schmalen Handys in zwei */}
        <div
          className={`grid auto-cols-fr gap-2 ${games === 4 ? 'grid-cols-2 min-[360px]:grid-cols-4' : 'grid-flow-col'}`}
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
                <span className="max-w-full truncate text-[11px] font-semibold text-[#9CA3AF]">
                  {shortLevel(p.sttClass)}
                </span>
              )}
            </button>
          ))}
        </div>
        {children}
        {footer && <p className="pt-1 text-center text-[13px] font-semibold text-balance text-[#C9CCD3]">{footer}</p>}
      </div>
    </section>
  );
}
