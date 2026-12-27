// Übersicht im Admin-Tab: Hat der Monatswechsel geklappt, und wie weit ist der laufende Monat?
import { monthDeadlines } from '../rules/deadlines';

// Der Wechsel läuft jede Stunde kurz nach der vollen Stunde. Fehlt er nach zwei Versuchen, stimmt etwas nicht.
const LATE_MS = 2 * 60 * 60 * 1000;

/** null, solange der Monat läuft; danach 'pending' kurz nach Mitternacht und 'late', wenn der Wechsel ausbleibt. */
export function rolloverDelay(activeSeason, now = new Date()) {
  const [year, month] = activeSeason.month.split('-').map(Number);
  const overdue = now - monthDeadlines(year, month).rollover;
  if (overdue < 0) return null;
  return overdue < LATE_MS ? 'pending' : 'late';
}

/** Wie viele im laufenden Monat spielen, in wie vielen Ligen, und wer ihn wegen einer Sperre aussetzt. */
export function monthSummary({ players, activeMemberIds, leagueCount }) {
  return {
    people: activeMemberIds.size,
    leagues: leagueCount,
    banned: players.filter((p) => p.status === 'blocked' && !activeMemberIds.has(p.id)).length,
  };
}

/**
 * Gespielte Partien pro Liga; wo anteilig am wenigsten läuft, zuerst.
 * @param running  { leagues: [{ id, playerIds }], matches }, Ligen nach Stufe sortiert, siehe loadRunningMonth
 */
export function leagueProgress({ leagues, matches }) {
  return leagues
    .map(({ id, playerIds }, i) => {
      const own = matches.filter((m) => m.leagueId === id);
      return { id, tier: i + 1, playerIds, played: own.filter((m) => m.score1 !== null).length, total: own.length };
    })
    .sort((a, b) => a.played / a.total - b.played / b.total || a.tier - b.tier);
}
