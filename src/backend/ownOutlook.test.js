import { describe, expect, it } from 'vitest';
import { planNextMonth } from '../rules/rollover';
import { cardOutlook, leagueTotals, ownOutlook } from './ownOutlook';

const at = (iso) => new Date(iso);
const player = (id, status = 'active', sttClass = 'D2') => ({ id, nickname: id, sttClass, status });
const activeSeason = {
  id: 's1',
  month: '2027-02-01',
  deadlines: {
    planningFrom: at('2027-02-20T00:00:00+01:00'),
    rosterFreeze: at('2027-02-28T22:00:00+01:00'),
    resultLock: at('2027-02-28T22:00:00+01:00'),
  },
};
const wins = (ids) =>
  ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ player1Id: a, player2Id: b, score1: 3, score2: 0 })));
const l1 = ['a', 'b', 'c', 'd'];
const l2 = ['e', 'f', 'g', 'h'];
// h hat noch nicht gespielt
const running = {
  leagues: [
    { id: 'l1', playerIds: l1 },
    { id: 'l2', playerIds: l2 },
  ],
  matches: [...wins(l1), ...wins(['e', 'f', 'g'])],
  history: [],
};
const players = [...l1, ...l2].map((id) => player(id));
const DURING = at('2027-02-24T12:00:00Z');
const LOCKED = at('2027-02-28T21:30:00Z');
const look = (meId, extra = {}) => ownOutlook({ players, meId, activeSeason, running, now: DURING, ...extra });

describe('ownOutlook', () => {
  it('zeigt Aufstieg, Abstieg und Verbleib mit den Leuten der neuen Liga', () => {
    expect(look('e')).toMatchObject({ tier: 1, leagueCount: 2, change: 'up', missing: 0, final: false });
    expect(look('e').mates.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(look('d')).toMatchObject({ tier: 2, change: 'down' });
    expect(look('a')).toMatchObject({ tier: 1, change: 'stay' });
  });

  it('meldet fehlende Pflichtspiele nur mir selbst', () => {
    expect(look('h').missing).toBe(2);
    expect(look('f').missing).toBe(0);
    expect(JSON.stringify(look('f'))).not.toContain('missingGames');
    expect(look('f').mates.map((p) => p.id)).toContain('h');
  });

  it('zeigt nichts vor dem 20., vor dem Start, bei Pause oder Sperre', () => {
    expect(look('e', { now: at('2027-02-19T12:00:00Z') })).toBeNull();
    expect(look('e', { activeSeason: null })).toBeNull();
    ['paused', 'blocked', 'excluded'].forEach((status) => {
      expect(look('e', { players: players.map((p) => (p.id === 'e' ? { ...p, status } : p)) })).toBeNull();
    });
  });

  it('stimmt nach der Resultatsperre für alle mit dem Monatswechsel überein', () => {
    const real = planNextMonth({ ...running, seed: 's1' });
    players.forEach(({ id }) => {
      const o = look(id, { now: LOCKED });
      const tier = real.leagues.findIndex((ids) => ids.includes(id)) + 1;
      if (tier === 0) expect(o).toMatchObject({ final: true, banned: true, days: expect.any(Number) });
      else {
        expect(o.tier).toBe(tier);
        expect([id, ...o.mates.map((p) => p.id)].sort()).toEqual([...real.leagues[tier - 1]].sort());
      }
    });
    expect(real.autoPaused).toEqual(['h']);
  });

  it('unterscheidet Rückkehr und Einstieg', () => {
    const more = [...players, player('z')];
    expect(look('z', { players: more }).change).toBe('new');
    const history = [{ profileId: 'z', tier: 1, month: '2027-01-01' }];
    expect(look('z', { players: more, running: { ...running, history } })).toMatchObject({ change: 'back', tier: 1 });
  });
});

describe('leagueTotals', () => {
  const totals = (extra = {}) => leagueTotals({ players, activeSeason, running, now: DURING, ...extra });

  it('zählt Leute und Ligen ab dem 20., nach der Resultatsperre wie der Monatswechsel', () => {
    expect(totals()).toEqual({ people: 8, leagues: 2 });
    const real = planNextMonth({ ...running, seed: 's1' }).leagues;
    expect(totals({ now: LOCKED })).toEqual({ people: 7, leagues: real.length });
  });

  it('zählt Pausierte nicht mit', () => {
    expect(totals({ players: players.map((p) => (p.id === 'e' ? { ...p, status: 'paused' } : p)) }).people).toBe(7);
  });

  it('zählt vor dem ersten Monat die Einteilung des Starts', () => {
    const start = { activeSeason: null, running: null, now: at('2026-12-24T12:00:00Z') };
    expect(totals(start)).toEqual({ people: 8, leagues: 2 });
    expect(totals({ ...start, players: players.slice(0, 2) })).toBeNull();
  });

  it('nennt keine Zahl vor dem 20. oder solange die Partien nicht geladen sind', () => {
    expect(totals({ now: at('2027-02-19T12:00:00Z') })).toBeNull();
    expect(totals({ running: null })).toBeNull();
  });
});

describe('cardOutlook', () => {
  const card = (playerId, extra = {}) =>
    cardOutlook({ players, playerId, activeSeason, running, now: DURING, ...extra });

  it('zeigt ab dem 20. die Liga im kommenden Monat, mit Auf- und Abstieg', () => {
    expect(card('e')).toEqual({ month: '2027-03-01', tier: 1, change: 'up', final: false });
    expect(card('d')).toMatchObject({ tier: 2, change: 'down' });
    expect(card('a')).toMatchObject({ tier: 1, change: null });
    expect(card('e', { now: at('2027-02-19T12:00:00Z') })).toBeNull();
    expect(card('e', { running: null })).toBeNull();
  });

  it('verrät nie fehlende Pflichtspiele, weder vor noch nach der Resultatsperre', () => {
    expect(Object.keys(card('h')).sort()).toEqual(['change', 'final', 'month', 'tier']);
    expect(card('h', { now: LOCKED })).toBeNull();
    expect(card('e', { now: LOCKED })).toMatchObject({ change: 'up', final: true });
  });

  it('fehlt bei Pause und Sperre', () => {
    ['paused', 'blocked', 'excluded'].forEach((status) => {
      expect(card('e', { players: players.map((p) => (p.id === 'e' ? { ...p, status } : p)) })).toBeNull();
    });
  });

  it('nennt vor dem ersten Monat die Liga beim Start', () => {
    const start = { activeSeason: null, running: null };
    expect(card('a', { ...start, now: at('2026-12-27T12:00:00Z') })).toMatchObject({
      month: '2027-01-01',
      change: null,
    });
    expect(card('a', { ...start, now: at('2026-12-10T12:00:00Z') })).toBeNull();
  });
});
