// Rund um den Beginn eines Liga-Monats: die eigene Liga vor dem ersten Monat und der Hinweis auf die neue Liga.
import { leagueMonthOf, monthDeadlines, monthPhase, zurichParts, zurichTime } from '../rules/deadlines';
import { FIRST_MONTH, groupPreview } from './groupPreview';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** So viele Tage vor dem Start erscheint die eigene Liga. */
const OUTLOOK_DAYS = 12;
/** So viele Tage vor dem Anmeldeschluss beginnt der Countdown, vorher reicht das Datum. */
const COUNTDOWN_DAYS = 7;
/** So viele Tage steht die neue Liga zuoberst in „Meine Spiele“: vom 1. bis und mit dem 3. */
const NEW_LEAGUE_DAYS = 3;

/** Fortlaufende Nummer des Kalendertags in Schweizer Zeit. */
function dayNumber(date) {
  const p = zurichParts(date);
  return Date.UTC(p.year, p.month - 1, p.day) / DAY_MS;
}

/** Kalendertage bis zu einem Zeitpunkt, 0 am selben Tag. */
export const daysUntil = (date, now) => dayNumber(date) - dayNumber(now);

/** Nummer des ersten Tags eines Liga-Monats ('2027-01-01'). */
function firstDay(month) {
  const [year, m] = month.split('-').map(Number);
  return dayNumber(zurichTime(year, m, 1));
}

/** Zeit bis zum Beginn eines Liga-Monats: days in Kalendertagen, hours in angefangenen Stunden; 0, wenn er begonnen hat. */
export function timeUntil(month, now) {
  const [year, m] = month.split('-').map(Number);
  return {
    days: Math.max(0, firstDay(month) - dayNumber(now)),
    hours: Math.max(0, Math.ceil((zurichTime(year, m, 1) - now) / HOUR_MS)),
  };
}

/** Countdown bis zum neuen Monat, mit hours am letzten Tag in Stunden. */
export function countdownText(days, hours = null) {
  if (days === 0) return 'bald geht es los';
  if (days > 1) return `noch ${days} Tage`;
  if (hours === null) return 'noch 1 Tag';
  return hours === 1 ? 'noch 1 Stunde' : `noch ${hours} Stunden`;
}

/**
 * Bis wann man sich für den kommenden Monat an- und abmelden kann, immer am letzten Tag um 22:00. Vor dem ersten
 * Monat kennt die Datenbank noch keine Frist, dann gilt der Vormonat; diese Frist beachtet nur die App.
 * @param season  laufender Monat oder null vor dem ersten Monat
 */
export function signUpDeadline(season) {
  if (season) return season.deadlines.rosterFreeze;
  const { year, month } = leagueMonthOf(new Date(zurichTime(FIRST_MONTH.year, FIRST_MONTH.month, 1) - DAY_MS));
  return monthDeadlines(year, month).rosterFreeze;
}

/** Phase des laufenden Monats (siehe rules/deadlines), vor dem ersten Monat 'open' und nach der Frist 'rosterFrozen'. */
export function signUpPhase(season, now = new Date()) {
  if (season) return monthPhase(now, season.deadlines);
  return now < signUpDeadline(null) ? 'open' : 'rosterFrozen';
}

/** Zeit bis zum Anmeldeschluss in den letzten sieben Tagen: { text, soon }, am letzten Tag in Stunden, in der letzten Stunde in Minuten (soon). null davor und danach. */
export function deadlineCountdown(deadline, now) {
  if (now >= deadline) return null;
  const days = daysUntil(deadline, now);
  if (days > COUNTDOWN_DAYS) return null;
  if (days > 0) return { text: `noch ${days} ${days === 1 ? 'Tag' : 'Tage'}`, soon: false };
  const minutes = Math.ceil((deadline - now) / (60 * 1000));
  return { text: minutes < 60 ? `noch ${minutes} Min.` : `noch ${Math.floor(minutes / 60)} Std.`, soon: true };
}

/** Wie countdownText, aber klar als Start: Gleich darüber zählt der Anmeldeschluss, der früher ist. */
export function startText(days, hours = null) {
  if (days === 0) return 'Bald geht es los';
  if (days > 1) return `Start in ${days} Tagen`;
  if (hours === null) return 'Start morgen';
  return hours === 1 ? 'Start in 1 Stunde' : `Start in ${hours} Stunden`;
}

/**
 * Eigene Liga im Startmonat nach heutigem Stand, gerechnet wie die Gruppen-Vorschau der Admins und der echte Start.
 * Nur solange es noch keinen laufenden Monat gibt.
 * @returns { days, hours, tier, leagueCount, mates } oder null, wenn es nichts zu zeigen gibt (pausiert, zu wenige Leute, noch zu früh).
 *          days: Tage bis zum Start, 0 ab dem 1., bis ein Admin den Startmonat angelegt hat
 */
export function startOutlook({ players, meId, now = new Date() }) {
  const { month, leagues } = groupPreview({ players, activeSeason: null, now });
  const { days, hours } = timeUntil(month, now);
  const index = leagues.findIndex((ids) => ids.includes(meId));
  if (index === -1 || days > OUTLOOK_DAYS) return null;
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return {
    days,
    hours,
    tier: index + 1,
    leagueCount: leagues.length,
    mates: leagues[index].filter((id) => id !== meId).map((id) => byId[id]),
  };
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
