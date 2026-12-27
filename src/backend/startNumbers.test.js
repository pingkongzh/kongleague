import { describe, expect, it } from 'vitest';
import { crowdText, departureMonth } from './startNumbers';

const beforeStart = { month: null, people: 45, leagues: null };
const january = { month: '2027-01-01', people: 45, leagues: 11 };

describe('departureMonth', () => {
  it('vor dem Start und am 1. Januar, bis der erste Monat angelegt ist: Januar', () => {
    expect(departureMonth(beforeStart, new Date('2026-12-27T12:00:00Z'))).toBe('Januar');
    expect(departureMonth(beforeStart, new Date('2027-01-01T08:00:00Z'))).toBe('Januar');
  });

  it('im laufenden Monat der nächste, auch über den Jahreswechsel', () => {
    expect(departureMonth(january, new Date('2027-01-01T10:00:00Z'))).toBe('Februar');
    expect(departureMonth({ ...january, month: '2027-12-01' }, new Date('2027-12-31T22:30:00Z'))).toBe('Januar');
  });

  it('ohne Zahlen nach dem Kalender, Wechsel um Mitternacht in der Schweiz', () => {
    expect(departureMonth(null, new Date('2026-12-27T12:00:00Z'))).toBe('Januar');
    expect(departureMonth(null, new Date('2027-01-31T22:59:00Z'))).toBe('Februar');
    expect(departureMonth(null, new Date('2027-01-31T23:01:00Z'))).toBe('März');
    expect(departureMonth(null, new Date('2027-12-15T12:00:00Z'))).toBe('Januar');
  });
});

describe('crowdText', () => {
  it('zeigt den laufenden Monat', () => {
    expect(crowdText({ ...january, people: 47, leagues: 12 })).toBe('47 Leute · 12 Ligen');
    expect(crowdText({ ...january, people: 4, leagues: 1 })).toBe('4 Leute · 1 Liga');
  });

  it('rechnet die Ligen vor dem Start aus', () => {
    expect(crowdText(beforeStart)).toBe('45 Leute · 11 Ligen');
  });

  it('zeigt nichts ohne Zahlen oder ohne Liga', () => {
    expect(crowdText(null)).toBeNull();
    expect(crowdText({ ...beforeStart, people: 2 })).toBeNull();
    expect(crowdText({ ...january, people: 0, leagues: 0 })).toBeNull();
  });
});
