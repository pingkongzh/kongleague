// Vorschau für den nächsten Monat: wer ist dabei, gruppiert nach Niveau.
// Ziel: Unentschlossene sehen, ob Gegner in ihrer Stärke mitspielen.

export const LEVEL_BANDS = [
  { id: 'A', label: 'A' },
  { id: 'B', label: 'B' },
  { id: 'C', label: 'C' },
  { id: 'D', label: 'D und Hobby' },
];

/** Niveau-Gruppe einer Klassierung oder Selbsteinschätzung: A, B, C oder D (inkl. Hobby). */
export function levelBand(sttClass) {
  const v = String(sttClass || '').trim();
  if (/^A/.test(v)) return 'A';
  if (/^B\d/.test(v) || v === '≈ B-Niveau') return 'B';
  if (/^C\d/.test(v) || v === '≈ C-Niveau') return 'C';
  return 'D';
}

const RANK = { A: 4, B: 3, C: 2, D: 1 };
const byStrength = (a, b) =>
  RANK[levelBand(b.sttClass)] - RANK[levelBand(a.sttClass)] ||
  String(b.sttClass).localeCompare(String(a.sttClass), 'de', { numeric: true }) ||
  a.nickname.localeCompare(b.nickname, 'de');

/**
 * @param players    alle Mitglieder
 * @param me         eigenes Profil
 * @param statusOf   Status eines Mitglieds (für das eigene sofort nach dem Umschalten)
 * @returns total (alle Angemeldeten, inkl. mir), myBand, sameLevel (andere auf meinem
 *          Niveau), others ([{ band, players }] ohne mein Niveau), notRegistered (Anzahl)
 */
export function nextMonthPreview(players, me, statusOf = (p) => p.status) {
  const registered = players.filter((p) => statusOf(p) === 'active');
  const notRegistered = players.filter((p) => ['paused', 'blocked'].includes(statusOf(p))).length;
  const myBand = levelBand(me.sttClass);
  const others = registered.filter((p) => p.id !== me.id);
  return {
    total: registered.length,
    myBand,
    sameLevel: others.filter((p) => levelBand(p.sttClass) === myBand).sort(byStrength),
    others: LEVEL_BANDS.filter((b) => b.id !== myBand)
      .map((b) => ({ band: b, players: others.filter((p) => levelBand(p.sttClass) === b.id).sort(byStrength) }))
      .filter((g) => g.players.length > 0),
    notRegistered,
  };
}
