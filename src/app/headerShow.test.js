import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHOWS, rememberShow, showFor, shownToday } from './headerShow';

// Masse eines iPhones (390 px breit) und eines schmalen Handys (320 px)
const g = {
  running: true,
  logo: { x: 16, y: 12 },
  word: { left: 62, right: 185.4, top: 12 },
  spot: { x: 162.4, y: 39.75 },
  end: 287,
};
const narrow = { ...g, end: 219 };
const times = (length, step = 0.01) => Array.from({ length: Math.ceil(length / step) + 1 }, (_, i) => i * step);

describe.each(Object.entries(SHOWS))('Header-Animation %s', (name, show) => {
  it('dauert höchstens dreieinhalb Sekunden und endet mit dem Ball beim Monat', () => {
    expect(show.length).toBeLessThanOrEqual(3.5);
    const { ball } = show.frame(show.length, g);
    expect(ball.x).toBeCloseTo(g.spot.x);
    expect(ball.y).toBeCloseTo(g.spot.y);
    expect(ball.opacity).toBe(1);
  });

  it.each([g, narrow])('der Ball springt nirgends und berührt weder Schrift noch Namen', (sizes) => {
    let before = null;
    for (const t of times(show.length)) {
      const { ball } = show.frame(t, sizes);
      if (ball.opacity === 0) {
        before = null;
        continue;
      }
      if (before) expect(Math.hypot(ball.x - before.x, ball.y - before.y)).toBeLessThan(8);
      expect(ball.x + 3.5).toBeLessThan(sizes.end - 10);
      const onWord = ball.x + 3.5 > 62 && ball.x - 3.5 < 182 && ball.y + 3.5 > 18 && ball.y - 3.5 < 26;
      expect(onWord).toBe(false);
      before = ball;
    }
  });

  it('Kong ist am Anfang und am Schluss das normale Logo', () => {
    for (const t of [0, show.length]) {
      const { kong } = show.frame(t, g);
      if (!kong) continue;
      expect(kong).toMatchObject({ hipTurn: 0, hipX: 0, hipY: 0, frontTurn: 0, tilt: 0, face: 0, sparkle: 0 });
      expect(kong.look).toBeFalsy();
      expect(kong.sideWidth).toBeCloseTo(1);
    }
  });
});

describe('Einzelne Animationen', () => {
  it('Booty-Aufschlag: beim Wackeln noch kein Gesicht, dann Grinsen und Zwinkern', () => {
    for (const t of times(0.99)) expect(SHOWS.booty.frame(t, g).kong).toMatchObject({ face: 0, wink: false });
    expect(SHOWS.booty.frame(1.3, g).kong).toMatchObject({ face: 1, wink: false });
    expect(SHOWS.booty.frame(2, g).kong).toMatchObject({ face: 1, wink: true });
  });

  it('Anzeigetafel: am Schluss steht überall der neue Text', () => {
    const { month } = SHOWS.tafel.frame(SHOWS.tafel.length, g);
    for (let i = 0; i < 14; i += 1) expect(month(i)).toMatchObject({ next: true, height: 1 });
    expect(SHOWS.tafel.frame(0, g).month(0).next).toBe(false);
  });

  it('Kong hat die gleichen Formen wie das Logo', () => {
    const shapes = (file) =>
      readFileSync(new URL(file, import.meta.url), 'utf8').match(/points="\d+\.\d,\d+\.\d [\d., ]+"/g);
    const logo = shapes('../components/Logo.jsx').slice(0, 6);
    expect(logo).toHaveLength(6);
    expect(shapes('./HeaderKong.jsx')).toEqual(expect.arrayContaining(logo));
  });
});

describe('Welche Animation heute läuft', () => {
  const on = (y, m, d, month) => showFor(new Date(y, m - 1, d, 9), month);
  const jan = '2027-01-01';

  it('wechselt täglich und beginnt am 6. Tag von vorne', () => {
    const days = [2, 3, 4, 5, 6, 7].map((d) => on(2027, 1, d, jan));
    expect(days).toEqual(['booty', 'o', 'aufschlag', 'ballwechsel', 'kopfball', 'booty']);
    expect(on(2027, 3, 29, '2027-03-01')).toBe(on(2027, 3, 24, '2027-03-01')); // über die Sommerzeit hinweg
  });

  it('am 1. wartet die Anzeigetafel auf den Monatswechsel', () => {
    expect(on(2027, 2, 1, jan)).toBe(null);
    expect(on(2027, 1, 1, jan)).toBe('tafel');
    expect(on(2027, 2, 1, '2027-02-01')).toBe('tafel');
  });

  it('vor dem Start läuft sonst nichts', () => {
    expect(on(2026, 12, 31, null)).toBe(null);
    expect(on(2027, 1, 1, null)).toBe(null);
  });
});

describe('Einmal pro Tag', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('merkt sich den Tag', () => {
    const store = {};
    vi.stubGlobal('window', {
      localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
    });
    const today = new Date(2027, 0, 6, 8);
    expect(shownToday(today)).toBe(false);
    rememberShow(today);
    expect(shownToday(new Date(2027, 0, 6, 23))).toBe(true);
    expect(shownToday(new Date(2027, 0, 7, 0, 1))).toBe(false);
  });
});
