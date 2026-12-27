import { countdownText } from '../backend/monthStart';
import { LeagueOutlookBox, OutlookTitle } from './LeagueOutlookBox';
import { formatLock } from './MonthPreview';
import { Card } from './ui';

const CHANGE = {
  up: { icon: '↑', text: 'Du steigst auf', className: 'text-[#DE754B]' },
  down: { icon: '↓', text: 'Du steigst ab' },
  stay: { text: 'Du bleibst in deiner Liga' },
  back: { text: 'Hier steigst du wieder ein' },
  new: { text: 'Hier steigst du ein' },
};

/** Z. B. „Deine Februar-Vorschau“ im laufenden Monat: eigene Aussicht ab dem 20., siehe backend/ownOutlook. */
export function OwnOutlook({ outlook, month, nextMonth, resultLock, onSelectMember }) {
  if (!outlook) return null;
  const { final, banned, outOfReach, missing, days, hours } = outlook;
  if (banned || outOfReach) {
    return (
      <Card className="space-y-3">
        <OutlookTitle month={nextMonth} />
        <p className="text-sm text-[#E5E7EB]">
          {banned ? 'Dir haben Pflichtspiele gefehlt' : 'Du kannst deine Pflichtspiele nicht mehr erreichen'}, darum
          bist du im {nextMonth} gesperrt. Danach kannst du wieder mitspielen.
        </p>
      </Card>
    );
  }
  const change = CHANGE[outlook.change];
  const countdown = countdownText(days, hours);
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
      pill={final ? countdown[0].toUpperCase() + countdown.slice(1) : `Stand heute, ${countdown}`}
      footer={final ? `Los geht es am 1. ${nextMonth}.` : `Bis ${formatLock(resultLock)} kann sich noch alles ändern.`}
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
