import { describe, expect, it } from 'vitest';
import { bannedUntil, beforeStartText, nextMonthName, notInLeagueText, openGames, peopleText } from './MainScreen.jsx';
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
  it('Meine Spiele und Ligen nennen, was dort später steht', () => {
    const me = { nickname: 'Spony', status: 'active' };
    expect(beforeStartText(me, 'Januar').text).toBe('Im Januar geht es los. Dann findest du hier deine Spiele.');
    expect(beforeStartText(me, 'Januar', 'alle Ligen').text).toBe(
      'Im Januar geht es los. Dann findest du hier alle Ligen.',
    );
  });
  it('wer pausiert, wird gefragt', () =>
    expect(beforeStartText({ nickname: 'X', status: 'paused' }, 'Januar').text).toBe(
      'Im Januar geht es los. Willst du mitspielen?',
    ));
  it('wer pausiert, kann sich nach dem Anmeldeschluss erst für den Februar anmelden', () =>
    expect(beforeStartText({ nickname: 'X', status: 'paused' }, 'Januar', undefined, true).text).toBe(
      'Im Januar geht es los. Danach kannst du dich für den Februar anmelden.',
    ));
  it('am 1. Januar 2027 vor dem Start heisst es noch Januar', () => {
    expect(nextMonthName(null, new Date(2026, 11, 22))).toBe('Januar');
    expect(nextMonthName(null, new Date(2027, 0, 1, 9))).toBe('Januar');
    expect(nextMonthName({ month: '2027-01-01' }, new Date(2027, 0, 1, 12))).toBe('Februar');
  });
});

describe('Stand für den nächsten Monat in „Meine Spiele“', () => {
  const st = (o) =>
    nextMonthStatus({ status: 'active', phase: 'planning', nextMonth: 'Februar', total: 45, sameLevel: 19, ...o });
  it('dabei', () =>
    expect(st()).toEqual({
      registered: true,
      title: 'Du bist im Februar angemeldet',
      detail: null,
      note: null,
      action: 'Ansehen',
    }));
  it('vor dem 20.: angemeldet steht nicht da, pausiert und gesperrt schon', () => {
    expect(st({ phase: 'open' })).toBeNull();
    expect(st({ phase: 'open', status: 'paused' }).title).toBe('Du pausierst im Februar');
    expect(st({ phase: 'open', bannedUntil: 'März' }).title).toBe('Du bist im Februar gesperrt');
  });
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
      note: 'Anmeldung geschlossen',
      action: 'Ansehen',
    });
    expect(st({ status: 'paused', phase: 'resultsLocked' })).toMatchObject({ action: 'Ansehen' });
  });
  it('sehr wenige Anmeldungen', () => {
    expect(st({ status: 'paused', total: 1, sameLevel: 0 }).detail).toBe('1 Person dabei, niemand auf deinem Niveau');
    expect(st({ status: 'paused', total: 0, sameLevel: 0 }).detail).toBe('Noch niemand dabei');
  });
  it('pausiert: wie viele dabei sind', () => {
    expect(st({ status: 'paused' }).detail).toBe('45 Leute dabei, 19 auf deinem Niveau');
    expect(st({ status: 'paused', sameLevel: 0 }).detail).toBe('45 Leute dabei, niemand auf deinem Niveau');
  });
  it('Pflichtspiele nicht mehr möglich: gesperrt statt angemeldet, nur solange man sonst dabei wäre', () => {
    expect(st({ bannedUntil: 'März' })).toMatchObject({
      registered: false,
      banned: true,
      title: 'Du bist im Februar gesperrt',
      detail: 'Im März kannst du wieder mitspielen',
      action: 'Ansehen',
    });
    expect(st({ status: 'paused', bannedUntil: 'März' }).title).toBe('Du pausierst im Februar');
    expect(st({ status: 'excluded', bannedUntil: 'März' })).toBeNull();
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
      detail: 'Noch 1 Spiel offen, bis 31. Januar, 22:00',
    });
  });
  it('gesperrt erst ab dem zweiten eigenen Forfait, nach dem Zurücknehmen nicht mehr', () => {
    const january = (played) => ({
      ...seasonWith(played),
      month: '2027-01-01',
      deadlines: { resultLock: new Date('2027-01-31T21:00:00Z') },
    });
    const until = (...by) => {
      const s = january(by.length);
      by.forEach((id, i) => (s.matches[i].forfeitBy = id));
      return bannedUntil({ me: { id: 'a' }, activeSeason: s, now: new Date('2027-01-22T12:00:00Z') });
    };
    expect(until()).toBeNull();
    expect(until('a')).toBeNull();
    expect(until('a', 'b', 'c')).toBeNull();
    expect(until('a', 'a')).toBe('März');
    // Nach der Resultatsperre zählen die offenen Spiele nicht mehr
    const late = (played) =>
      bannedUntil({ me: { id: 'a' }, activeSeason: january(played), now: new Date('2027-01-31T21:30:00Z') });
    expect(late(1)).toBe('März');
    expect(late(2)).toBeNull();
    expect(bannedUntil({ me: { id: 'x' }, activeSeason: seasonWith(0) })).toBeNull();
    expect(bannedUntil({ me: { id: 'a' }, activeSeason: null })).toBeNull();
  });
  it('kein Hinweis, wenn alles gespielt ist', () => expect(games(3)).toBeNull());
  it('vor dem 20., nach der Resultatsperre und für Pausierte kein Hinweis', () => {
    expect(games(1, { phase: 'open' })).toBeNull();
    expect(games(1, { phase: 'resultsLocked' })).toBeNull();
    expect(games(1, { me: { id: 'a', status: 'paused' } })).toBeNull();
  });
});

describe('Wie viele mitspielen (Tab „Ligen“)', () => {
  const league = (...playerIds) => ({ playerIds });
  it('laufender Monat: alle in den Ligen, egal wie sie für den nächsten Monat stehen', () => {
    const players = [{ status: 'paused' }, { status: 'active' }];
    expect(peopleText({ leagues: [league('a', 'b', 'c'), league('d', 'e', 'f', 'g')] }, players)).toBe(
      '7 Leute in 2 Ligen',
    );
    expect(peopleText({ leagues: [league('a', 'b', 'c')] }, players)).toBe('3 Leute in 1 Liga');
  });
  it('vor dem Start: nur die Angemeldeten', () => {
    const players = [{ status: 'active' }, { status: 'active' }, { status: 'paused' }];
    expect(peopleText(null, players)).toBe('2 Leute dabei');
    expect(peopleText(null, [])).toBe('0 Leute dabei');
  });
});
