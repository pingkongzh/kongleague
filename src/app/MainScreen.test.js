import { describe, expect, it } from 'vitest';
import { allMyGamesEntered, notInLeagueText } from './MainScreen.jsx';

describe('„Meine Spiele“ ohne Liga (#9)', () => {
  it('neu angemeldet: Begrüssung mit Nickname und Monat', () => {
    const t = notInLeagueText({ nickname: 'Spony', status: 'active' }, 'Januar');
    expect(t.title).toBe('Willkommen bei der PINGKONG League, Spony!');
    expect(t.lines[0]).toBe('Du bist für den Januar angemeldet. Sobald der Monat startet, findest du hier deine Partien.');
    expect(t.lines[1]).toMatch(/im Januar keine Zeit/);
  });
  it('pausiert oder gesperrt: Hinweis aufs Wiederanmelden', () => {
    expect(notInLeagueText({ nickname: 'X', status: 'paused' }, 'Januar').lines[0]).toBe('Du pausierst diesen Monat.');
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
