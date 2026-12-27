// Übersicht im Admin-Tab: Hat der Monatswechsel geklappt, und wie weit ist der laufende Monat?
import { monthDeadlines, zurichParts } from '../rules/deadlines';
import { rankLeague } from '../rules/ranking';

// Der Wechsel läuft jede Stunde kurz nach der vollen Stunde. Fehlt er nach zwei Versuchen, stimmt etwas nicht.
const LATE_MS = 2 * 60 * 60 * 1000;

/** null, solange der Monat läuft; danach 'pending' kurz nach Mitternacht und 'late', wenn der Wechsel ausbleibt. */
export function rolloverDelay(activeSeason, now = new Date()) {
  const [year, month] = activeSeason.month.split('-').map(Number);
  const overdue = now - monthDeadlines(year, month).rollover;
  if (overdue < 0) return null;
  return overdue < LATE_MS ? 'pending' : 'late';
}

/** Hat der laufende Monat heute begonnen (Schweizer Zeit)? Nur dann steht im Admin-Tab, dass es geklappt hat. */
export function startedToday(activeSeason, now = new Date()) {
  const start = zurichParts(activeSeason.createdAt);
  const today = zurichParts(now);
  return start.year === today.year && start.month === today.month && start.day === today.day;
}

/**
 * Gespielte Partien pro Liga und wann zuletzt ein Resultat kam (lastAt, null ohne Spiel), nach Liga sortiert.
 * @param running  { leagues: [{ id, playerIds }], matches }, Ligen nach Stufe sortiert, siehe loadRunningMonth
 */
export function leagueProgress({ leagues, matches }) {
  return leagues.map(({ id, playerIds }, i) => {
    const own = matches.filter((m) => m.leagueId === id);
    const played = own.filter((m) => m.score1 !== null);
    const lastAt = played.reduce(
      (last, m) => (m.enteredAt && (!last || new Date(m.enteredAt) > new Date(last)) ? m.enteredAt : last),
      null,
    );
    return { id, tier: i + 1, playerIds, played: played.length, total: own.length, lastAt };
  });
}

/** Wo anteilig am wenigsten läuft, zuerst. */
export function quietestFirst(leagues) {
  return [...leagues].sort((a, b) => a.played / a.total - b.played / b.total || a.tier - b.tier);
}

/** 100 % erst, wenn wirklich alles gespielt ist, und ab dem ersten Spiel mindestens 1 %. */
const share = (done, total) => ({
  done,
  total,
  percent: done === 0 ? 0 : Math.max(1, Math.floor((done / total) * 100)),
});

/**
 * Stand des laufenden Monats über alle Ligen.
 * @param running  wie bei leagueProgress
 * @returns { games, required }, je { done, total, percent }
 *          games: Partien. required: Pflichtspiele, pro Person gezählt. Eine Partie zählt also für beide, und wer mehr
 *          spielt als nötig, gleicht damit nicht aus, was anderen fehlt.
 */
export function monthShares({ leagues, matches }) {
  const rows = leagues.flatMap(({ id, playerIds }) => rankLeague(playerIds, matches, { seed: id }));
  const sum = (value) => rows.reduce((total, r) => total + value(r), 0);
  return {
    games: share(matches.filter((m) => m.score1 !== null).length, matches.length),
    required: share(
      sum((r) => Math.min(r.played, r.requiredGames)),
      sum((r) => r.requiredGames),
    ),
  };
}
