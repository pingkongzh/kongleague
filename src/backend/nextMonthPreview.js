// Vorschau für den nächsten Monat: wer ist dabei, gruppiert nach Niveau.
// Ziel: Unentschlossene sehen, ob Gegner in ihrer Stärke mitspielen.

import { sttRank } from '../rules/placement';

export const LEVEL_BANDS = [
  { id: 'AB', label: 'A/B' }, // zusammen, weil es davon nur wenige gibt
  { id: 'C', label: 'C' },
  { id: 'D', label: 'D' },
  { id: 'Hobby', label: 'Hobby' },
];

/** Niveau einer Klassierung oder Selbsteinschätzung: A, B, C, D oder Hobby (auch ohne Angabe). */
function levelLetter(sttClass) {
  const v = String(sttClass || '').trim();
  if (/^A/.test(v)) return 'A';
  if (/^B\d/.test(v) || v === '≈ B-Niveau') return 'B';
  if (/^C\d/.test(v) || v === '≈ C-Niveau') return 'C';
  if (/^D\d/.test(v) || v === '≈ D-Niveau') return 'D';
  return 'Hobby';
}

/** Niveau-Gruppe in der Vorschau: wie das Niveau, aber A und B zusammen. */
export function levelBand(sttClass) {
  const letter = levelLetter(sttClass);
  return letter === 'A' || letter === 'B' ? 'AB' : letter;
}

const RANK = { A: 5, B: 4, C: 3, D: 2, Hobby: 1 };
const byStrength = (a, b) =>
  RANK[levelLetter(b.sttClass)] - RANK[levelLetter(a.sttClass)] ||
  String(b.sttClass).localeCompare(String(a.sttClass), 'de', { numeric: true }) ||
  a.nickname.localeCompare(b.nickname, 'de');

/**
 * Wer neu sein könnte: Angemeldete, die im laufenden Monat in keiner Liga sind. Mich immer dazu, auch
 * wenn ich noch pausiere, damit „Neu“ gleich nach dem Umschalten auf „Ich spiele mit“ stimmt.
 */
export function possibleNewcomers(players, activeMemberIds, meId) {
  const playing = new Set(activeMemberIds);
  return players.filter((p) => (p.status === 'active' || p.id === meId) && !playing.has(p.id)).map((p) => p.id);
}

/**
 * @param players    alle Mitglieder
 * @param me         eigenes Profil
 * @param statusOf   Status eines Mitglieds (für das eigene sofort nach dem Umschalten)
 * @param newIds     wer noch nie in einer Liga war (siehe useLeagueData)
 * @returns total (alle Angemeldeten, inkl. mir), myBand, sameLevel (andere auf meinem
 *          Niveau, ähnlichste Klassierung zuerst), others ([{ band, players }] ohne mein Niveau), paused (alle, die im
 *          nächsten Monat aussetzen, inkl. mir). Eine Sperre gilt nur für den laufenden
 *          Monat; für den nächsten zählt sie wie eine Pause, bis man sich wieder anmeldet.
 */
export function nextMonthPreview(players, me, statusOf = (p) => p.status, newIds = new Set()) {
  const registered = players.filter((p) => statusOf(p) === 'active');
  const paused = players.filter((p) => ['paused', 'blocked'].includes(statusOf(p))).sort(byStrength);
  const myBand = levelBand(me.sttClass);
  // Abstand zu meiner Klassierung: die Ähnlichsten zuerst
  const distance = (p) => Math.abs(sttRank(p.sttClass) - sttRank(me.sttClass));
  const others = registered.filter((p) => p.id !== me.id);
  return {
    total: registered.length,
    newcomers: registered.filter((p) => newIds.has(p.id)).sort(byStrength), // inkl. mir
    myBand,
    sameLevel: others
      .filter((p) => levelBand(p.sttClass) === myBand)
      .sort((a, b) => distance(a) - distance(b) || byStrength(a, b)),
    others: LEVEL_BANDS.filter((b) => b.id !== myBand)
      .map((b) => ({ band: b, players: others.filter((p) => levelBand(p.sttClass) === b.id).sort(byStrength) }))
      .filter((g) => g.players.length > 0),
    paused,
  };
}
