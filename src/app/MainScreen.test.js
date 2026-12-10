import { describe, expect, it } from 'vitest';
import { allMyGamesEntered, notInLeagueText } from './MainScreen.jsx';
import { registrationStatus } from './MonthPreview.jsx';

describe('„Meine Spiele“ ohne Liga (#9)', () => {
  it('neu angemeldet: Begrüssung mit Nickname und Monat', () => {
    const t = notInLeagueText({ nickname: 'Spony', status: 'active' }, 'Januar');
    expect(t.title).toBe('Willkommen bei der PINGKONG League, Spony!');
    expect(t.lines).toEqual(['Ab dem Januar findest du hier deine Partien.']);
  });
  it('pausiert oder gesperrt: Hinweis aufs Wiederanmelden', () => {
    expect(notInLeagueText({ nickname: 'X', status: 'paused' }, 'Januar').lines[0]).toBe('Diesen Monat spielst du nicht mit.');
    expect(notInLeagueText({ nickname: 'X', status: 'blocked' }, 'Januar').lines[0]).toMatch(/gesperrt, weil/);
  });
  it('ausgeschlossen: keine Karte', () => expect(notInLeagueText({ nickname: 'X', status: 'excluded' }, 'Januar')).toBeNull());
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

describe('Anmeldestatus in „Meine Spiele“', () => {
  it('angemeldet: Link „Ändern“', () =>
    expect(registrationStatus({ status: 'active', phase: 'open' })).toEqual({ registered: true, action: 'Ändern', note: null, showCounts: false }));
  it('pausiert oder gesperrt: nicht angemeldet, Link „Anmelden“', () => {
    expect(registrationStatus({ status: 'paused', phase: 'open' })).toMatchObject({ registered: false, action: 'Anmelden' });
    expect(registrationStatus({ status: 'blocked', phase: 'open' })).toMatchObject({ registered: false, action: 'Anmelden' });
  });
  it('während der Planung mit Zahlen', () => expect(registrationStatus({ status: 'paused', phase: 'planning' }).showCounts).toBe(true));
  it('nach dem Anmeldeschluss: kein Link, „Kader steht fest“', () => {
    expect(registrationStatus({ status: 'active', phase: 'rosterFrozen' })).toMatchObject({ action: null, note: 'Kader steht fest' });
    expect(registrationStatus({ status: 'paused', phase: 'resultsLocked' })).toMatchObject({ action: null, note: 'Kader steht fest' });
  });
  it('ausgeschlossen: keine Zeile', () => expect(registrationStatus({ status: 'excluded', phase: 'open' })).toBeNull());
});
