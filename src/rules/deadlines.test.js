import { describe, expect, it } from 'vitest';
import {
  canChangeRoster,
  canCorrectResult,
  canEnterResult,
  correctionDeadline,
  leagueMonthOf,
  monthDeadlines,
  monthPhase,
  zurichTime,
} from './deadlines.js';

const iso = (d) => d.toISOString();

describe('Schweizer Zeit', () => {
  it('rechnet Winterzeit (UTC+1) und Sommerzeit (UTC+2) richtig um', () => {
    expect(iso(zurichTime(2027, 1, 15, 20))).toBe('2027-01-15T19:00:00.000Z');
    expect(iso(zurichTime(2027, 7, 15, 20))).toBe('2027-07-15T18:00:00.000Z');
  });

  it('ordnet einen Zeitpunkt dem Monat in Schweizer Zeit zu', () => {
    // 31. Dezember 23:30 UTC ist in Zürich schon der 1. Januar 00:30
    expect(leagueMonthOf(new Date('2026-12-31T23:30:00Z'))).toEqual({ year: 2027, month: 1 });
  });
});

describe('Fristen eines Monats', () => {
  it('Januar 2027: Banner ab 20., Anmeldung und Resultate bis 31. 22:00, Wechsel 1. Feb 00:00', () => {
    const d = monthDeadlines(2027, 1);
    expect(iso(d.planningFrom)).toBe('2027-01-19T23:00:00.000Z');
    expect(iso(d.rosterFreeze)).toBe('2027-01-31T21:00:00.000Z');
    expect(iso(d.resultLock)).toBe('2027-01-31T21:00:00.000Z');
    expect(iso(d.rollover)).toBe('2027-01-31T23:00:00.000Z');
  });

  it('Dezember 2026: Anmeldung bis 31. 22:00, Wechsel ins neue Jahr', () => {
    const d = monthDeadlines(2026, 12);
    expect(iso(d.rosterFreeze)).toBe('2026-12-31T21:00:00.000Z');
    expect(iso(d.rollover)).toBe('2026-12-31T23:00:00.000Z');
  });

  it('Februar im Schaltjahr und sonst', () => {
    expect(iso(monthDeadlines(2028, 2).resultLock)).toBe('2028-02-29T21:00:00.000Z');
    expect(iso(monthDeadlines(2027, 2).resultLock)).toBe('2027-02-28T21:00:00.000Z');
  });

  it('März 2027 mit Umstellung auf Sommerzeit am 28.', () => {
    const d = monthDeadlines(2027, 3);
    expect(iso(d.rosterFreeze)).toBe('2027-03-31T20:00:00.000Z');
    expect(iso(d.resultLock)).toBe('2027-03-31T20:00:00.000Z');
    expect(iso(d.rollover)).toBe('2027-03-31T22:00:00.000Z');
  });

  it('Oktober 2027 mit Umstellung auf Winterzeit am 31.', () => {
    const d = monthDeadlines(2027, 10);
    expect(iso(d.rosterFreeze)).toBe('2027-10-31T21:00:00.000Z');
    expect(iso(d.resultLock)).toBe('2027-10-31T21:00:00.000Z');
    expect(iso(d.rollover)).toBe('2027-10-31T23:00:00.000Z');
  });
});

describe('Was wann erlaubt ist', () => {
  const d = monthDeadlines(2027, 1);

  it('An- und Abmelden bis zum letzten Tag 22:00, wie die Resultate', () => {
    expect(canChangeRoster(zurichTime(2027, 1, 31, 21, 59), d)).toBe(true);
    expect(canChangeRoster(zurichTime(2027, 1, 31, 22, 0), d)).toBe(false);
  });

  it('Resultate eintragen bis zum letzten Tag 22:00', () => {
    expect(canEnterResult(zurichTime(2027, 1, 31, 21, 59), d)).toBe(true);
    expect(canEnterResult(zurichTime(2027, 1, 31, 22, 0), d)).toBe(false);
  });

  it('Korrektur 24 Stunden lang', () => {
    const entered = zurichTime(2027, 1, 10, 18);
    expect(iso(correctionDeadline(entered, d.resultLock))).toBe(iso(zurichTime(2027, 1, 11, 18)));
    expect(canCorrectResult(zurichTime(2027, 1, 11, 17, 59), entered, d)).toBe(true);
    expect(canCorrectResult(zurichTime(2027, 1, 11, 18, 0), entered, d)).toBe(false);
  });

  it('Korrektur höchstens bis zur Resultatsperre', () => {
    const entered = zurichTime(2027, 1, 31, 21, 59);
    expect(iso(correctionDeadline(entered, d.resultLock))).toBe(iso(d.resultLock));
    expect(canCorrectResult(zurichTime(2027, 1, 31, 22, 1), entered, d)).toBe(false);
  });

  it('Phasen des Monats', () => {
    expect(monthPhase(zurichTime(2027, 1, 19, 23, 59), d)).toBe('open');
    expect(monthPhase(zurichTime(2027, 1, 20, 0, 0), d)).toBe('planning');
    expect(monthPhase(zurichTime(2027, 1, 31, 21, 59), d)).toBe('planning');
    expect(monthPhase(zurichTime(2027, 1, 31, 22, 0), d)).toBe('resultsLocked');
  });
});
