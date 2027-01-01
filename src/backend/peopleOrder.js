// Reihenfolge der Leute und Filter in der Suche, aus der Sicht der Person, die sucht.
import { sttRank } from '../rules/placement';
import { LEVEL_BANDS, levelBand } from './nextMonthPreview';

const TAG_ORDER = [null, 'Neu', 'Zurück', 'Pausiert'];

/**
 * Tag für Leute ohne Liga in diesem Monat, sonst null. „Neu“ nur, wer noch nie in einer Liga war; wer nach einer Pause
 * wieder angemeldet ist, kommt „Zurück“. „Gesperrt“ sehen nur die Person selbst und Admins, darum heisst es „Pausiert“.
 */
export function outsideTag(player, outsideIds, newMemberIds) {
  if (!outsideIds.has(player.id)) return null;
  if (player.status !== 'active') return 'Pausiert';
  return newMemberIds.has(player.id) ? 'Neu' : 'Zurück';
}

/**
 * Ähnlichste Klassierung zuerst (wie „auf deinem Niveau“ in der Vorschau), dann Leute in einer Liga vor denen mit Tag,
 * dann mit Foto, dann nach Name.
 */
export function sortByCloseness(people, me, tagOf = () => null) {
  const tagRank = (p) => TAG_ORDER.indexOf(tagOf(p));
  const distance = (p) => Math.abs(sttRank(p.sttClass) - sttRank(me.sttClass));
  return [...people].sort(
    (a, b) =>
      distance(a) - distance(b) ||
      tagRank(a) - tagRank(b) ||
      Boolean(b.avatarUrl) - Boolean(a.avatarUrl) ||
      (a.nickname || '').localeCompare(b.nickname || '', 'de'),
  );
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
 * Filter mit mindestens einer Person: „Mein Niveau“, meine Liga („Liga 5“), „Alle“, dann die anderen Niveaus, die nächsten zuerst
 * und bei gleichem Abstand das stärkere. Ohne Klassierung gilt Hobby, wie in der Vorschau. Leer, wenn es nichts zu wählen
 * gibt.
 */
export function levelFilters(people, me, league = null) {
  const indexOf = (band) => LEVEL_BANDS.findIndex((b) => b.id === band);
  const mine = indexOf(levelBand(me.sttClass));
  const used = new Set(people.map((p) => levelBand(p.sttClass)));
  const inLeague = people.filter((p) => isIn(league, p));
  if (inLeague.length > 0) used.add(LEVEL_BANDS[mine].id);
  const bands = LEVEL_BANDS.filter((b) => used.has(b.id)).sort(
    (a, b) => Math.abs(indexOf(a.id) - mine) - Math.abs(indexOf(b.id) - mine) || indexOf(a.id) - indexOf(b.id),
  );
  const all = { id: 'all', label: 'Alle' };
  const own = inLeague.length > 0 ? [{ id: 'league', label: league.name }] : [];
  // Alle gleich stark: „Mein Niveau“ wäre dasselbe wie „Alle“
  if (bands.length < 2) return inLeague.length > 0 && inLeague.length < people.length ? [all, ...own] : [];
  const [first, ...rest] = bands;
  if (indexOf(first.id) !== mine) return [all, ...bands];
  return [{ id: first.id, label: 'Mein Niveau' }, ...own, all, ...rest];
}
