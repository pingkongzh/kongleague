import { describe, expect, it } from 'vitest';
import { planNextMonth } from '../rules/rollover';
import { monthDeadlines } from '../rules/deadlines';
import {
  dayNumber,
  countdownText,
  daysUntil,
  deadlineCountdown,
  newLeagueTier,
  signUpDeadline,
  signUpPhase,
  startOutlook,
  startText,
  timeUntil,
} from './monthStart';

const at = (iso) => new Date(iso);
const LEVELS = ['Hobby', 'D2', 'C8', 'B12', 'D4', 'C6'];
const players = Array.from({ length: 14 }, (_, i) => ({
  id: `p${i}`,
  nickname: `P${i}`,
  sttClass: LEVELS[i % LEVELS.length],
  status: 'active',
}));

describe('startOutlook', () => {
  const now = at('2026-12-23T12:00:00Z');

  it('zeigt allen dieselbe Liga, die der echte Start am 1. Januar ergibt', () => {
    // So ruft die Funktion rollover den Plan für den Startmonat auf
    const { leagues } = planNextMonth({ leagues: [], matches: [], newPlayers: players, seed: '2027-01-01' });
    players.forEach((p) => {
      const { days, tier, mates } = startOutlook({ players, meId: p.id, now });
      expect(days).toBe(9);
      expect([p.id, ...mates.map((m) => m.id)].sort()).toEqual([...leagues[tier - 1]].sort());
    });
  });
  it('zählt in Schweizer Zeit und bleibt bei 0, bis der Startmonat angelegt ist', () => {
    const daysAt = (iso) => startOutlook({ players, meId: 'p0', now: at(iso) })?.days;
    expect(daysAt('2026-12-31T23:59:00+01:00')).toBe(1);
    expect(daysAt('2027-01-01T00:01:00+01:00')).toBe(0);
    expect(daysAt('2027-01-04T10:00:00+01:00')).toBe(0);
  });
  it('zeigt nichts für Pausierte, bei zu wenigen Leuten und viel zu früh', () => {
    const paused = players.map((p) => (p.id === 'p0' ? { ...p, status: 'paused' } : p));
    expect(startOutlook({ players: paused, meId: 'p0', now })).toBeNull();
    expect(startOutlook({ players: players.slice(0, 2), meId: 'p0', now })).toBeNull();
    expect(startOutlook({ players, meId: 'p0', now: at('2026-12-10T12:00:00Z') })).toBeNull();
  });
});

describe('newLeagueTier', () => {
  const season = (createdAt, extra = {}) => ({
    month: '2027-02-01',
    status: 'active',
    createdAt: at(createdAt),
    leagues: [
      { tier: 1, playerIds: ['a', 'b', 'c'] },
      { tier: 2, playerIds: ['me', 'd', 'e'] },
    ],
    ...extra,
  });
  const auto = season('2027-02-01T00:00:05+01:00');

  it('gilt am ganzen ersten Tag, an dem man sie sieht, auch wenn das erst am 5. ist', () => {
    const first = at('2027-02-05T08:00:00+01:00');
    expect(newLeagueTier(auto, 'me', null, first)).toBe(2);
    expect(newLeagueTier(auto, 'me', dayNumber(first), at('2027-02-05T23:59:00+01:00'))).toBe(2);
    expect(newLeagueTier(auto, 'me', dayNumber(first), at('2027-02-06T00:00:00+01:00'))).toBeNull();
  });
  it('kommt auch noch, wenn der Monat erst später angelegt wird, aber nie vor dem 1.', () => {
    const late = season('2027-02-01T09:00:00+01:00');
    expect(newLeagueTier(late, 'me', null, at('2027-02-01T09:30:00+01:00'))).toBe(2);
    expect(newLeagueTier(auto, 'me', null, at('2027-01-31T23:00:00+01:00'))).toBeNull();
  });
  it('zeigt nichts ohne Liga, ohne Monat oder in einem abgeschlossenen Monat', () => {
    const now = at('2027-02-01T12:00:00+01:00');
    expect(newLeagueTier(auto, 'x', null, now)).toBeNull();
    expect(newLeagueTier(null, 'me', null, now)).toBeNull();
    expect(newLeagueTier(season('2027-02-01T00:00:05+01:00', { status: 'completed' }), 'me', null, now)).toBeNull();
  });
});

describe('Countdown', () => {
  const text = (iso) => {
    const { days, hours } = timeUntil('2027-04-01', at(iso));
    return countdownText(days, hours);
  };
  it('zählt Tage, am letzten Tag Stunden, auch nach der Zeitumstellung', () => {
    expect(text('2027-03-22T09:00:00+01:00')).toBe('noch 10 Tage');
    expect(text('2027-03-30T23:00:00+02:00')).toBe('noch 2 Tage');
    expect(text('2027-03-31T20:00:00+02:00')).toBe('noch 4 Stunden');
    expect(text('2027-03-31T23:30:00+02:00')).toBe('noch 1 Stunde');
    expect(text('2027-04-01T00:10:00+02:00')).toBe('bald geht es los');
    expect(countdownText(1)).toBe('noch 1 Tag');
  });
});

it('daysUntil zählt Kalendertage in Schweizer Zeit', () => {
  const from = at('2027-02-20T00:00:00+01:00');
  expect(daysUntil(from, at('2027-02-12T09:00:00+01:00'))).toBe(8);
  expect(daysUntil(from, at('2027-02-19T23:59:00+01:00'))).toBe(1);
});

it('nennt in der eigenen Vorschau den Start', () => {
  expect([startText(4), startText(1), startText(0)]).toEqual(['Start in 4 Tagen', 'Start morgen', 'Bald geht es los']);
  expect([startText(1, 5), startText(1, 1)]).toEqual(['Start in 5 Stunden', 'Start in 1 Stunde']);
});

describe('Anmeldeschluss', () => {
  const january = { deadlines: monthDeadlines(2027, 1) };

  it('ist immer am letzten Tag um 22:00, auch vor dem ersten Monat', () => {
    expect(signUpDeadline(null)).toEqual(new Date('2026-12-31T22:00:00+01:00'));
    expect(signUpDeadline(january)).toEqual(new Date('2027-01-31T22:00:00+01:00'));
  });

  it('bleibt vor dem ersten Monat zu, bis ein Admin ihn gestartet hat', () => {
    expect(signUpPhase(null, new Date('2026-12-31T21:59:59+01:00'))).toBe('open');
    expect(signUpPhase(null, new Date('2026-12-31T22:00:00+01:00'))).toBe('rosterFrozen');
    expect(signUpPhase(null, new Date('2027-01-01T09:00:00+01:00'))).toBe('rosterFrozen');
    expect(signUpPhase(january, new Date('2027-01-01T09:00:00+01:00'))).toBe('open');
  });

  it('zählt erst in den letzten sieben Tagen', () => {
    const text = (iso) => deadlineCountdown(signUpDeadline(january), new Date(iso));
    expect(text('2027-01-01T12:00:00+01:00')).toBeNull();
    expect(text('2027-01-23T23:59:00+01:00')).toBeNull();
    expect(text('2027-01-24T00:00:00+01:00')).toEqual({ text: 'noch 7 Tage', soon: false });
  });

  it('zählt Tage, am letzten Tag Stunden, in der letzten Stunde Minuten', () => {
    const text = (iso) => deadlineCountdown(signUpDeadline(null), new Date(iso));
    expect(text('2026-12-28T12:00:00+01:00')).toEqual({ text: 'noch 3 Tage', soon: false });
    expect(text('2026-12-30T23:30:00+01:00')).toEqual({ text: 'noch 1 Tag', soon: false });
    expect(text('2026-12-31T00:00:00+01:00')).toEqual({ text: 'noch 22 Std.', soon: true });
    expect(text('2026-12-31T18:40:00+01:00')).toEqual({ text: 'noch 3 Std.', soon: true });
    expect(text('2026-12-31T21:00:00+01:00')).toEqual({ text: 'noch 1 Std.', soon: true });
    expect(text('2026-12-31T21:15:00+01:00')).toEqual({ text: 'noch 45 Min.', soon: true });
    expect(text('2026-12-31T21:59:30+01:00')).toEqual({ text: 'noch 1 Min.', soon: true });
    expect(text('2026-12-31T22:00:00+01:00')).toBeNull();
  });
});
