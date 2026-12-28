import { startOutlook, startText } from '../backend/monthStart';
import { LeagueOutlookBox } from './LeagueOutlookBox';

/** Vor dem ersten Monat: z. B. „Deine Januar-Vorschau“ nach heutigem Stand, mit Countdown und kletterndem Kong. */
export function StartOutlook({ players, meId, month, onSelectMember }) {
  const outlook = startOutlook({ players, meId });
  if (!outlook) return null;
  return (
    <LeagueOutlookBox month={month} {...outlook} countdown={startText(outlook.days)} onSelectMember={onSelectMember} />
  );
}
