import { describe, expect, it } from 'vitest';
import { leagueProgress, monthSummary, rolloverDelay } from './monthOverview';

describe('rolloverDelay', () => {
  const delay = (iso) => rolloverDelay({ month: '2027-02-01' }, new Date(iso));

  it('meldet nichts, solange der Monat läuft', () => {
    expect(delay('2027-02-28T23:59:00+01:00')).toBe(null);
  });

  it('wartet zuerst ab und meldet den Wechsel nach zwei Stunden als ausgeblieben', () => {
    expect(delay('2027-03-01T00:00:00+01:00')).toBe('pending');
    expect(delay('2027-03-01T01:59:00+01:00')).toBe('pending');
    expect(delay('2027-03-01T02:00:00+01:00')).toBe('late');
  });
});

describe('monthSummary', () => {
  it('zählt als gesperrt nur, wer diesen Monat aussetzt', () => {
    const players = [
      { id: 'a', status: 'active' },
      { id: 'b', status: 'blocked' }, // von einem Admin für den nächsten Monat gesperrt, spielt noch
      { id: 'c', status: 'blocked' },
      { id: 'd', status: 'paused' },
    ];
    expect(monthSummary({ players, activeMemberIds: new Set(['a', 'b']), leagueCount: 1 })).toEqual({
      people: 2,
      leagues: 1,
      banned: 1,
    });
  });
});

describe('leagueProgress', () => {
  it('zählt pro Liga und nennt zuerst, wo am wenigsten läuft', () => {
    const match = (leagueId, score1) => ({ leagueId, score1 });
    const running = {
      leagues: [
        { id: 'x', playerIds: ['a'] },
        { id: 'y', playerIds: ['b'] },
        { id: 'z', playerIds: ['c'] },
      ],
      matches: [match('x', 3), match('x', null), match('y', null), match('z', 0), match('z', 3)],
    };
    expect(leagueProgress(running).map((l) => [l.tier, l.played, l.total])).toEqual([
      [2, 0, 1],
      [1, 1, 2],
      [3, 2, 2],
    ]);
  });
});
