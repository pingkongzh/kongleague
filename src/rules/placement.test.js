import { describe, expect, it } from 'vitest';
import { entryTier, initialLeagues, leagueSizes, sortByStt } from './placement.js';

describe('Ligagrössen: Ziel 4, erlaubt 3–5, von oben nach unten', () => {
  it.each([
    [1, [1]],
    [3, [3]],
    [4, [4]],
    [5, [5]],
    [6, [3, 3]],
    [7, [4, 3]],
    [8, [4, 4]],
    [9, [4, 5]],
    [10, [4, 3, 3]],
    [11, [4, 4, 3]],
    [12, [4, 4, 4]],
    [13, [4, 4, 5]],
    [14, [4, 4, 3, 3]],
    [24, [4, 4, 4, 4, 4, 4]],
  ])('%i Spieler → %j', (count, sizes) => {
    expect(leagueSizes(count)).toEqual(sizes);
  });

  it('hält ab 3 Spielern immer 3–5 pro Liga ein', () => {
    for (let n = 3; n <= 80; n += 1) {
      const sizes = leagueSizes(n);
      expect(sizes.reduce((a, b) => a + b, 0)).toBe(n);
      sizes.forEach((s) => {
        expect(s).toBeGreaterThanOrEqual(3);
        expect(s).toBeLessThanOrEqual(5);
      });
    }
  });
});

describe('Einstufung neuer Spieler', () => {
  it.each(['Hobby', '≈ D-Niveau', 'D1', 'D3', 'D5', '', undefined])(
    '%s → unterste Liga',
    (stt) => {
      expect(entryTier(stt, 4)).toBe(4);
    }
  );

  it.each(['≈ C-Niveau', '≈ B-Niveau', 'C6', 'C10', 'B11', 'B15', 'A16+'])('%s → Liga 2', (stt) => {
    expect(entryTier(stt, 4)).toBe(2);
  });

  it('bei nur einer Liga kommen alle in diese Liga', () => {
    expect(entryTier('A16+', 1)).toBe(1);
    expect(entryTier('Hobby', 1)).toBe(1);
  });

  it('bei zwei Ligen ist Liga 2 die unterste', () => {
    expect(entryTier('B12', 2)).toBe(2);
    expect(entryTier('D2', 2)).toBe(2);
  });
});

describe('Startmonat', () => {
  it('sortiert nach Klassierung und verteilt von oben nach unten (11 → 4/4/3)', () => {
    const classes = ['D1', 'A16+', 'C7', 'Hobby', 'B12', 'C10', 'D5', 'B15', 'C6', '≈ C-Niveau', 'D3'];
    const players = classes.map((sttClass, i) => ({ id: `p${i}`, sttClass }));
    const leagues = initialLeagues(players, 'start');
    expect(leagues.map((l) => l.length)).toEqual([4, 4, 3]);

    const byId = Object.fromEntries(players.map((p) => [p.id, p.sttClass]));
    expect(leagues[0].map((id) => byId[id])).toEqual(['A16+', 'B15', 'B12', 'C10']);
    expect(leagues[2].map((id) => byId[id])).toEqual(['D3', 'D1', 'Hobby']);
  });

  it('entscheidet bei gleicher Klassierung per Los, reproduzierbar', () => {
    const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, sttClass: 'C8' }));
    expect(sortByStt(players, 'x')).toEqual(sortByStt(players, 'x'));
  });
});
