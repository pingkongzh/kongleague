import { countdownText, startOutlook } from '../backend/monthStart';
import { LeagueOutlookBox } from './LeagueOutlookBox';

/** Vor dem ersten Monat: „Deine Liga-Vorschau“ nach heutigem Stand, mit Countdown und kletterndem Kong. */
export function StartOutlook({ players, meId, onSelectMember }) {
  const outlook = startOutlook({ players, meId });
  if (!outlook) return null;
  return (
    <LeagueOutlookBox
      {...outlook}
      pill={`Stand heute, ${countdownText(outlook.days)}`}
      strip="Bis zum Start kann sich noch alles ändern."
      onSelectMember={onSelectMember}
    />
  );
}
