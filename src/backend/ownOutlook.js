// Eigene Aussicht im Monats-Tab: in welcher Liga ich nächsten Monat Stand jetzt spielen würde und mit wem.
import { rankLeague } from '../rules/ranking';
import { monthPhase } from '../rules/deadlines';
import { groupPreview, previewMonth } from './groupPreview';
import { startOutlook, timeUntil } from './monthStart';

/**
 * Wie viele Leute im kommenden Monat in wie vielen Ligen spielen, Stand jetzt. Nach der Resultatsperre ohne die,
 * denen Pflichtspiele fehlen. Vor dem ersten Monat gilt die Einteilung des Starts.
 * @returns { people, leagues } oder null: vor dem 20. (die Zahl ändert sich noch zu stark) oder ohne Liga
 */
export function leagueTotals({ players, activeSeason, running, now = new Date() }) {
  if (activeSeason && (!running || monthPhase(now, activeSeason.deadlines) === 'open')) return null;
  const { leagues } = groupPreview({ players, activeSeason, running: running ?? undefined, now });
  return leagues.length > 0 ? { people: leagues.flat().length, leagues: leagues.length } : null;
}

/**
 * Rechnet wie die Vorschau für Admins mit den Regeln des Monatswechsels. Fehlende Pflichtspiele werden nur
 * für mich selbst gemeldet, nie für andere.
 *
 * @param players  alle Mitglieder, mein Status schon so, wie ich ihn gerade gewählt habe
 * @param running  siehe loadRunningMonth
 * @returns null, wenn es nichts zu zeigen gibt (vor dem Start, vor dem 20., Pause, keine Liga), sonst
 *   { final, banned: true, days, hours } wenn die Pflichtspiele nach der Resultatsperre fehlen, oder
 *   { …, outOfReach: true } wenn sie schon vorher nicht mehr möglich sind (mehr als ein Forfait), oder
 *   { final, tier, leagueCount, change, mates, missing, days, hours } mit change 'up' | 'down' | 'stay' | 'back' | 'new'
 *   und der Zeit bis zum neuen Monat (siehe timeUntil)
 */
export function ownOutlook({ players, meId, activeSeason, running, now = new Date() }) {
  if (!activeSeason || !running || monthPhase(now, activeSeason.deadlines) === 'open') return null;
  if (players.find((p) => p.id === meId)?.status !== 'active') return null;

  const preview = groupPreview({ players, activeSeason, running, now });
  const { final } = preview;
  const current = running.leagues.findIndex((l) => l.playerIds.includes(meId));
  if (final && preview.missingGames.some((p) => p.id === meId)) {
    return { final, banned: true, ...timeUntil(preview.month, now) };
  }
  const next = preview.leagues.findIndex((ids) => ids.includes(meId));
  if (next === -1) return null;

  let change = running.history.some((h) => h.profileId === meId) ? 'back' : 'new';
  let missing = 0;
  let outOfReach = false;
  if (current !== -1) {
    // Verglichen wird die Liga selbst: Auch wer nur nachrückt oder verschoben wird, wechselt die Liga
    if (next === current) change = 'stay';
    else change = next < current ? 'up' : 'down';
    const league = running.leagues[current];
    const row = rankLeague(league.playerIds, running.matches, { seed: league.id }).find((r) => r.playerId === meId);
    missing = Math.max(0, row.requiredGames - row.played);
    const open = running.matches.filter((m) => m.score1 === null && [m.player1Id, m.player2Id].includes(meId)).length;
    outOfReach = missing > open;
  }
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return {
    final,
    tier: next + 1,
    leagueCount: preview.leagues.length,
    change,
    mates: preview.leagues[next].filter((id) => id !== meId).map((id) => byId[id]),
    missing,
    outOfReach,
    ...timeUntil(preview.month, now),
  };
}

/**
 * Prognose auf der Player Card: Liga einer Person im kommenden Monat nach heutigem Stand. Ob ihr Pflichtspiele
 * fehlen, bleibt draussen, denn die Karte sehen alle.
 * @returns { month, tier, change, final } oder null; change 'up' | 'down', sonst null
 */
export function cardOutlook({ players, playerId, activeSeason, running, now = new Date() }) {
  const month = previewMonth(activeSeason, now);
  if (!activeSeason) {
    const start = startOutlook({ players, meId: playerId, now });
    return start && { month, tier: start.tier, change: null, final: false };
  }
  const outlook = ownOutlook({ players, meId: playerId, activeSeason, running, now });
  if (!outlook || outlook.banned) return null;
  const { tier, change, final } = outlook;
  return { month, tier, change: ['up', 'down'].includes(change) ? change : null, final };
}
