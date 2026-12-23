// Fristen eines Liga-Monats. Alle Zeiten gelten in Schweizer Zeit (Europe/Zurich),
// auch über die Umstellung auf Sommer- und Winterzeit hinweg.

export const TIME_ZONE = 'Europe/Zurich';
export const PLANNING_BANNER_DAY = 20;
export const CORRECTION_WINDOW_MS = 24 * 60 * 60 * 1000;

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Datum und Uhrzeit eines Zeitpunkts in Schweizer Zeit. */
export function zurichParts(date) {
  const parts = {};
  partsFormatter.formatToParts(date).forEach((p) => {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  });
  return parts; // { year, month (1–12), day, hour, minute, second }
}

function offsetMs(utcMs) {
  const p = zurichParts(new Date(utcMs));
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Schweizer Ortszeit → Zeitpunkt. month ist 1–12. */
export function zurichTime(year, month, day, hour = 0, minute = 0) {
  const naive = Date.UTC(year, month - 1, day, hour, minute);
  let utc = naive - offsetMs(naive);
  utc = naive - offsetMs(utc); // zweiter Schritt für Tage mit Zeitumstellung
  return new Date(utc);
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Fristen für einen Monat (month 1–12):
 * - planningFrom: ab dem 20. Banner „Planung für den Folgemonat läuft“
 * - rosterFreeze: letzter Tag 22:00, danach kein An- oder Abmelden mehr
 * - resultLock: gleichzeitig, danach keine Resultate und Korrekturen mehr
 * - rollover: 1. des Folgemonats 00:00, Monatswechsel
 */
export function monthDeadlines(year, month) {
  const last = daysInMonth(year, month);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const closing = zurichTime(year, month, last, 22);
  return {
    planningFrom: zurichTime(year, month, PLANNING_BANNER_DAY),
    rosterFreeze: closing,
    resultLock: closing,
    rollover: zurichTime(nextYear, nextMonth, 1),
  };
}

/** Liga-Monat, zu dem ein Zeitpunkt gehört (nach Schweizer Zeit). */
export function leagueMonthOf(date) {
  const p = zurichParts(date);
  return { year: p.year, month: p.month };
}

/** Bis wann der Gegner ein Resultat korrigieren oder anfechten kann: 24 h, höchstens bis zur Resultatsperre. */
export function correctionDeadline(enteredAt, resultLock) {
  return new Date(Math.min(enteredAt.getTime() + CORRECTION_WINDOW_MS, resultLock.getTime()));
}

export function canEnterResult(now, deadlines) {
  return now < deadlines.resultLock;
}

export function canChangeRoster(now, deadlines) {
  return now < deadlines.rosterFreeze;
}

export function canCorrectResult(now, enteredAt, deadlines) {
  return now < correctionDeadline(enteredAt, deadlines.resultLock);
}

/**
 * 'open' → 'planning' (ab dem 20.) → 'resultsLocked'. 'rosterFrozen' kommt nur vor, wenn in der Datenbank der
 * Anmeldeschluss eines Monats vor der Resultatsperre liegt (so war es bis Dezember 2026).
 */
export function monthPhase(now, deadlines) {
  if (now >= deadlines.resultLock) return 'resultsLocked';
  if (now >= deadlines.rosterFreeze) return 'rosterFrozen';
  if (now >= deadlines.planningFrom) return 'planning';
  return 'open';
}
