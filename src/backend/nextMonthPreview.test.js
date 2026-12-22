import { describe, expect, it } from 'vitest';
import { levelBand, nextMonthPreview } from './nextMonthPreview.js';

describe('Niveau-Gruppen', () => {
  it('Klassierungen und Selbsteinschätzungen', () => {
    expect(['A16+', 'B11', 'B15', '≈ B-Niveau', 'C6', 'C10', '≈ C-Niveau', 'D1', 'D5', '≈ D-Niveau', 'Hobby', ''].map(levelBand)).toEqual(
      ['A', 'B', 'B', 'B', 'C', 'C', 'C', 'D', 'D', 'D', 'Hobby', 'Hobby']
    );
  });
});

describe('Vorschau für den nächsten Monat', () => {
  const p = (id, sttClass, status = 'active') => ({ id, nickname: id, sttClass, status });
  const players = [
    p('ich', '≈ B-Niveau', 'paused'),
    p('helo', 'B11'),
    p('soc', 'B13'),
    p('spony', 'A16+'),
    p('zizou', 'C9', 'blocked'),
    p('velo', 'C9'),
    p('neu', 'Hobby'),
    p('dd', 'D3'),
    p('raus', 'B12', 'excluded'),
  ];
  const v = nextMonthPreview(players, players[0]);
  const ids = (list) => list.map((x) => x.id);

  it('zählt nur Angemeldete, Ausgeschlossene erscheinen nirgends', () => {
    expect(v.total).toBe(6);
    expect(ids(v.paused)).not.toContain('raus');
  });
  it('Pausierte und im laufenden Monat Gesperrte zusammen, stärkste zuerst', () => {
    expect(ids(v.paused)).toEqual(['ich', 'zizou']);
  });
  it('auf meinem Niveau: andere Angemeldete, stärkste zuerst', () => {
    expect(v.myBand).toBe('B');
    expect(ids(v.sameLevel)).toEqual(['soc', 'helo']);
  });
  it('übrige Niveaus von stark nach schwach, leere Gruppen weggelassen', () => {
    expect(v.others.map((g) => [g.band.id, ids(g.players)])).toEqual([
      ['A', ['spony']],
      ['C', ['velo']],
      ['D', ['dd']],
      ['Hobby', ['neu']],
    ]);
  });
  it('nach dem Anmelden zähle ich mit, stehe aber nicht in meiner eigenen Liste', () => {
    const w = nextMonthPreview(players, players[0], (x) => (x.id === 'ich' ? 'active' : x.status));
    expect(w.total).toBe(7);
    expect(ids(w.sameLevel)).not.toContain('ich');
    expect(ids(w.paused)).toEqual(['zizou']);
  });
});
