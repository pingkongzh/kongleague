import { describe, expect, it } from 'vitest';
import { allMyGamesEntered, beforeStartText, nextMonthName, notInLeagueText } from './MainScreen.jsx';
import { nextMonthStatus } from './MonthPreview.jsx';

describe('„Meine Spiele“ ohne Liga (#9)', () => {
  const months = { month: 'Januar', nextMonth: 'Februar' };
  it('mitten im Monat registriert: Einstieg im nächsten Monat', () =>
    expect(notInLeagueText({ nickname: 'Spony', status: 'active' }, months)).toEqual({
      title: 'Willkommen, Spony!',
      text: 'Der Januar läuft schon. Im Februar steigst du automatisch ein und findest hier deine Spiele.',
    }));
  it('diesen Monat gibt es keine Liga: ohne „läuft schon“', () =>
    expect(notInLeagueText({ nickname: 'X', status: 'active' }, { ...months, month: null }).text).toMatch(
      /^Im Februar/,
    ));
  it('pausiert oder gesperrt', () => {
    expect(notInLeagueText({ nickname: 'X', status: 'paused' }, months).text).toBe(
      'Diesen Monat spielst du nicht mit.',
    );
    expect(notInLeagueText({ nickname: 'X', status: 'blocked' }, months).text).toMatch(/gesperrt, weil/);
  });
  it('ausgeschlossen: keine Begrüssung', () =>
    expect(notInLeagueText({ nickname: 'X', status: 'excluded' }, months)).toBeNull());
});

describe('vor dem ersten Monat', () => {
  it('Meine Spiele und Tabelle nennen, was dort später steht', () => {
    const me = { nickname: 'Spony', status: 'active' };
    expect(beforeStartText(me, 'Januar').text).toBe('Im Januar geht es los. Dann findest du hier deine Spiele.');
    expect(beforeStartText(me, 'Januar', 'die Tabelle').text).toBe(
      'Im Januar geht es los. Dann findest du hier die Tabelle.',
    );
  });
  it('wer pausiert, bekommt keine Spiele versprochen', () =>
    expect(beforeStartText({ nickname: 'X', status: 'paused' }, 'Januar').text).toBe('Im Januar geht es los.'));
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
      title: 'Du bist im Februar dabei',
      detail: '45 Leute, 19 auf deinem Niveau',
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
  it('nach dem Anmeldeschluss: Kader steht fest, nur noch ansehen', () => {
    expect(st({ phase: 'rosterFrozen' })).toMatchObject({ detail: 'Kader steht fest, 45 Leute', action: 'Ansehen' });
    expect(st({ status: 'paused', phase: 'resultsLocked' })).toMatchObject({ action: 'Ansehen' });
  });
  it('sehr wenige Anmeldungen', () => {
    expect(st({ total: 1, sameLevel: 0 }).detail).toBe('Bisher nur du');
    expect(st({ status: 'paused', total: 0, sameLevel: 0 }).detail).toBe('Noch niemand dabei');
  });
  it('ausgeschlossen: keine Zeile', () => expect(st({ status: 'excluded' })).toBeNull());
});
