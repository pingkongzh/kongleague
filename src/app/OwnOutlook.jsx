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

/** „Deine Liga-Vorschau“ im laufenden Monat: eigene Aussicht ab dem 20., siehe backend/ownOutlook. */
export function OwnOutlook({ outlook, nextMonth, resultLock, onSelectMember }) {
  if (!outlook) return null;
  const { final, banned, missing, days, hours } = outlook;
  if (banned) {
    return (
      <Card className="space-y-3">
        <OutlookTitle />
        <p className="text-sm text-[#E5E7EB]">
          Dir haben Pflichtspiele gefehlt, darum bist du im {nextMonth} gesperrt. Danach kannst du wieder mitspielen.
        </p>
      </Card>
    );
  }
  const change = CHANGE[outlook.change];
  const countdown = countdownText(days, hours);
  return (
    <LeagueOutlookBox
      days={days}
      tier={outlook.tier}
      mates={outlook.mates}
      note={
        <span className={change.className}>
          {change.icon && <span aria-hidden="true">{change.icon} </span>}
          {change.text}
        </span>
      }
      pill={final ? countdown[0].toUpperCase() + countdown.slice(1) : `Stand heute, ${countdown}`}
      onSelectMember={onSelectMember}
    >
      {missing > 0 && (
        <p className="text-[13px] font-bold text-[#F3F4F6]">
          Dafür {missing === 1 ? 'fehlt dir noch 1 Pflichtspiel' : `fehlen dir noch ${missing} Pflichtspiele`}.
        </p>
      )}
      <p className="text-xs text-[#8E95A2]">
        {final ? `Los geht es am 1. ${nextMonth}.` : `Bis ${formatLock(resultLock)} kann sich noch alles ändern.`}
      </p>
    </LeagueOutlookBox>
  );
}
