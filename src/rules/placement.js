import { STT_LEVEL_OPTIONS } from '../lib/constants.js';
import { lotValue } from './random.js';

export const TARGET_LEAGUE_SIZE = 4;
export const MIN_LEAGUE_SIZE = 3;
export const MAX_LEAGUE_SIZE = 5;

// Diese Klassierungen starten in der untersten Liga, alle anderen in Liga 2.
const LOWEST_LEAGUE_CLASSES = new Set(['Hobby', '≈ D-Niveau', 'D1', 'D2', 'D3', 'D4', 'D5']);

const STT_RANKS = new Map(STT_LEVEL_OPTIONS.map((o) => [o.value, o.rank]));

/** Zahlenwert einer Klassierung, höher = stärker. Unbekannt oder leer zählt wie Hobby. */
export function sttRank(sttClass) {
  return STT_RANKS.get(sttClass) ?? STT_RANKS.get('Hobby');
}

/**
 * Startliga eines neuen Spielers als Stufe (1 = oberste Liga).
 * Hobby, ≈ D-Niveau, D1–D5 → unterste Liga; alle anderen → Liga 2.
 * Gibt es nur eine Liga, kommen alle dorthin.
 */
export function entryTier(sttClass, leagueCount) {
  if (leagueCount <= 1) return 1;
  if (!sttClass || LOWEST_LEAGUE_CLASSES.has(sttClass) || !STT_RANKS.has(sttClass)) {
    return leagueCount;
  }
  return 2;
}

/** Spieler nach Klassierung sortieren, stärkste zuerst; bei gleicher Klassierung entscheidet das Los. */
export function sortByStt(players, seed = '') {
  return [...players].sort(
    (a, b) =>
      sttRank(b.sttClass) - sttRank(a.sttClass) ||
      lotValue(seed, a.id) - lotValue(seed, b.id)
  );
}

/**
 * Ligagrössen für N Spieler, von oben nach unten: möglichst 4, erlaubt 3–5.
 * Beispiele: 11 → [4,4,3], 10 → [4,3,3], 13 → [4,4,5], 6 → [3,3], 5 → [5].
 * Unter 3 Spielern gibt es eine einzige (zu kleine) Liga.
 */
export function leagueSizes(count) {
  if (count <= 0) return [];
  if (count <= MAX_LEAGUE_SIZE) return [count];
  const leagues = Math.round(count / TARGET_LEAGUE_SIZE);
  const sizes = Array(leagues).fill(TARGET_LEAGUE_SIZE);
  sizes[leagues - 1] = count - TARGET_LEAGUE_SIZE * (leagues - 1);
  // Ist die unterste Liga zu klein, geben die Ligen darüber je einen Spieler ab.
  for (let i = leagues - 2; sizes[leagues - 1] < MIN_LEAGUE_SIZE && i >= 0; i -= 1) {
    sizes[i] -= 1;
    sizes[leagues - 1] += 1;
  }
  return sizes;
}

/** Ordnet eine sortierte Liste von oben nach unten in Ligen nach leagueSizes(). */
export function chunkIntoLeagues(orderedIds) {
  const result = [];
  let start = 0;
  leagueSizes(orderedIds.length).forEach((size) => {
    result.push(orderedIds.slice(start, start + size));
    start += size;
  });
  return result;
}

/** Startmonat: alle nach Klassierung sortieren und von oben nach unten verteilen. */
export function initialLeagues(players, seed = '') {
  return chunkIntoLeagues(sortByStt(players, seed).map((p) => p.id));
}
