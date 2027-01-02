// Reihenfolge der Leute und Filter in der Suche, aus der Sicht der Person, die sucht.
import { sttRank } from '../rules/placement';
import { LEVEL_BANDS, levelBand } from './nextMonthPreview';

/**
 * Tag für Leute ohne Liga in diesem Monat, sonst null. „Neu“ nur, wer noch nie in einer Liga war; wer nach einer Pause
 * wieder angemeldet ist, kommt „Zurück“. „Gesperrt“ sehen nur die Person selbst und Admins, darum heisst es „Pausiert“.
 */
export function outsideTag(player, outsideIds, newMemberIds) {
  if (!outsideIds.has(player.id)) return null;
  if (player.status !== 'active') return 'Pausiert';
  return newMemberIds.has(player.id) ? 'Neu' : 'Zurück';
}

/** Die Niveaus aus meiner Sicht: meines, dann die nächsten, bei gleichem Abstand das stärkere. Ohne Klassierung gilt Hobby. */
function bandsFromMine(me) {
  const indexOf = (band) => LEVEL_BANDS.findIndex((b) => b.id === band);
  const mine = indexOf(levelBand(me.sttClass));
  const distance = (b) => Math.abs(indexOf(b.id) - mine);
  return [...LEVEL_BANDS].sort((a, b) => distance(a) - distance(b) || indexOf(a.id) - indexOf(b.id));
}

// Selbst geschätzt statt klassiert, z. B. „≈ C-Niveau“
const isEstimate = (player) => String(player.sttClass || '').startsWith('≈');

/**
 * Nach Niveau wie die Filter (meines zuerst), darin die stärkste Klassierung zuerst und geschätzte am Schluss, bei
 * gleicher nach Name.
 */
export function sortByLevel(people, me) {
  const bands = bandsFromMine(me).map((b) => b.id);
  const bandOf = (p) => bands.indexOf(levelBand(p.sttClass));
  return [...people].sort(
    (a, b) =>
      bandOf(a) - bandOf(b) ||
      isEstimate(a) - isEstimate(b) ||
      sttRank(b.sttClass) - sttRank(a.sttClass) ||
      (a.nickname || '').localeCompare(b.nickname || '', 'de'),
  );
}

/** Die Leute wie in sortByLevel, je Niveau mit Titel wie im Filter: [{ id, title, people }], ohne leere Niveaus. */
export function groupByLevel(people, me) {
  const sorted = sortByLevel(people, me);
  return bandsFromMine(me)
    .map((b, i) => ({
      id: b.id,
      title: i === 0 ? 'Mein Niveau' : b.label,
      people: sorted.filter((p) => levelBand(p.sttClass) === b.id),
    }))
    .filter((g) => g.people.length > 0);
}

/** Die Liga, in der ich diesen Monat spiele, oder null. */
export const myLeague = (season, me) => (season?.leagues ?? []).find((l) => l.playerIds.includes(me.id)) ?? null;

const isIn = (league, player) => Boolean(league?.playerIds.includes(player.id));

/** Mitglieder, die diesen Monat in keiner Liga sind: Angemeldete ab nächstem Monat, Pausierte und Gesperrte. */
export function withoutLeague(season, players) {
  const inLeague = new Set((season?.leagues ?? []).flatMap((l) => l.playerIds));
  return players.filter((p) => ['active', 'paused', 'blocked'].includes(p.status) && !inLeague.has(p.id));
}

/**
 * Passt die Person zum Filter? 'league' ist meine Liga. Zu „Mein Niveau“ gehört immer auch die eigene Gruppe, wenn sie
 * gemischt ist.
 */
export const fitsLevel = (player, level, me, league) =>
  level === 'all' ||
  (level === 'league' && isIn(league, player)) ||
  levelBand(player.sttClass) === level ||
  (level === levelBand(me.sttClass) && isIn(league, player));

/**
 * Immer dieselben Filter: „Alle“, meine Liga („Liga 5“, falls ich in einer bin), „Mein Niveau“, dann die anderen Niveaus.
 * empty: passt auf niemanden aus people.
 */
export function levelFilters(people, me, league = null) {
  const [first, ...rest] = bandsFromMine(me);
  const filters = [
    { id: 'all', label: 'Alle' },
    ...(league ? [{ id: 'league', label: league.name }] : []),
    { id: first.id, label: 'Mein Niveau' },
    ...rest.map(({ id, label }) => ({ id, label })),
  ];
  return filters.map((f) => ({ ...f, empty: f.id !== 'all' && !people.some((p) => fitsLevel(p, f.id, me, league)) }));
}
