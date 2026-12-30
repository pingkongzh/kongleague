import { countdownText, daysUntil } from '../backend/monthStart';
import { KongScene } from './KongScene';
import { OutlookTitle } from './LeagueOutlookBox';
import { formatDay } from './MonthPreview';

/** Vor dem 20.: Hier steht bald die eigene Vorschau (siehe OwnOutlook). Kong wartet noch unten am Hochhaus. */
export function OutlookTeaser({ month, from, now }) {
  return (
    <section className="relative h-[132px] overflow-hidden rounded-3xl border border-[#24272D] bg-[#0C0D10]">
      <div className="absolute -right-5 bottom-0 h-[176px] w-[250px] max-[379px]:-right-12 max-[339px]:-right-[72px]">
        <KongScene floors={0} step={0.9} />
      </div>
      <div className="relative flex h-full flex-col items-start justify-center gap-2 pb-1 pl-4">
        <OutlookTitle month={month} />
        <span className="text-xl leading-none font-black text-[#F4ECC2]">Ab {formatDay(from)}</span>
        <span className="rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold text-[#F4ECC2]">
          {countdownText(daysUntil(from, now))}
        </span>
      </div>
    </section>
  );
}
