// Was ein Mitglied mit einer Partie gerade tun darf. Spiegelt die Regeln der Datenbank
// (submit_result, confirm_result, dispute_result, give_forfeit, revoke_forfeit), damit die
// App nur passende Knöpfe zeigt. Entscheiden tut am Ende immer die Datenbank.

const timeFormatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const NONE = {
  canRecord: false,
  recordLabel: '',
  // Das Gegenüber hat eingetragen: „Stimmt“ oder „Stimmt nicht“
  needsAnswer: false,
  // „Stimmt nicht“ geht direkt an einen Admin, statt dass man selbst ein Resultat einträgt
  rejectToAdmin: false,
  canForfeit: false,
  canRevoke: false,
  note: '',
};

/**
 * @returns {{ label: string, tone: 'open'|'done'|'warn'|'locked', canRecord: boolean, recordLabel: string,
 *             needsAnswer: boolean, rejectToAdmin: boolean, canForfeit: boolean, canRevoke: boolean, note: string }}
 */
export function matchState(match, { me, season, now = new Date() }) {
  const isPlayer = match.player1Id === me.id || match.player2Id === me.id;
  // Bei den eigenen Partien ist ein Admin ein normaler Spieler (#19)
  const isAdmin = me.role === 'admin' && !isPlayer;
  const seasonOpen = season.status === 'active';
  const beforeLock = now < season.deadlines.resultLock;

  // Nicht einig: auch nach dem Monatswechsel entscheidet noch ein Admin
  if (match.status === 'disputed') {
    return {
      ...NONE,
      ...(isAdmin ? { canRecord: true, recordLabel: 'Entscheiden' } : {}),
      label: 'Ein Admin entscheidet',
      tone: 'warn',
      note: 'Bis dahin zählt dieses Resultat.',
    };
  }

  // Vom Admin entschieden: abgeschlossen für die Spieler
  if (match.status === 'decided') {
    return {
      ...NONE,
      ...(isAdmin && seasonOpen ? { canRecord: true, recordLabel: 'Als Admin ändern' } : {}),
      label: '🔒 Vom Admin entschieden',
      tone: 'locked',
    };
  }

  if (!seasonOpen || match.status === 'locked') {
    return { ...NONE, label: match.score1 === null ? 'Nicht gespielt' : 'Abgeschlossen', tone: 'locked' };
  }

  if (match.status === 'open') {
    const label = beforeLock ? 'Offen' : 'Nicht gespielt';
    if (isPlayer && beforeLock) {
      return { ...NONE, label, tone: 'open', canRecord: true, recordLabel: 'Resultat', canForfeit: true };
    }
    return {
      ...NONE,
      ...(isAdmin ? { canRecord: true, recordLabel: 'Als Admin eintragen' } : {}),
      label,
      tone: 'open',
    };
  }

  // Eingetragen: Es zählt schon, ist aber erst fix, wenn das Gegenüber bestätigt hat oder die Frist vorbei ist
  const until = match.correctionUntil ? new Date(match.correctionUntil) : null;
  const pending = !match.confirmedAt && until !== null && now < until;

  if (isPlayer && pending && match.forfeitBy) {
    if (match.forfeitBy !== me.id) return { ...NONE, label: 'Forfait', tone: 'done' };
    return {
      ...NONE,
      label: 'Forfait',
      tone: 'done',
      canRevoke: true,
      note: `Zurücknehmen bis ${timeFormatter.format(until)}`,
    };
  }
  if (isPlayer && pending) {
    const waiting = match.enteredBy === me.id;
    return {
      ...NONE,
      label: 'Eingetragen',
      tone: 'done',
      ...(waiting && beforeLock ? { canRecord: true, recordLabel: 'Ändern' } : {}),
      needsAnswer: !waiting,
      // In der zweiten Runde oder nach der Resultatsperre trägt niemand mehr etwas ein
      rejectToAdmin: !waiting && ((match.previousScore1 ?? null) !== null || !beforeLock),
      note: waiting ? `Noch nicht bestätigt, gilt sonst ab ${timeFormatter.format(until)}` : '',
    };
  }
  return {
    ...NONE,
    ...(isAdmin ? { canRecord: true, recordLabel: 'Als Admin ändern' } : {}),
    label: match.forfeitBy ? 'Forfait' : 'Gespielt',
    tone: 'done',
  };
}
