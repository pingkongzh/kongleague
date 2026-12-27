import { describe, expect, it } from 'vitest';
import { leagueProgress, monthShares, monthSummary, rolloverDelay } from './monthOverview';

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

describe('monthShares', () => {
  const game = (player1Id, player2Id, score1 = null, score2 = null) => ({
    leagueId: 'x',
    player1Id,
    player2Id,
    score1,
    score2,
  });
  // Vier Leute, sechs Partien, je zwei Pflichtspiele
  const running = (...played) => ({
    leagues: [{ id: 'x', playerIds: ['a', 'b', 'c', 'd'] }],
    matches: ['ab', 'ac', 'ad', 'bc', 'bd', 'cd'].map(([p, q]) =>
      played.includes(p + q) ? game(p, q, 3, 1) : game(p, q),
    ),
  });

  it('zählt Pflichtspiele pro Person, zusätzliche Spiele gleichen nichts aus', () => {
    // a hat drei Spiele (zählt zwei), b, c und d je eines
    expect(monthShares(running('ab', 'ac', 'ad'))).toEqual({
      games: { done: 3, total: 6, percent: 50 },
      required: { done: 5, total: 8, percent: 62 },
    });
  });
  it('0 % ohne Spiel, Pflichtspiele können vor den Partien auf 100 % sein', () => {
    expect(monthShares(running()).games.percent).toBe(0);
    const { games, required } = monthShares(running('ab', 'cd', 'ac', 'bd'));
    expect([games.percent, required.percent]).toEqual([66, 100]);
  });
});
