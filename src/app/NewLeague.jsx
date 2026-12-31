import { useEffect, useRef, useState } from 'react';
import { KongScene } from './KongScene';
import { SHOW_SECONDS, showAt, useMotionTime } from './kongMotion';

/**
 * Zuoberst in „Meine Spiele“ am ersten Tag, an dem man die App im neuen Monat öffnet (siehe newLeagueTier).
 * Kong trommelt und tanzt genau einmal, danach steht er ruhig da.
 * wait: erst nach dem Feuerwerk, danced: war schon zu sehen.
 */
export function NewLeague({ tier, size, month, wait, danced, onShow, onDanced }) {
  // Der Tag zählt erst, wenn sie wirklich zu sehen war
  const onShown = useRef(onShow);
  useEffect(() => onShown.current(), []);
  const ref = useRef(null);
  const [still] = useState(danced);
  const t = useMotionTime(SHOW_SECONDS, { wait, still });
  const done = t >= SHOW_SECONDS;
  const onDone = useRef(onDanced);
  useEffect(() => {
    // Weggescrollt zählt nicht als gesehen
    if (done && !still && ref.current.getBoundingClientRect().bottom > 0) onDone.current();
  }, [done, still]);
  return (
    <section ref={ref} className="relative h-[176px] overflow-hidden rounded-3xl border border-[#24272D] bg-[#0C0D10]">
      <div className="absolute inset-y-0 right-0 w-[218px] max-[359px]:-right-12">
        <KongScene {...showAt(t)} plane={!wait} />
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
