import { PlayerAvatar } from '../components/PlayerAvatar';
import { formatLock } from './MonthPreview';

const CHANGE = {
  up: { icon: '↑', text: 'Du steigst auf', className: 'text-[#DE754B]' },
  down: { icon: '↓', text: 'Du steigst ab', className: 'text-[#8E95A2]' },
  stay: { text: 'Du bleibst in deiner Liga', className: 'text-[#8E95A2]' },
  back: { text: 'Hier steigst du wieder ein', className: 'text-[#8E95A2]' },
  new: { text: 'Hier steigst du ein', className: 'text-[#8E95A2]' },
};

/** „Deine Liga im …“: eigene Aussicht ab dem 20., siehe backend/ownOutlook. */
export function OwnOutlook({ outlook, nextMonth, resultLock, onSelectMember }) {
  if (!outlook) return null;
  const { final, banned, tier, mates, missing } = outlook;
  const change = CHANGE[outlook.change];
  return (
    <section className="space-y-3 rounded-2xl border border-[#24272D] bg-[#181A1E] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine Liga im {nextMonth}</span>
        {!final && (
          <span className="shrink-0 rounded-full bg-[#0C0D10] px-2.5 py-1 text-[11px] font-bold text-[#F4ECC2]">
            Stand heute
          </span>
        )}
      </div>
      {banned ? (
        <p className="text-sm text-[#E5E7EB]">
          Dir haben Pflichtspiele gefehlt, darum bist du im {nextMonth} gesperrt. Danach kannst du wieder mitspielen.
        </p>
      ) : (
        <>
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl leading-none font-black text-[#F4ECC2]">Liga {tier}</span>
            <span className={`text-sm font-bold ${change.className}`}>
              {change.icon && <span aria-hidden="true">{change.icon} </span>}
              {change.text}
            </span>
          </div>
          <div className="space-y-3 rounded-xl border border-[#24272D] bg-[#0C0D10] p-3">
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
                    <span className="rounded bg-[#181A1E] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
                      {p.sttClass}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
          {missing > 0 && (
            <p className="text-[13px] font-bold text-[#F3F4F6]">
              Dafür {missing === 1 ? 'fehlt dir noch 1 Pflichtspiel' : `fehlen dir noch ${missing} Pflichtspiele`}.
            </p>
          )}
          <p className="text-xs text-[#8E95A2]">
            {final ? `Los geht es am 1. ${nextMonth}.` : `Bis ${formatLock(resultLock)} kann sich noch alles ändern.`}
          </p>
        </>
      )}
    </section>
  );
}
