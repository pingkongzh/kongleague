import { describe, expect, it } from 'vitest';
import { leagueOneWinner } from './leagueWinner';

const rows = [
  ['a', 1],
  ['b', 1],
  ['c', 1],
  ['d', 2],
  ['e', 2],
].map(([profile_id, tier]) => ({ profile_id, leagues: { tier } }));
const match = (player1Id, player2Id, score1, score2, leagueId = 'l1') => ({
  leagueId,
  player1Id,
  player2Id,
  score1,
  score2,
});

describe('Sieg in Liga 1', () => {
  it('wer zuoberst in der Tabelle steht, andere Ligen zählen nicht', () =>
    expect(
      leagueOneWinner(rows, [
        match('a', 'b', 1, 3),
        match('b', 'c', 3, 0),
        match('a', 'c', 3, 0),
        match('d', 'e', 3, 0, 'l2'),
      ]),
    ).toBe('b'));
  it('nicht gespielte Partien stören nicht', () =>
    expect(
      leagueOneWinner(rows, [match('a', 'b', null, null), match('b', 'c', 0, 3), match('a', 'c', null, null)]),
    ).toBe('c'));
  it('ohne gespielte Partie oder ohne Daten gewinnt niemand', () => {
    expect(leagueOneWinner(rows, [match('a', 'b', null, null)])).toBeNull();
    expect(leagueOneWinner(rows, [])).toBeNull();
    expect(leagueOneWinner([], [])).toBeNull();
  });
});
