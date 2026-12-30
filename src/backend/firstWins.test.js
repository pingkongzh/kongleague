import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ result: { data: [], error: null }, calls: [] }));
vi.mock('./client', () => {
  const query = {
    then: (resolve) => resolve(db.result),
  };
  for (const name of ['select', 'neq', 'is', 'or', 'limit']) {
    query[name] = (...args) => {
      db.calls.push([name, ...args]);
      return query;
    };
  }
  return { supabase: { from: () => query } };
});

let loadFirstWinIds;
let monthFirstWins;
let realWinner;
const day = (d) => new Date(Date.now() - d * 86_400_000).toISOString();
const match = (id, player1Id, player2Id, score1, score2, days, rest) => ({
  id,
  player1Id,
  player2Id,
  score1,
  score2,
  status: 'entered',
  enteredAt: score1 === null ? null : day(days),
  forfeitBy: null,
  ...rest,
});
const season = (month, ...matches) => ({ id: 's', month, matches });

beforeEach(async () => {
  vi.resetModules();
  db.result = { data: [], error: null };
  db.calls = [];
  ({ loadFirstWinIds, monthFirstWins, realWinner } = await import('./firstWins'));
});

describe('Wer hat gewonnen', () => {
  it('nur gespielte Partien, bei denen man sich einig ist', () => {
    expect(realWinner(match('x', 'a', 'b', 3, 1, 1))).toBe('a');
    expect(realWinner(match('x', 'a', 'b', 0, 3, 1))).toBe('b');
    expect(realWinner(match('x', 'a', 'b', null, null))).toBeNull();
    expect(realWinner(match('x', 'a', 'b', 3, 1, 1, { status: 'disputed' }))).toBeNull();
    expect(realWinner(match('x', 'a', 'b', 3, 0, 1, { forfeitBy: 'b' }))).toBeNull();
  });
});

describe('Erster Sieg', () => {
  const february = season('2027-02-01', match('spät', 'a', 'b', 3, 1, 1), match('früh', 'c', 'a', 1, 3, 3));
  it('der früheste im Monat, höchstens eine Woche alt', () => {
    expect(monthFirstWins(february).a.id).toBe('früh');
    expect(
      monthFirstWins(season('2027-02-01', match('alt', 'a', 'b', 3, 1, 8), match('neu', 'a', 'c', 3, 1, 1))),
    ).toEqual({});
  });
  it('wer vorher nie gewonnen hat', async () => expect([...(await loadFirstWinIds(february))]).toEqual(['früh']));
  it('wer früher schon gewonnen hat, nicht, und wird nur einmal gefragt', async () => {
    db.result = { data: [{ player1_id: 'z', player2_id: 'a', score1: 2 }], error: null };
    expect((await loadFirstWinIds(february)).size).toBe(0);
    db.calls = [];
    expect((await loadFirstWinIds(february)).size).toBe(0);
    expect(db.calls).toEqual([]);
  });
  it('im ersten Monat der Liga gibt es keine', async () => {
    expect((await loadFirstWinIds({ ...february, month: '2027-01-01' })).size).toBe(0);
    expect(db.calls).toEqual([]);
  });
  it('bei einem Ladefehler gibt es keine', async () => {
    db.result = { data: null, error: { message: 'weg' } };
    expect((await loadFirstWinIds(february)).size).toBe(0);
  });
});
