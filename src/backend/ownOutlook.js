// Eigene Aussicht im Monats-Tab: in welcher Liga ich nächsten Monat Stand jetzt spielen würde und mit wem.
import { rankLeague } from '../rules/ranking';
import { monthPhase } from '../rules/deadlines';
import { groupPreview } from './groupPreview';
import { timeUntil } from './monthStart';

/**
 * Rechnet wie die Vorschau für Admins mit den Regeln des Monatswechsels. Fehlende Pflichtspiele werden nur
 * für mich selbst gemeldet, nie für andere.
 *
 * @param players  alle Mitglieder, mein Status schon so, wie ich ihn gerade gewählt habe
 * @param running  siehe loadRunningMonth
 * @returns null, wenn es nichts zu zeigen gibt (vor dem Start, vor dem 20., Pause, keine Liga), sonst
 *   { final, banned: true } wenn die Pflichtspiele nach der Resultatsperre fehlen, oder
 *   { final, tier, change, mates, missing, days, hours } mit change 'up' | 'down' | 'stay' | 'back' | 'new'
 *   und der Zeit bis zum neuen Monat (siehe timeUntil)
 */
export function ownOutlook({ players, meId, activeSeason, running, now = new Date() }) {
  if (!activeSeason || !running || monthPhase(now, activeSeason.deadlines) === 'open') return null;
  if (players.find((p) => p.id === meId)?.status !== 'active') return null;

  const preview = groupPreview({ players, activeSeason, running, now });
  const { final } = preview;
  const current = running.leagues.findIndex((l) => l.playerIds.includes(meId));
  if (final && preview.missingGames.some((p) => p.id === meId)) return { final, banned: true };
  const next = preview.leagues.findIndex((ids) => ids.includes(meId));
  if (next === -1) return null;

  let change = running.history.some((h) => h.profileId === meId) ? 'back' : 'new';
  let missing = 0;
  if (current !== -1) {
    // Verglichen wird die Liga selbst: Auch wer nur nachrückt oder verschoben wird, wechselt die Liga
    if (next === current) change = 'stay';
    else change = next < current ? 'up' : 'down';
    const league = running.leagues[current];
    const row = rankLeague(league.playerIds, running.matches, { seed: league.id }).find((r) => r.playerId === meId);
    missing = Math.max(0, row.requiredGames - row.played);
  }
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return {
    final,
    tier: next + 1,
    change,
    mates: preview.leagues[next].filter((id) => id !== meId).map((id) => byId[id]),
    missing,
    ...timeUntil(preview.month, now),
  };
}
