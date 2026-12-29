import { describe, expect, it } from 'vitest';
import { leagueMoves, previousSeason } from './leagueMoves';

describe('Auf- und Absteiger des letzten Monats', () => {
  const leagues = [
    { tier: 1, playerIds: ['a', 'b'] },
    { tier: 2, playerIds: ['c', 'd', 'neu'] },
  ];
  const row = (profile_id, tier) => ({ profile_id, leagues: { tier } });

  it('vergleicht die Liga mit dem Vormonat, Neue und Rückkehrer haben kein Zeichen', () => {
    expect(leagueMoves(leagues, [row('a', 1), row('b', 2), row('c', 1), row('d', 3), row('weg', 1)])).toEqual({
      b: 'up',
      c: 'down',
      d: 'up',
    });
    expect(leagueMoves(leagues, [])).toEqual({});
  });

  it('Vormonat ist der letzte vor dem gezeigten, beim ersten gibt es keinen', () => {
    const seasons = ['2027-02-01', '2026-12-01', '2027-01-01'].map((month) => ({ month }));
    expect(previousSeason(seasons, seasons[0]).month).toBe('2027-01-01');
    expect(previousSeason(seasons, seasons[1])).toBeNull();
    expect(previousSeason(seasons, null)).toBeNull();
  });
});
