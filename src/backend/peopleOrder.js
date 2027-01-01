// Reihenfolge der Leute und Filter in der Suche, aus der Sicht der Person, die sucht.
import { sttRank } from '../rules/placement';
import { LEVEL_BANDS, levelBand } from './nextMonthPreview';

/** Ähnlichste Klassierung zuerst (wie „auf deinem Niveau“ in der Vorschau), dann mit Foto, dann nach Name. */
export function sortByCloseness(people, me) {
  const distance = (p) => Math.abs(sttRank(p.sttClass) - sttRank(me.sttClass));
  return [...people].sort(
    (a, b) =>
      distance(a) - distance(b) ||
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

/** Passt die Person zum Filter? Zu „Mein Niveau“ gehört immer auch die eigene Gruppe, wenn sie gemischt ist. */
export const fitsLevel = (player, level, me, group) =>
  level === 'all' || levelBand(player.sttClass) === level || (level === levelBand(me.sttClass) && group.has(player.id));

/**
 * Filter mit mindestens einer Person: „Mein Niveau“, „Alle“, dann die anderen Niveaus, die nächsten zuerst und bei
 * gleichem Abstand das stärkere. Ohne Klassierung gilt Hobby, wie in der Vorschau. Leer, wenn es nichts zu wählen gibt.
 */
export function levelFilters(people, me, group = new Set()) {
  const indexOf = (band) => LEVEL_BANDS.findIndex((b) => b.id === band);
  const mine = indexOf(levelBand(me.sttClass));
  const used = new Set(people.map((p) => levelBand(p.sttClass)));
  if (people.some((p) => group.has(p.id))) used.add(LEVEL_BANDS[mine].id);
  const bands = LEVEL_BANDS.filter((b) => used.has(b.id)).sort(
    (a, b) => Math.abs(indexOf(a.id) - mine) - Math.abs(indexOf(b.id) - mine) || indexOf(a.id) - indexOf(b.id),
  );
  if (bands.length < 2) return [];
  const all = { id: 'all', label: 'Alle' };
  const [first, ...rest] = bands;
  return indexOf(first.id) === mine ? [{ id: first.id, label: 'Mein Niveau' }, all, ...rest] : [all, ...bands];
}
