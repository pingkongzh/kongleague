import { lotValue } from './random.js';

export const POINTS_PER_WIN = 2;
export const SETS_TO_WIN = 3;

/** Gültig ist nur ein fertiges Best-of-5-Resultat: 3:0, 3:1 oder 3:2 (für eine der beiden Seiten). */
export function isValidResult(score1, score2) {
  if (!Number.isInteger(score1) || !Number.isInteger(score2)) return false;
  const winner = Math.max(score1, score2);
  const loser = Math.min(score1, score2);
  return winner === SETS_TO_WIN && loser >= 0 && loser < SETS_TO_WIN;
}

/** Pflichtspiele: mögliche Spiele (Gegner in der Liga) minus 1. */
export function requiredGames(leagueSize) {
  return Math.max(0, leagueSize - 2);
}

function emptyRow(playerId) {
  return {
    playerId,
    played: 0,
    won: 0,
    lost: 0,
    setsWon: 0,
    setsLost: 0,
    setDiff: 0,
    points: 0,
  };
}

function playedMatchesWithin(ids, matches) {
  return matches.filter(
    (m) => ids.has(m.player1Id) && ids.has(m.player2Id) && isValidResult(m.score1, m.score2)
  );
}

function tally(playerIds, matches) {
  const ids = new Set(playerIds);
  const rows = new Map(playerIds.map((id) => [id, emptyRow(id)]));
  playedMatchesWithin(ids, matches).forEach((m) => {
    const a = rows.get(m.player1Id);
    const b = rows.get(m.player2Id);
    // Wer Forfait gibt, hat diese Partie nicht gespielt (wichtig für die Pflichtspiele)
    if (m.forfeitBy !== m.player1Id) a.played += 1;
    if (m.forfeitBy !== m.player2Id) b.played += 1;
    a.setsWon += m.score1;
    a.setsLost += m.score2;
    b.setsWon += m.score2;
    b.setsLost += m.score1;
    const [winner, loser] = m.score1 > m.score2 ? [a, b] : [b, a];
    winner.won += 1;
    winner.points += POINTS_PER_WIN;
    loser.lost += 1;
  });
  rows.forEach((r) => {
    r.setDiff = r.setsWon - r.setsLost;
  });
  return rows;
}

function compareMain(a, b) {
  return (
    b.points - a.points ||
    b.played - a.played ||
    b.setDiff - a.setDiff ||
    b.setsWon - a.setsWon
  );
}

function sameMain(a, b) {
  return compareMain(a, b) === 0;
}

/**
 * Tabelle einer Liga.
 * Rangfolge: Punkte → gespielte Partien → Satzdifferenz → gewonnene Sätze
 * → direkte Begegnung → Los.
 *
 * @param {string[]} playerIds  Mitglieder der Liga
 * @param {{player1Id:string, player2Id:string, score1:number|null, score2:number|null, forfeitBy?:string|null}[]} matches
 * @param {{ seed?: string }} [options]  Startwert fürs Los, z. B. die Liga-ID
 * @returns Zeilen mit rank, played, won, lost, setsWon, setsLost, setDiff, points,
 *          requiredGames und meetsRequired, sortiert nach Rang
 */
export function rankLeague(playerIds, matches, { seed = '' } = {}) {
  const rows = tally(playerIds, matches);
  const sorted = [...rows.values()].sort(compareMain);

  // Gleichstand nach den Hauptkriterien: direkte Begegnung, dann Los
  const result = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i + 1;
    while (j < sorted.length && sameMain(sorted[i], sorted[j])) j += 1;
    const group = sorted.slice(i, j);
    if (group.length > 1) {
      const direct = tally(
        group.map((r) => r.playerId),
        matches
      );
      group.sort(
        (a, b) =>
          direct.get(b.playerId).points - direct.get(a.playerId).points ||
          lotValue(seed, a.playerId) - lotValue(seed, b.playerId)
      );
    }
    result.push(...group);
    i = j;
  }

  const required = requiredGames(playerIds.length);
  return result.map((r, idx) => ({
    ...r,
    rank: idx + 1,
    requiredGames: required,
    meetsRequired: r.played >= required,
  }));
}
