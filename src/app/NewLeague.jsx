import { useEffect, useRef } from 'react';
import { KongScene } from './KongScene';
import { SHOW_SECONDS, showAt, useMotionTime } from './kongMotion';

/** So lange muss es zu sehen sein, bis es als gesehen gilt. */
const SEEN_SECONDS = 3;

/**
 * In „Meine Spiele“, wenn man die App im neuen Monat zum ersten Mal öffnet (siehe useNewLeagueOnce).
 * Kong trommelt und tanzt genau einmal, danach steht er ruhig da. wait: erst nach dem Feuerwerk.
 */
export function NewLeague({ tier, size, month, wait, onSeen }) {
  const t = useMotionTime(SHOW_SECONDS, { wait });
  const seen = !wait && t >= SEEN_SECONDS;
  const report = useRef(onSeen);
  useEffect(() => {
    if (seen) report.current();
  }, [seen]);
  return (
    <section className="relative h-[176px] overflow-hidden rounded-3xl border border-[#24272D] bg-[#0C0D10]">
      <div className="absolute inset-y-0 right-0 w-[218px] max-[359px]:-right-12">
        <KongScene {...showAt(t)} />
      </div>
      <div className="relative flex h-full flex-col justify-center pl-4">
        <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Es ist {month}!</span>
        <span className="mt-2 text-[13px] font-bold text-[#8E95A2]">Du spielst in</span>
        <span className="text-4xl leading-tight font-black text-[#F4ECC2]">Liga {tier}</span>
        <span className="mt-0.5 text-[13px] leading-tight font-bold text-[#8E95A2]">{size}er-Gruppe</span>
      </div>
    </section>
  );
}
