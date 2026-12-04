import { rankLeague } from '../rules/ranking.js';

/**
 * Tabelle einer Liga für die Anzeige, nach den Ligaregeln in src/rules.
 * Jede Zeile enthält zusätzlich das Spielerprofil (`player`).
 */
export function computeStandings(league, matches, playersById) {
  const leagueMatches = (matches || []).filter((m) => m.leagueId === league.id);
  return rankLeague(league.playerIds, leagueMatches, { seed: league.id }).map((row) => ({
    ...row,
    player: playersById[row.playerId],
  }));
}

/** Position des voraussichtlichen Aufsteigers: der Beste mit erfüllten Pflichtspielen. */
export function promotionCandidateIndex(rows) {
  return rows.findIndex((r) => r.played > 0 && r.meetsRequired);
}
