import { describe, expect, it } from 'vitest';
import { groupWins, leagueOneWinner } from './leagueWinner';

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

describe('Gruppensieg im laufenden Monat', () => {
  const leagues = [{ id: 'l', playerIds: ['a', 'b', 'c', 'd'] }];
  const games = (...list) =>
    list.map(([pair, score1, score2, extra], i) => ({
      ...match(pair[0], pair[1], score1, score2, 'l'),
      id: pair,
      status: 'entered',
      enteredAt: `2027-01-${10 + i}T12:00:00Z`,
      ...extra,
    }));
  const wins = (...list) => [...groupWins({ leagues, matches: games(...list) })];
  it('steht fest, sobald niemand mehr aufholen kann, auch mit offenen Partien', () => {
    expect(wins(['ab', 3, 0], ['ac', 3, 1])).toEqual([]);
    expect(wins(['ab', 3, 0], ['ac', 3, 1], ['ad', 3, 2])).toEqual([['ad', 'a']]);
    expect(wins(['ab', 3, 0], ['bc', 3, 0], ['cd', 3, 0], ['bd', 0, 3], ['ac', 3, 0])).toEqual([]);
  });
  it('die entscheidende Partie muss nicht die eigene sein', () =>
    expect(wins(['ab', 3, 0], ['ac', 3, 0], ['bc', 3, 0], ['cd', 3, 0], ['bd', 0, 3], ['ad', null, null])).toEqual([]));
  it('spätere Partien ändern den Zeitpunkt nicht', () =>
    expect(wins(['ab', 3, 0], ['ac', 3, 1], ['ad', 3, 2], ['bc', 3, 0])).toEqual([['ad', 'a']]));
  it('bei Punktgleichheit erst, wenn alles gespielt ist, nach der Tabelle', () =>
    expect(wins(['ab', 3, 2], ['bc', 3, 0], ['ca', 3, 2], ['ad', 3, 0], ['bd', 3, 0], ['cd', 3, 0])).toEqual([
      ['cd', 'b'],
    ]));
  it('uneinig zählt noch nicht, ein Forfait schon', () => {
    expect(wins(['ab', 3, 0], ['ac', 3, 1], ['ad', 3, 2, { status: 'disputed' }])).toEqual([]);
    expect(wins(['ab', 3, 0], ['ac', 3, 1], ['ad', 3, 0, { forfeitBy: 'd' }])).toEqual([['ad', 'a']]);
  });
});
