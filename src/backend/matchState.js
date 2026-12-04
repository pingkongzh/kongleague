// Was ein Mitglied mit einer Partie gerade tun darf. Spiegelt die Regeln der
// Datenbank (submit_result, dispute_result), damit die App nur passende Knöpfe
// zeigt. Entscheiden tut am Ende immer die Datenbank.

const timeFormatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * @returns {{ label: string, tone: 'open'|'done'|'warn'|'locked', canRecord: boolean,
 *             recordLabel: string, canDispute: boolean, note: string }}
 */
export function matchState(match, { me, season, now = new Date() }) {
  const isPlayer = match.player1Id === me.id || match.player2Id === me.id;
  const isAdmin = me.role === 'admin';
  const seasonOpen = season.status === 'active';
  const beforeLock = now < season.deadlines.resultLock;
  const none = { canRecord: false, recordLabel: '', canDispute: false, note: '' };

  if (!seasonOpen || match.status === 'locked') {
    return { ...none, label: match.score1 === null ? 'Nicht gespielt' : 'Abgeschlossen', tone: 'locked' };
  }

  const adminEdit = isAdmin ? { canRecord: true, recordLabel: 'Als Admin ändern' } : {};

  if (match.status === 'open') {
    if (isPlayer && beforeLock) {
      return { ...none, label: 'Offen', tone: 'open', canRecord: true, recordLabel: 'Resultat eintragen' };
    }
    return {
      ...none,
      ...adminEdit,
      ...(isAdmin ? { recordLabel: 'Als Admin eintragen' } : {}),
      label: beforeLock ? 'Offen' : 'Nicht gespielt',
      tone: 'open',
    };
  }

  if (match.status === 'disputed') {
    return {
      ...none,
      ...(isAdmin ? { canRecord: true, recordLabel: 'Entscheiden' } : {}),
      label: 'Angefochten',
      tone: 'warn',
      note: 'Ein Admin entscheidet. Bis dahin zählt dieses Resultat.',
    };
  }

  // eingetragen
  const correctionUntil = match.correctionUntil ? new Date(match.correctionUntil) : null;
  const inWindow = correctionUntil && now < correctionUntil && beforeLock;
  if (isPlayer && inWindow) {
    return {
      ...none,
      label: 'Eingetragen',
      tone: 'done',
      canRecord: true,
      recordLabel: 'Korrigieren',
      canDispute: match.enteredBy !== me.id,
      note: `Korrektur möglich bis ${timeFormatter.format(correctionUntil)}`,
    };
  }
  return { ...none, ...adminEdit, label: 'Gespielt', tone: 'done' };
}
