import { describe, expect, it } from 'vitest';
import { planNextMonth } from '../rules/rollover';
import { groupPreview, lastTiers, previewMonth, startReached } from './groupPreview';

const at = (iso) => new Date(iso);
const player = (id, sttClass = 'D2', status = 'active') => ({ id, nickname: id, sttClass, status });
const season = {
  id: 's1',
  month: '2027-01-01',
  deadlines: {
    planningFrom: at('2027-01-20T00:00:00+01:00'),
    rosterFreeze: at('2027-01-31T22:00:00+01:00'),
    resultLock: at('2027-01-31T22:00:00+01:00'),
  },
};
const allMatches = (ids) =>
  ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ player1Id: a, player2Id: b, score1: 3, score2: 0 })));

describe('startReached', () => {
  it('gilt ab dem 1. Januar 2027, 00:00 Schweizer Zeit', () => {
    expect(startReached(at('2026-12-31T23:59:00+01:00'))).toBe(false);
    expect(startReached(at('2027-01-01T00:00:00+01:00'))).toBe(true);
  });
});

describe('previewMonth', () => {
  it('zeigt vor dem Start die erste Runde, am Starttag den laufenden Monat', () => {
    expect(previewMonth(null, at('2026-12-22T12:00:00Z'))).toBe('2027-01-01');
    expect(previewMonth(null, at('2027-01-01T09:00:00Z'))).toBe('2027-01-01');
    // 1. Februar 00:30 Schweizer Zeit
    expect(previewMonth(null, at('2027-01-31T23:30:00Z'))).toBe('2027-02-01');
  });
  it('zeigt sonst den Folgemonat, auch über den Jahreswechsel', () => {
    expect(previewMonth(season)).toBe('2027-02-01');
    expect(previewMonth({ month: '2027-12-01' })).toBe('2028-01-01');
  });
});

describe('groupPreview', () => {
  it('Startmonat: gleiche Ligen wie beim Anlegen, ohne Pausierte und Ausgeschlossene', () => {
    const active = Array.from({ length: 45 }, (_, i) => player(`p${i}`, ['D2', 'C8', 'B12', 'Hobby'][i % 4]));
    const preview = groupPreview({
      players: [...active, player('pause', 'D1', 'paused'), player('raus', 'D1', 'excluded')],
      activeSeason: null,
      now: at('2026-12-22T12:00:00Z'),
    });
    // So rechnet die Funktion rollover am 1. Januar
    const real = planNextMonth({ leagues: [], matches: [], newPlayers: active, seed: '2027-01-01' });
    expect(preview.leagues).toEqual(real.leagues);
    expect(preview.leagues).toHaveLength(11);
    expect(preview.paused.map((p) => p.id)).toEqual(['pause']);
  });

  const l1 = ['a', 'b', 'c', 'd'];
  const l2 = ['e', 'f', 'g', 'h'];
  const running = {
    leagues: [
      { id: 'l1', playerIds: l1 },
      { id: 'l2', playerIds: l2 },
    ],
    // h hat noch gar nicht gespielt
    matches: [...allMatches(l1), ...allMatches(['e', 'f', 'g'])],
  };
  const players = [...l1, ...l2].map((id) => player(id));

  it('laufender Monat: wer noch Pflichtspiele braucht, bleibt eingeteilt und wird genannt', () => {
    const preview = groupPreview({ players, activeSeason: season, running, now: at('2027-01-25T12:00:00Z') });
    expect(preview.final).toBe(false);
    expect(preview.leagues.flat()).toContain('h');
    expect(preview.missingGames.map((p) => p.id)).toEqual(['h']);
    expect([...preview.promoted]).toEqual(['e']);
    expect([...preview.relegated]).toEqual(['d']);
  });

  it('nach der Resultatsperre: genau das Ergebnis des Monatswechsels', () => {
    const preview = groupPreview({ players, activeSeason: season, running, now: at('2027-01-31T21:30:00Z') });
    const real = planNextMonth({ ...running, seed: 's1' });
    expect(preview.final).toBe(true);
    expect(preview.leagues).toEqual(real.leagues);
    expect(preview.leagues.flat()).not.toContain('h');
    expect(preview.missingGames.map((p) => p.id)).toEqual(['h']);
  });

  it('Rückkehrer steigen in ihrer letzten Liga ein, Pausierte fallen weg', () => {
    const preview = groupPreview({
      players: [...players.map((p) => (p.id === 'b' ? { ...p, status: 'paused' } : p)), player('zurueck', 'Hobby')],
      activeSeason: season,
      running: {
        ...running,
        history: [
          { profileId: 'zurueck', tier: 2, month: '2026-10-01' },
          { profileId: 'zurueck', tier: 1, month: '2026-11-01' },
        ],
      },
      now: at('2027-01-25T12:00:00Z'),
    });
    expect(preview.leagues[0]).toContain('zurueck');
    expect(preview.leagues.flat()).not.toContain('b');
  });
});

describe('lastTiers', () => {
  it('nimmt den jüngsten Monat, unabhängig von der Reihenfolge', () => {
    const history = [
      { profileId: 'a', tier: 3, month: '2027-03-01' },
      { profileId: 'a', tier: 1, month: '2027-01-01' },
    ];
    expect(lastTiers(history)).toEqual({ a: 3 });
  });
});
