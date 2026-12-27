import { describe, expect, it } from 'vitest';
import { isValidResult, rankLeague, requiredGames } from './ranking.js';

const m = (player1Id, player2Id, score1, score2) => ({ player1Id, player2Id, score1, score2 });
const order = (rows) => rows.map((r) => r.playerId);

describe('Resultate', () => {
  it('akzeptiert nur 3:0, 3:1, 3:2 in beide Richtungen', () => {
    expect(isValidResult(3, 0)).toBe(true);
    expect(isValidResult(1, 3)).toBe(true);
    expect(isValidResult(3, 2)).toBe(true);
    expect(isValidResult(3, 3)).toBe(false);
    expect(isValidResult(2, 1)).toBe(false);
    expect(isValidResult(4, 0)).toBe(false);
    expect(isValidResult(null, null)).toBe(false);
  });

  it('wertet offene oder ungültige Partien nicht', () => {
    const rows = rankLeague(['a', 'b'], [m('a', 'b', null, null), m('a', 'b', 2, 1)]);
    expect(rows.every((r) => r.played === 0 && r.points === 0)).toBe(true);
  });
});

describe('Punkte', () => {
  it('gibt 2 Punkte pro Sieg und 0 pro Niederlage', () => {
    const rows = rankLeague(['a', 'b'], [m('a', 'b', 3, 2)]);
    expect(rows[0]).toMatchObject({ playerId: 'a', points: 2, won: 1, setsWon: 3, setsLost: 2 });
    expect(rows[1]).toMatchObject({ playerId: 'b', points: 0, lost: 1, setDiff: -1 });
  });
});

describe('Rangfolge', () => {
  it('1. nach Punkten', () => {
    const rows = rankLeague(['a', 'b', 'c'], [m('b', 'a', 3, 0), m('b', 'c', 3, 0), m('a', 'c', 3, 0)]);
    expect(order(rows)).toEqual(['b', 'a', 'c']);
  });

  it('2. bei gleichen Punkten: mehr gespielte Partien vor besserer Satzdifferenz', () => {
    // a: 1 Sieg 3:0, 1 Niederlage 0:3 → 2 Punkte, 2 Spiele, Satzdifferenz 0
    // b: 1 Sieg 3:0 → 2 Punkte, 1 Spiel, Satzdifferenz +3
    const rows = rankLeague(
      ['a', 'b', 'c', 'd'],
      [m('a', 'c', 3, 0), m('d', 'a', 3, 0), m('b', 'c', 3, 0)]
    );
    const a = rows.findIndex((r) => r.playerId === 'a');
    const b = rows.findIndex((r) => r.playerId === 'b');
    expect(a).toBeLessThan(b);
  });

  it('3. dann Satzdifferenz', () => {
    // a und b je 1 Sieg, 1 Spiel; a gewinnt 3:0, b nur 3:2
    const rows = rankLeague(['a', 'b', 'c', 'd'], [m('a', 'c', 3, 0), m('b', 'd', 3, 2)]);
    expect(order(rows).slice(0, 2)).toEqual(['a', 'b']);
  });

  it('4. dann gewonnene Sätze', () => {
    // a: 3:1 und 1:3 → Diff 0, 4 Sätze gewonnen; b: 3:0 und 0:3 → Diff 0, 3 Sätze
    const rows = rankLeague(
      ['a', 'b', 'c', 'd'],
      [m('a', 'c', 3, 1), m('d', 'a', 3, 1), m('b', 'c', 3, 0), m('d', 'b', 3, 0)]
    );
    const a = rows.findIndex((r) => r.playerId === 'a');
    const b = rows.findIndex((r) => r.playerId === 'b');
    expect(a).toBeLessThan(b);
  });

  it('5. dann direkte Begegnung', () => {
    // a und b: je 1 Sieg 3:1 und 1 Niederlage 1:3 → alles gleich; a hat b direkt geschlagen
    const rows = rankLeague(
      ['a', 'b', 'c', 'd'],
      [m('b', 'a', 1, 3), m('c', 'a', 3, 1), m('b', 'd', 3, 1), m('c', 'd', 3, 1)]
    );
    expect(order(rows)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('6. zuletzt das Los, immer gleich für denselben Startwert', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const first = order(rankLeague(ids, [], { seed: 'liga-1' }));
    const again = order(rankLeague(ids, [], { seed: 'liga-1' }));
    expect(again).toEqual(first);
    expect([...first].sort()).toEqual(ids);
  });
});

describe('Pflichtspiele', () => {
  it('sind mögliche Spiele minus 1', () => {
    expect(requiredGames(3)).toBe(1);
    expect(requiredGames(4)).toBe(2);
    expect(requiredGames(5)).toBe(3);
  });

  it('werden pro Zeile angezeigt', () => {
    const rows = rankLeague(['a', 'b', 'c', 'd'], [m('a', 'b', 3, 0), m('a', 'c', 3, 0)]);
    const a = rows.find((r) => r.playerId === 'a');
    const b = rows.find((r) => r.playerId === 'b');
    expect(a).toMatchObject({ requiredGames: 2, meetsRequired: true });
    expect(b).toMatchObject({ requiredGames: 2, meetsRequired: false });
  });

  it('Forfait: 3:0 und Punkte für das Gegenüber, für die Person selbst nicht gespielt', () => {
    const rows = rankLeague(['a', 'b', 'c'], [{ ...m('a', 'b', 3, 0), forfeitBy: 'b' }]);
    expect(rows.find((r) => r.playerId === 'a')).toMatchObject({ points: 2, played: 1, meetsRequired: true });
    expect(rows.find((r) => r.playerId === 'b')).toMatchObject({ points: 0, played: 0, meetsRequired: false });
  });
});
