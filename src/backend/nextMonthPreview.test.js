import { describe, expect, it } from 'vitest';
import { levelBand, nextMonthPreview, possibleNewcomers } from './nextMonthPreview.js';

describe('Niveau-Gruppen', () => {
  it('Klassierungen und Selbsteinschätzungen', () => {
    expect(['A16+', 'B11', 'B15', '≈ B-Niveau', 'C6', 'C10', '≈ C-Niveau', 'D1', 'D5', '≈ D-Niveau', 'Hobby', ''].map(levelBand)).toEqual(
      ['AB', 'AB', 'AB', 'AB', 'C', 'C', 'C', 'D', 'D', 'D', 'Hobby', 'Hobby']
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
  it('auf meinem Niveau: andere Angemeldete, ähnlichste Klassierung zuerst', () => {
    expect(v.myBand).toBe('AB');
    expect(ids(v.sameLevel)).toEqual(['soc', 'helo', 'spony']);
    // Bei gleichem Abstand die stärkere Person zuerst
    const c = (sttClass) => p(sttClass, sttClass);
    const w = nextMonthPreview([c('C6'), c('C7'), c('C9'), c('C10')], p('ich', 'C8'));
    expect(ids(w.sameLevel)).toEqual(['C9', 'C7', 'C10', 'C6']);
  });
  it('übrige Niveaus von stark nach schwach, leere Gruppen weggelassen', () => {
    expect(v.others.map((g) => [g.band.id, ids(g.players)])).toEqual([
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

describe('Neu in der Liga', () => {
  const p = (id, status) => ({ id, nickname: id, sttClass: 'C6', status });
  // „ich“ hat sich früher registriert, war von Anfang an pausiert und noch nie in einer Liga
  const players = [p('ich', 'paused'), p('neu', 'active'), p('dabei', 'active'), p('pause', 'paused')];
  const newIds = new Set(['ich', 'neu']);
  const newcomers = (list, statusOf) =>
    nextMonthPreview(list, list[0], statusOf, newIds)
      .newcomers.map((x) => x.id)
      .sort();

  it('geprüft werden Angemeldete ohne Liga und ich selbst, auch wenn ich noch pausiere', () =>
    expect(possibleNewcomers(players, ['dabei'], 'ich')).toEqual(['ich', 'neu']));
  it('solange ich pausiere, zähle ich nicht als neu', () => expect(newcomers(players)).toEqual(['neu']));
  it('zum ersten Mal „Ich spiele mit“: sofort neu, auch vor dem Neuladen', () =>
    expect(newcomers(players, (x) => (x.id === 'ich' ? 'active' : x.status))).toEqual(['ich', 'neu']));
  it('stellt jemand anderes zum ersten Mal um, wird die Person nach dem Neuladen geprüft', () => {
    const reloaded = players.map((x) => (x.id === 'pause' ? { ...x, status: 'active' } : x));
    expect(possibleNewcomers(reloaded, ['dabei'], 'ich')).toContain('pause');
  });
});
