import { describe, expect, it } from 'vitest';
import {
  allEnteredText,
  allMyGamesEntered,
  beforeStartText,
  nextMonthName,
  notInLeagueText,
  openGames,
} from './MainScreen.jsx';
import { nextMonthStatus, openGamesText } from './MonthPreview.jsx';

describe('„Meine Spiele“ ohne Liga (#9)', () => {
  const season = { month: '2027-01-01', leagues: [{ playerIds: [] }] };
  const text = (status, o = {}, createdAt = '2026-12-10T12:00:00Z') =>
    notInLeagueText({ nickname: 'Spony', status, createdAt }, { season, nextMonth: 'Februar', ...o })?.text;
  const NEW = '2027-01-15T12:00:00Z';
  it('mitten im Monat registriert: Einstieg im nächsten Monat', () => {
    expect(text('active', {}, NEW)).toBe(
      'Der Januar läuft schon. Im Februar steigst du automatisch ein und findest hier deine Spiele.',
    );
    expect(text('active', { season: { ...season, leagues: [] } }, NEW)).toMatch(/^Im Februar/);
  });
  it('mitten im Monat registriert und pausiert: hat im Januar nicht pausiert', () =>
    expect(text('paused', {}, NEW)).toBe('Der Januar läuft schon. Willst du im Februar mitspielen?'));
  it('pausiert: Monatsname und Frage', () =>
    expect(text('paused')).toBe('Du setzt im Januar aus. Willst du im Februar wieder mitspielen?'));
  it('gesperrt: Monatsnamen und Frage', () =>
    expect(text('blocked')).toBe(
      'Du bist im Januar gesperrt, weil du im Dezember deine Pflichtspiele nicht erreicht hast. Willst du im Februar wieder mitspielen?',
    ));
  it('nach dem Anmeldeschluss: Anmelden erst wieder für den übernächsten Monat', () =>
    expect(text('paused', { frozen: true })).toBe(
      'Du setzt im Januar aus. Ab dem 1. Februar kannst du dich für den März anmelden.',
    ));
  it('nach Pause oder Sperre wieder angemeldet', () =>
    expect(text('active')).toBe('Im Februar steigst du wieder ein und findest hier deine Spiele.'));
  it('ausgeschlossen: keine Begrüssung', () => expect(text('excluded')).toBeUndefined());
});

describe('vor dem ersten Monat', () => {
  it('Meine Spiele und Tabelle nennen, was dort später steht', () => {
    const me = { nickname: 'Spony', status: 'active' };
    expect(beforeStartText(me, 'Januar').text).toBe('Im Januar geht es los. Dann findest du hier deine Spiele.');
    expect(beforeStartText(me, 'Januar', 'die Tabelle').text).toBe(
      'Im Januar geht es los. Dann findest du hier die Tabelle.',
    );
  });
  it('wer pausiert, wird gefragt', () =>
    expect(beforeStartText({ nickname: 'X', status: 'paused' }, 'Januar').text).toBe(
      'Im Januar geht es los. Willst du mitspielen?',
    ));
  it('am 1. Januar 2027 vor dem Start heisst es noch Januar', () => {
    expect(nextMonthName(null, new Date(2026, 11, 22))).toBe('Januar');
    expect(nextMonthName(null, new Date(2027, 0, 1, 9))).toBe('Januar');
    expect(nextMonthName({ month: '2027-01-01' }, new Date(2027, 0, 1, 12))).toBe('Februar');
  });
});

describe('Abschlussmeldung in „Meine Spiele“ (#16)', () => {
  const m = (p1, p2, s1, s2) => ({ player1Id: p1, player2Id: p2, score1: s1, score2: s2 });
  const season = (matches, status = 'active') => ({ status, matches });
  it('alle eigenen Spiele mit Resultat, egal wer eingetragen hat', () =>
    expect(allMyGamesEntered(season([m('a', 'b', 3, 1), m('c', 'a', 0, 3), m('b', 'c', null, null)]), 'a')).toBe(true));
  it('Dank mit Ausblick, ohne Ausblick für alle, die im nächsten Monat aussetzen', () => {
    const text = (status) =>
      allEnteredText(
        { nickname: 'Spony', status },
        { season: { month: '2027-01-01', leagues: [], matches: [] }, nextMonth: 'Februar' },
      ).text;
    expect(text('active')).toBe(
      'Alle deine Spiele im Januar sind eingetragen. Am 1. Februar siehst du hier deine neuen Spiele.',
    );
    expect(text('paused')).toBe('Alle deine Spiele im Januar sind eingetragen.');
  });
  it('ein eigenes Spiel offen (z. B. nach dem Zurücksetzen) → keine Meldung', () =>
    expect(allMyGamesEntered(season([m('a', 'b', 3, 1), m('c', 'a', null, null)]), 'a')).toBe(false));
  it('ohne eigene Spiele oder im abgeschlossenen Monat → keine Meldung', () => {
    expect(allMyGamesEntered(season([m('b', 'c', 3, 1)]), 'a')).toBe(false);
    expect(allMyGamesEntered(season([m('a', 'b', 3, 1)], 'completed'), 'a')).toBe(false);
  });
});

describe('Stand für den nächsten Monat in „Meine Spiele“', () => {
  const st = (o) =>
    nextMonthStatus({ status: 'active', phase: 'open', nextMonth: 'Februar', total: 45, sameLevel: 19, ...o });
  it('dabei', () =>
    expect(st()).toEqual({
      registered: true,
      title: 'Du bist im Februar angemeldet',
      detail: '45 Leute dabei, 20 auf deinem Niveau',
      note: null,
      action: 'Ansehen',
    }));
  it('pausiert oder gesperrt: pausiert im nächsten Monat, Link „Mitspielen“', () => {
    for (const status of ['paused', 'blocked'])
      expect(st({ status })).toMatchObject({
        registered: false,
        title: 'Du pausierst im Februar',
        action: 'Mitspielen',
      });
  });
  it('nach dem Anmeldeschluss: Anmeldung geschlossen, nur noch ansehen', () => {
    expect(st({ phase: 'rosterFrozen' })).toMatchObject({
      detail: '45 Leute dabei, 20 auf deinem Niveau',
      note: 'Anmeldung geschlossen',
      action: 'Ansehen',
    });
    expect(st({ status: 'paused', phase: 'resultsLocked' })).toMatchObject({ action: 'Ansehen' });
  });
  it('sehr wenige Anmeldungen', () => {
    expect(st({ total: 1, sameLevel: 0 }).detail).toBe('Bisher bist nur du dabei');
    expect(st({ status: 'paused', total: 1, sameLevel: 0 }).detail).toBe('1 Person dabei, niemand auf deinem Niveau');
    expect(st({ status: 'paused', total: 0, sameLevel: 0 }).detail).toBe('Noch niemand dabei');
  });
  it('allein auf dem eigenen Niveau, andere Niveaus sind dabei', () => {
    expect(st({ sameLevel: 0 }).detail).toBe('45 Leute dabei, auf deinem Niveau nur du');
    expect(st({ status: 'paused' }).detail).toBe('45 Leute dabei, 19 auf deinem Niveau');
    expect(st({ status: 'paused', sameLevel: 0 }).detail).toBe('45 Leute dabei, niemand auf deinem Niveau');
  });
  it('ausgeschlossen: keine Zeile', () => expect(st({ status: 'excluded' })).toBeNull());
});

describe('Hinweis auf offene Spiele ab dem 20.', () => {
  // Liga mit 4 Leuten: 3 Spiele, davon 2 Pflichtspiele
  const seasonWith = (played) => ({
    status: 'active',
    leagues: [{ playerIds: ['a', 'b', 'c', 'd'] }],
    matches: ['b', 'c', 'd'].map((p, i) => ({
      player1Id: 'a',
      player2Id: p,
      score1: i < played ? 3 : null,
      score2: i < played ? 1 : null,
    })),
  });
  const games = (played, o = {}) =>
    openGames({ me: { id: 'a', status: 'active' }, activeSeason: seasonWith(played), phase: 'planning', ...o });
  const text = (played) =>
    openGamesText(games(played), { resultLock: new Date('2027-01-31T21:00:00Z'), nextMonth: 'Februar' });

  it('Pflichtspiele fehlen', () => {
    expect(text(0)).toMatchObject({ title: 'Noch 2 Pflichtspiele im Januar' });
    expect(text(1)).toEqual({
      icon: 1,
      title: 'Noch 1 Pflichtspiel im Januar',
      detail: 'Bis 31. Januar, 22:00, sonst im Februar gesperrt',
    });
  });
  it('Pflichtspiele geschafft, aber noch ein Spiel offen', () =>
    expect(text(2)).toMatchObject({
      title: 'Pflichtspiele geschafft',
      detail: 'Noch 1 Spiel offen, bis 31. Januar, 22:00',
    }));
  it('ein eigenes Forfait zählt nicht als Pflichtspiel, eines vom Gegenüber schon', () => {
    const withForfeits = (...by) => {
      const s = seasonWith(2);
      by.forEach((id, i) => (s.matches[i].forfeitBy = id));
      return s;
    };
    const hint = (s) => games(0, { activeSeason: s });
    expect(hint(withForfeits('a'))).toEqual({ missing: 1, open: 1 });
    expect(hint(withForfeits('b'))).toEqual({ missing: 0, open: 1 });
    const lost = hint(withForfeits('a', 'a'));
    expect(lost).toEqual({ missing: 2, open: 1 });
    expect(openGamesText(lost, { resultLock: new Date('2027-01-31T21:00:00Z'), nextMonth: 'Februar' })).toMatchObject({
      title: 'Pflichtspiele nicht mehr möglich',
    });
  });
  it('nie zusammen mit dem Dank, wenn alles gespielt ist', () => {
    for (const played of [0, 1, 2, 3]) {
      expect(games(played) === null).toBe(allMyGamesEntered(seasonWith(played), 'a'));
    }
  });
  it('vor dem 20., nach der Resultatsperre und für Pausierte kein Hinweis', () => {
    expect(games(1, { phase: 'open' })).toBeNull();
    expect(games(1, { phase: 'resultsLocked' })).toBeNull();
    expect(games(1, { me: { id: 'a', status: 'paused' } })).toBeNull();
  });
});
