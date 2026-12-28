import { requiredGames } from '../rules/ranking';

/**
 * Stand der eigenen Pflichtspiele im Monat: { missing: fehlende Pflichtspiele, open: noch offene eigene Partien }.
 * Ein selbst gegebenes Forfait zählt nicht als gespielt. null, wenn man in keiner Liga ist.
 */
export function requiredStatus(season, meId) {
  const league = season?.leagues.find((l) => l.playerIds.includes(meId));
  if (!league) return null;
  const mine = season.matches.filter((m) => m.player1Id === meId || m.player2Id === meId);
  const open = mine.filter((m) => m.score1 === null);
  const played = mine.filter((m) => m.score1 !== null && m.forfeitBy !== meId).length;
  return { missing: Math.max(0, requiredGames(league.playerIds.length) - played), open };
}
