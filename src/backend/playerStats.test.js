import { describe, expect, it } from 'vitest';
import { playerStats } from './playerStats.js';

const seasons = new Map([
  ['dez', { month: '2026-12-01', label: 'Dezember 2026' }],
  ['jan', { month: '2027-01-01', label: 'Januar 2027' }],
]);
const m = (id, seasonId, p1, p2, s1, s2, enteredAt = '') => ({
  id,
  seasonId,
  player1Id: p1,
  player2Id: p2,
  score1: s1,
  score2: s2,
  enteredAt,
});

describe('Gesamtbilanz auf der Spielerkarte', () => {
  const matches = [
    m('1', 'dez', 'a', 'me', 3, 1, '2026-12-05'),
    m('2', 'dez', 'b', 'a', 3, 0, '2026-12-10'),
    m('3', 'jan', 'me', 'a', 3, 2, '2027-01-03'),
    m('4', 'jan', 'a', 'c', 3, 0, '2027-01-08'),
    m('5', 'jan', 'a', 'd', null, null),
  ];

  it('zählt Siege und Niederlagen über alle Monate, offene Partien nicht', () => {
    const s = playerStats('a', 'me', matches, seasons);
    expect(s).toMatchObject({ wins: 2, losses: 2, total: 4, winRate: 50 });
  });

  it('Duell vs. dich aus Sicht des Betrachters, über alle Monate', () => {
    expect(playerStats('a', 'me', matches, seasons).duel).toEqual({ viewerWins: 1, viewerLosses: 1, total: 2 });
  });

  it('letzte Spiele: neueste zuerst, mit Monat und Resultat aus Sicht des Spielers', () => {
    const recent = playerStats('a', 'me', matches, seasons).recent;
    expect(recent.map((g) => g.id)).toEqual(['4', '3', '2', '1']);
    expect(recent[1]).toMatchObject({ opponentId: 'me', won: false, score: '2:3', seasonLabel: 'Januar 2027' });
  });

  it('ohne Spiele: keine Siegquote', () => {
    expect(playerStats('x', 'me', matches, seasons)).toMatchObject({ total: 0, winRate: null });
  });
});
