import { describe, expect, it } from 'vitest';
import { notInLeagueText } from './MainScreen.jsx';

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
