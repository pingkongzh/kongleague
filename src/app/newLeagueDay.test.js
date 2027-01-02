import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hasSeenNewLeague, rememberNewLeague } from './newLeagueDay';

const month = '2027-02-01';

describe('Liga-Banner nur einmal pro Person und Monat', () => {
  beforeEach(() => {
    const store = new Map();
    vi.stubGlobal('window', {
      localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    });
    return () => vi.unstubAllGlobals();
  });

  it('ist nach dem ersten Mal gesehen, im nächsten Monat kommt es wieder', () => {
    expect(hasSeenNewLeague('me', month)).toBe(false);
    rememberNewLeague('me', month);
    expect(hasSeenNewLeague('me', month)).toBe(true);
    expect(hasSeenNewLeague('me', '2027-03-01')).toBe(false);
    expect(hasSeenNewLeague('andere', month)).toBe(false);
  });

  it('versteht den Eintrag der bisherigen Version', () => {
    window.localStorage.setItem('kongleague_neue_liga', `me ${month} 20850`);
    expect(hasSeenNewLeague('me', month)).toBe(true);
  });
});
