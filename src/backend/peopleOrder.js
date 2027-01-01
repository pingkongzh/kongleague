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

/** Wer in diesem Monat in meiner Gruppe spielt, inkl. mir; leer ohne Liga. */
export const myGroup = (season, me) =>
  new Set((season?.leagues ?? []).find((l) => l.playerIds.includes(me.id))?.playerIds ?? []);

/** Mitglieder, die diesen Monat in keiner Liga sind: Angemeldete ab nächstem Monat, Pausierte und Gesperrte. */
export function withoutLeague(season, players) {
  const inLeague = new Set((season?.leagues ?? []).flatMap((l) => l.playerIds));
  return players.filter((p) => ['active', 'paused', 'blocked'].includes(p.status) && !inLeague.has(p.id));
}

/**
 * Passt die Person zum Filter? 'group' ist „Meine Liga“. Zu „Mein Niveau“ gehört immer auch die eigene Gruppe, wenn sie
 * gemischt ist.
 */
export const fitsLevel = (player, level, me, group) =>
  level === 'all' ||
  (level === 'group' && group.has(player.id)) ||
  levelBand(player.sttClass) === level ||
  (level === levelBand(me.sttClass) && group.has(player.id));

/**
 * Filter mit mindestens einer Person: „Mein Niveau“, „Meine Liga“, „Alle“, dann die anderen Niveaus, die nächsten zuerst
 * und bei gleichem Abstand das stärkere. Ohne Klassierung gilt Hobby, wie in der Vorschau. Leer, wenn es nichts zu wählen
 * gibt. own: gehört zu mir oder zeigt alle, im Gegensatz zu den einzelnen Niveaus.
 */
export function levelFilters(people, me, group = new Set()) {
  const indexOf = (band) => LEVEL_BANDS.findIndex((b) => b.id === band);
  const mine = indexOf(levelBand(me.sttClass));
  const used = new Set(people.map((p) => levelBand(p.sttClass)));
  const inGroup = people.filter((p) => group.has(p.id));
  if (inGroup.length > 0) used.add(LEVEL_BANDS[mine].id);
  const bands = LEVEL_BANDS.filter((b) => used.has(b.id)).sort(
    (a, b) => Math.abs(indexOf(a.id) - mine) - Math.abs(indexOf(b.id) - mine) || indexOf(a.id) - indexOf(b.id),
  );
  const all = { id: 'all', label: 'Alle', own: true };
  const league = inGroup.length > 0 ? [{ id: 'group', label: 'Meine Liga', own: true }] : [];
  // Alle gleich stark: „Mein Niveau“ wäre dasselbe wie „Alle“
  if (bands.length < 2) return inGroup.length > 0 && inGroup.length < people.length ? [all, ...league] : [];
  const [first, ...rest] = bands;
  if (indexOf(first.id) !== mine) return [all, ...bands];
  return [{ id: first.id, label: 'Mein Niveau', own: true }, ...league, all, ...rest];
}
