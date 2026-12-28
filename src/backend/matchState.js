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
  // Bei eigenen Partien ist ein Admin ein normaler Spieler; entscheiden tut dann ein anderer Admin (Issue #19)
  const isAdmin = me.role === 'admin' && !isPlayer;
  const seasonOpen = season.status === 'active';
  const resultLock = season.deadlines.resultLock;
  const beforeLock = now < resultLock;
  const none = { canRecord: false, recordLabel: '', canDispute: false, note: '' };

  // Angefochten: auch nach dem Monatswechsel entscheidet noch ein Admin
  if (match.status === 'disputed') {
    return {
      ...none,
      ...(isAdmin ? { canRecord: true, recordLabel: 'Entscheiden' } : {}),
      label: 'Angefochten',
      tone: 'warn',
      note: 'Ein Admin entscheidet. Bis dahin zählt dieses Resultat.',
    };
  }

  // Vom Admin entschieden: abgeschlossen für die Spieler
  if (match.status === 'decided') {
    return {
      ...none,
      ...(isAdmin && seasonOpen ? { canRecord: true, recordLabel: 'Als Admin ändern' } : {}),
      label: '🔒 Vom Admin entschieden',
      tone: 'locked',
    };
  }

  if (!seasonOpen || match.status === 'locked') {
    return { ...none, label: match.score1 === null ? 'Nicht gespielt' : 'Abgeschlossen', tone: 'locked' };
  }

  const adminEdit = isAdmin ? { canRecord: true, recordLabel: 'Als Admin ändern' } : {};

  if (match.status === 'open') {
    if (isPlayer && beforeLock) {
      return { ...none, label: 'Offen', tone: 'open', canRecord: true, recordLabel: 'Resultat' };
    }
    return {
      ...none,
      ...adminEdit,
      ...(isAdmin ? { recordLabel: 'Als Admin eintragen' } : {}),
      label: beforeLock ? 'Offen' : 'Nicht gespielt',
      tone: 'open',
    };
  }

  // Eingetragen: 24 h korrigieren, danach ändert es nur noch ein Admin. Anfechten geht nur, wenn die
  // Korrekturfrist mit der Resultatsperre endet: Nach dem Monatswechsel kann ein Admin nur noch
  // angefochtene Partien ändern. Die Datenbank liesse Anfechten auch später im Monat zu.
  const correctionUntil = match.correctionUntil ? new Date(match.correctionUntil) : null;
  const inWindow = Boolean(correctionUntil) && now < correctionUntil && beforeLock;
  const windowReachesLock = Boolean(correctionUntil) && correctionUntil >= resultLock;
  const canDispute = isPlayer && match.enteredBy !== me.id && inWindow && windowReachesLock;

  if (isPlayer && inWindow) {
    return {
      ...none,
      label: 'Eingetragen',
      tone: 'done',
      canRecord: true,
      recordLabel: 'Korrigieren',
      canDispute,
      note: `${canDispute ? 'Möglich' : 'Korrektur möglich'} bis ${timeFormatter.format(correctionUntil)}`,
    };
  }
  return { ...none, ...adminEdit, label: 'Gespielt', tone: 'done' };
}
