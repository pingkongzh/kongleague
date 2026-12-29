import { KongScene } from './KongScene';
import { DRUM_SECONDS, drumAt, useMotionTime } from './kongMotion';

/** Zuoberst in „Meine Spiele“ vom 1. bis 3. (siehe newLeagueTier): die neue Liga, Kong trommelt dazu. */
export function NewLeague({ tier, size, month }) {
  const t = useMotionTime(DRUM_SECONDS);
  return (
    <section className="relative h-[176px] overflow-hidden rounded-3xl border border-[#24272D] bg-[#0C0D10]">
      <div className="absolute inset-y-0 right-0 w-[218px] max-[359px]:-right-12">
        <KongScene {...drumAt(t)} />
      </div>
      <div className="relative flex h-full flex-col justify-center pt-5 pl-4">
        <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Es ist {month}!</span>
        <span className="mt-2 text-[13px] font-bold text-[#8E95A2]">Du spielst in</span>
        <span className="text-4xl leading-tight font-black text-[#F4ECC2]">Liga {tier}</span>
        <span className="mt-0.5 text-[13px] leading-tight font-bold text-[#8E95A2]">{size}er-Gruppe</span>
      </div>
    </section>
  );
}
