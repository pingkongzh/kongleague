// Rund um den Beginn eines Liga-Monats: die eigene Liga vor dem ersten Monat und der Hinweis auf die neue Liga.
import { zurichParts, zurichTime } from '../rules/deadlines';
import { groupPreview } from './groupPreview';

const DAY_MS = 24 * 60 * 60 * 1000;
/** So viele Tage vor dem Start erscheint die eigene Liga. */
const OUTLOOK_DAYS = 12;
/** So viele Tage steht die neue Liga zuoberst in „Meine Spiele“: vom 1. bis und mit dem 3. */
const NEW_LEAGUE_DAYS = 3;

/** Fortlaufende Nummer des Kalendertags in Schweizer Zeit. */
function dayNumber(date) {
  const p = zurichParts(date);
  return Date.UTC(p.year, p.month - 1, p.day) / DAY_MS;
}

/** Nummer des ersten Tags eines Liga-Monats ('2027-01-01'). */
function firstDay(month) {
  const [year, m] = month.split('-').map(Number);
  return dayNumber(zurichTime(year, m, 1));
}

/**
 * Eigene Liga im Startmonat nach heutigem Stand, gerechnet wie die Gruppen-Vorschau der Admins und der echte Start.
 * Nur solange es noch keinen laufenden Monat gibt.
 * @returns { days, tier, mates } oder null, wenn es nichts zu zeigen gibt (pausiert, zu wenige Leute, noch zu früh).
 *          days: Tage bis zum Start, 0 ab dem 1., bis ein Admin den Startmonat angelegt hat
 */
export function startOutlook({ players, meId, now = new Date() }) {
  const { month, leagues } = groupPreview({ players, activeSeason: null, now });
  const days = Math.max(0, firstDay(month) - dayNumber(now));
  const index = leagues.findIndex((ids) => ids.includes(meId));
  if (index === -1 || days > OUTLOOK_DAYS) return null;
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return { days, tier: index + 1, mates: leagues[index].filter((id) => id !== meId).map((id) => byId[id]) };
}

/**
 * Stufe meiner neuen Liga in den ersten drei Tagen des Monats, sonst null.
 * Wird ein Monat erst später angelegt, zählen die drei Tage ab dann.
 */
export function newLeagueTier(season, meId, now = new Date()) {
  const league = season?.status === 'active' && season.leagues.find((l) => l.playerIds.includes(meId));
  if (!league) return null;
  const start = Math.max(firstDay(season.month), dayNumber(season.createdAt));
  const day = dayNumber(now) - start;
  return day >= 0 && day < NEW_LEAGUE_DAYS ? league.tier : null;
}
