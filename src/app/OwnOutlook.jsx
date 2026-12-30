import { startText } from '../backend/monthStart';
import { ClimbingKong, LeagueOutlookBox, OutlookTitle } from './LeagueOutlookBox';
import { FLOORS } from './kongMotion';
import { Button } from './ui';

const CHANGE = {
  up: { icon: '↑', text: 'Du steigst auf', className: 'text-[#DE754B]' },
  down: { icon: '↓', text: 'Du steigst ab' },
  stay: { text: 'Du bleibst in deiner Liga' },
  back: { text: 'Hier steigst du wieder ein' },
  new: { text: 'Hier steigst du ein' },
};

/** Im laufenden Monat gesperrt, für den nächsten ist die Anmeldung wieder offen. */
export function SignUpAgain({ nextMonth, until, busy, onJoin }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#24272D] bg-[#0C0D10]">
      <div className="absolute -right-5 bottom-0 h-[176px] w-[250px] max-[379px]:-right-12 max-[339px]:-right-[72px]">
        <ClimbingKong days={FLOORS} />
      </div>
      <div className="relative flex flex-col items-start gap-1.5 pt-9 pb-10 pl-4">
        <OutlookTitle month={nextMonth} />
        <span className="text-2xl leading-tight font-black text-[#F4ECC2]">Wieder dabei?</span>
        <span className="text-[13px] leading-tight font-bold text-[#8E95A2]">Anmelden bis {until}</span>
        <Button className="mt-2" onClick={onJoin} disabled={busy}>
          Ich spiele mit
        </Button>
      </div>
    </section>
  );
}

/** Ab wann man sich für den Monat nach der Sperre anmelden kann: ab dem Monatswechsel. days: Kalendertage bis dann. */
export function signUpAgainText(days) {
  if (days <= 0) return 'Bald möglich';
  return days === 1 ? 'Ab morgen' : `In ${days} Tagen`;
}

/** Gesperrt im kommenden Monat: Kong wartet unten am Hochhaus. */
function BannedBox({ nextMonth, monthAfter, days }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#24272D] bg-[#0C0D10]">
      <div className="absolute -right-5 bottom-0 h-[176px] w-[250px] max-[379px]:-right-12 max-[339px]:-right-[72px]">
        <ClimbingKong days={FLOORS} />
      </div>
      <div className="relative flex flex-col items-start gap-1.5 pt-9 pb-10 pl-4">
        <OutlookTitle month={nextMonth} />
        <span className="text-3xl leading-none font-black text-[#F4ECC2]">Gesperrt</span>
        <span className="text-[13px] leading-tight font-bold text-[#8E95A2]">Zu wenig Pflichtspiele</span>
        <span className="text-[13px] leading-tight font-bold text-[#8E95A2]">Anmeldung für {monthAfter}</span>
        <span className="mt-1 rounded-full bg-[#24272D] px-3 py-1.5 text-sm leading-tight font-bold text-[#F4ECC2]">
          {signUpAgainText(days)}
        </span>
      </div>
    </section>
  );
}

/** Z. B. „Deine Februar-Vorschau“ im laufenden Monat: eigene Aussicht ab dem 20., siehe backend/ownOutlook. */
export function OwnOutlook({ outlook, month, nextMonth, monthAfter, onSelectMember }) {
  if (!outlook) return null;
  const { final, banned, outOfReach, missing, days, hours } = outlook;
  if (banned || outOfReach) {
    return <BannedBox nextMonth={nextMonth} monthAfter={monthAfter} days={days} />;
  }
  const change = CHANGE[outlook.change];
  return (
    <LeagueOutlookBox
      month={nextMonth}
      days={days}
      tier={outlook.tier}
      leagueCount={outlook.leagueCount}
      mates={outlook.mates}
      change={
        <span className={change.className}>
          {change.icon && <span aria-hidden="true">{change.icon} </span>}
          {change.text}
        </span>
      }
      countdown={startText(days, hours)}
      final={final}
      footer={final ? `Los geht es am 1. ${nextMonth}.` : null}
      onSelectMember={onSelectMember}
    >
      {missing > 0 && (
        <p className="pt-1 text-center text-[13px] font-bold text-[#F3F4F6]">
          Dafür {missing === 1 ? 'fehlt' : 'fehlen'} dir im {month} noch {missing}{' '}
          {missing === 1 ? 'Pflichtspiel' : 'Pflichtspiele'}.
        </p>
      )}
    </LeagueOutlookBox>
  );
}
