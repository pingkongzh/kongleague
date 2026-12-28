import { describe, expect, it } from 'vitest';
import { groupPreview } from './groupPreview';
import { bannedByAdmin, isQuiet, openRequiredGames, outOfReach, reminderText } from './requiredGames';

const ids = ['a', 'b', 'c', 'd'];
const player = (id, status = 'active') => ({ id, nickname: id.toUpperCase(), sttClass: 'D2', status });
const match = (player1Id, player2Id, played) => ({
  player1Id,
  player2Id,
  score1: played ? 3 : null,
  score2: played ? 1 : null,
});
// Pflicht sind 2 von 3 Spielen: a hat 2, b und c haben 1, d hat keines
const running = {
  leagues: [{ id: 'l1', playerIds: ids }],
  matches: [
    match('a', 'b', true),
    match('a', 'c', true),
    match('a', 'd', false),
    match('b', 'c', false),
    match('b', 'd', false),
    match('c', 'd', false),
  ],
};

describe('openRequiredGames', () => {
  const players = ids.map((id) => player(id));

  it('nennt fehlende Spiele und offene Gegner, ohne Spiel zuoberst', () => {
    expect(
      openRequiredGames({ players, running }).map((r) => [r.player.id, r.played, r.missing, r.opponents.join()]),
    ).toEqual([
      ['d', 0, 2, 'A,B,C'],
      ['b', 1, 1, 'C,D'],
      ['c', 1, 1, 'B,D'],
    ]);
  });

  it('lässt weg, wer im nächsten Monat nicht angemeldet ist, und deckt sich mit der Gruppen-Vorschau', () => {
    const mixed = players.map((p) => (p.id === 'b' ? player('b', 'paused') : p));
    const found = openRequiredGames({ players: mixed, running }).map((r) => r.player.id);
    expect(found).toEqual(['d', 'c']);
    const activeSeason = {
      id: 's1',
      month: '2027-01-01',
      deadlines: {
        planningFrom: new Date('2027-01-19T23:00:00Z'),
        rosterFreeze: new Date('2027-01-31T21:00:00Z'),
        resultLock: new Date('2027-01-31T21:00:00Z'),
      },
    };
    const preview = groupPreview({ players: mixed, activeSeason, running, now: new Date('2027-01-25T12:00:00Z') });
    expect(preview.missingGames.map((p) => p.id).sort()).toEqual([...found].sort());
  });
});

describe('outOfReach', () => {
  it('meldet nach dem zweiten Forfait, dass die Pflichtspiele nicht mehr möglich sind', () => {
    const forfeit = (p1, p2, by) => ({ ...match(p1, p2, true), forfeitBy: by });
    const withForfeits = (...given) => ({ ...running, matches: [...given, ...running.matches.slice(given.length)] });
    const find = (r) =>
      openRequiredGames({ players: ids.map((id) => player(id)), running: r }).find((e) => e.player.id === 'a');
    const one = find(withForfeits(forfeit('a', 'b', 'a'), match('a', 'c', false)));
    expect([one.played, one.missing, outOfReach(one)]).toEqual([0, 2, false]);
    const two = find(withForfeits(forfeit('a', 'b', 'a'), forfeit('a', 'c', 'a')));
    expect([two.played, two.missing, outOfReach(two)]).toEqual([0, 2, true]);
  });
});

describe('bannedByAdmin', () => {
  it('nennt nur Gesperrte, die im laufenden Monat noch spielen', () => {
    const players = [player('a'), player('c', 'blocked'), player('b', 'blocked'), player('x', 'blocked')];
    expect(bannedByAdmin(players, new Set(['a', 'b', 'c'])).map((p) => p.id)).toEqual(['b', 'c']);
  });
});

describe('reminderText', () => {
  const base = { from: 'Mika', month: 'Februar', nextMonth: 'März', deadline: new Date('2027-02-28T21:00:00Z') };

  it('nennt Anzahl, offene Spiele und Frist', () => {
    const entry = { player: player('d'), missing: 2, opponents: ['A', 'B', 'C'] };
    expect(reminderText({ ...base, entry })).toBe(
      'Hoi D, kleine Erinnerung: Im Februar fehlen dir noch 2 Pflichtspiele. Offen sind deine Spiele gegen A, B und C. ' +
        'Zeit hast du bis Sonntag, 28. Februar, 22 Uhr, dann bist du auch im März dabei. Liebe Grüsse, Mika',
    );
  });

  it('stimmt auch in der Einzahl', () => {
    const text = reminderText({ ...base, entry: { player: player('b'), missing: 1, opponents: ['C'] } });
    expect(text).toContain('fehlt dir noch 1 Pflichtspiel. Offen ist dein Spiel gegen C.');
  });
});

describe('isQuiet', () => {
  const now = new Date('2027-01-22T12:00:00Z');
  it('gilt ab 7 Tagen, ohne Angabe nie', () => {
    expect(isQuiet('2027-01-15T12:00:00Z', now)).toBe(true);
    expect(isQuiet('2027-01-16T12:00:00Z', now)).toBe(false);
    expect(isQuiet(null, now)).toBe(false);
  });
});
