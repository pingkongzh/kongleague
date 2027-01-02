import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MIX, addSeen, flipSeen, pickShow, rememberFlip, showFor, showsBegun } from './headerShow';
import { ZERO, countAt } from './headerShows/newYear';
import { SHOWS } from './headerShows';

// Masse eines iPhones (390 px breit), eines schmalen Handys (320 px) und vor dem Start der Liga
const g = {
  id: 'kong',
  running: true,
  logo: { x: 16, y: 12 },
  word: { left: 62, right: 185.4, top: 12 },
  spot: { x: 162.4, y: 39.75 },
  chars: Array.from({ length: 10 }, (_, i) => 67.5 + i * 12.35),
  end: 332,
};
const narrow = { ...g, end: 262 };
const before = { ...g, running: false, spot: { x: 175, y: 39.75 } };
const times = (length, step = 0.02) => Array.from({ length: Math.ceil(length / step) + 1 }, (_, i) => i * step);

/** Findet NaN und undefined in einem Bild, auch in den gezeichneten Requisiten. */
function broken(value) {
  if (typeof value === 'number') return !Number.isFinite(value);
  if (typeof value === 'string') return /NaN|undefined|Infinity/.test(value);
  if (value && typeof value === 'object') return Object.values(value).some(broken);
  return false;
}

describe.each(Object.entries(SHOWS))('Header-Animation %s', (name, show) => {
  it('ist kurz und endet mit dem Ball beim Monat', () => {
    // Der Countdown zählt von 10 herunter, das dauert länger
    expect(show.length).toBeLessThanOrEqual(name === 'countdown' ? 14 : 5);
    const { ball } = show.frame(show.length, g);
    expect(ball.x).toBeCloseTo(g.spot.x);
    expect(ball.y).toBeCloseTo(g.spot.y);
    expect(ball.opacity).toBe(1);
  });

  it('vor dem Start der Liga bleibt am Schluss kein Ball liegen', () => {
    expect(show.frame(show.length, before).ball.opacity).toBeCloseTo(0);
  });

  it.each([g, narrow, before])('jedes Bild lässt sich zeichnen', (sizes) => {
    for (const t of times(show.length)) {
      const { chars, month, ...rest } = show.frame(t, sizes);
      const letters = Array.from({ length: 10 }, (_, i) => chars?.(i));
      const flips = Array.from({ length: 14 }, (_, i) => month?.(i));
      expect(broken([rest, letters, flips]), `bei ${t.toFixed(2)} s`).toBe(false);
    }
  });

  it('Kong ist am Anfang und am Schluss das normale Logo', () => {
    for (const t of [0, show.length]) {
      const { kong } = show.frame(t, g);
      if (!kong) continue;
      for (const part of ['hipTurn', 'hipX', 'hipY', 'frontTurn', 'tilt', 'face', 'sparkle'])
        expect(kong[part]).toBeCloseTo(0);
      expect(kong.look).toBeFalsy();
      expect(kong.upright).toBeFalsy();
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

  it('Countdown: zählt von 10 bis 1, solange ist der Monat weg', () => {
    const seen = new Set();
    for (const t of times(5.24)) {
      const { count, month } = SHOWS.countdown.frame(t, g);
      if (!count.text) continue;
      seen.add(count.text);
      for (let i = 0; i < 14; i += 1) expect(month(i).height).toBeCloseTo(0);
    }
    expect([...seen]).toEqual(['10', '9', '8', '7', '6', '5', '4']);
    // Die letzten drei stehen gross auf dem Bildschirm
    const all = times(ZERO).map(countAt).filter(Boolean);
    expect([...new Set(all.map((c) => c.value))]).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect([...new Set(all.filter((c) => c.big).map((c) => c.value))]).toEqual([3, 2, 1]);
    const { month } = SHOWS.countdown.frame(SHOWS.countdown.length, g);
    for (let i = 0; i < 14; i += 1) expect(month(i)).toMatchObject({ next: true, height: 1 });
  });

  it('Countdown gilt erst ab null als gesehen, vorher unterbrochen läuft er nochmals', () => {
    expect(SHOWS.countdown.seenAt).toBe(ZERO);
    expect(SHOWS.countdown.seenAt).toBeLessThan(SHOWS.countdown.length);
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

describe('Welche Animation beim Öffnen läuft', () => {
  const on = (y, m, d, month, newYearSeen = true) => showFor(new Date(y, m - 1, d, 9), month, { newYearSeen });
  const jan = '2027-01-01';

  it('an gewöhnlichen Tagen die nächste aus der Mischung', () => {
    expect(new Set(MIX).size).toBe(50);
    expect(MIX.every((name) => SHOWS[name])).toBe(true);
    for (const d of [2, 3, 31]) expect(on(2027, 1, d, jan)).toBe('mix');
  });

  it('beim ersten Öffnen bis Mitte Januar der Countdown, auch wenn die Liga noch nicht gestartet ist', () => {
    for (const d of [1, 2, 15]) {
      expect(on(2027, 1, d, jan, false)).toBe('countdown');
      expect(on(2027, 1, d, null, false)).toBe('countdown');
    }
    expect(on(2028, 1, 1, '2027-12-01', false)).toBe(null); // wartet auf den Monatswechsel
    expect(on(2027, 1, 1, jan)).toBe('mix'); // schon gesehen
    expect(on(2027, 1, 16, jan, false)).toBe('mix');
    // Wer erst später dazukommt, sieht keinen Silvester-Countdown mehr
    expect(on(2027, 2, 2, '2027-02-01', false)).toBe('mix');
  });

  it('ab Februar am 1. die Anzeigetafel, sobald der Monat gewechselt hat', () => {
    expect(on(2027, 2, 1, jan)).toBe(null);
    expect(on(2027, 2, 1, '2027-02-01')).toBe('tafel');
    expect(showFor(new Date(2027, 1, 1, 9), '2027-02-01', { flipSeen: true })).toBe('mix');
  });

  it('vor dem 1. Januar 2027 in der Schweiz läuft gar nichts', () => {
    expect(showsBegun(new Date('2026-12-31T22:59:00Z'))).toBe(false);
    expect(showsBegun(new Date('2026-12-31T23:00:00Z'))).toBe(true);
    expect(on(2026, 12, 30, '2026-12-01')).toBe(null);
  });

  it('vor dem Start läuft sonst nichts von selbst', () => {
    expect(on(2026, 12, 31, null)).toBe(null);
    expect(on(2027, 1, 2, null)).toBe(null);
  });
});

describe('Mischung', () => {
  it('zeigt alle 50, bevor sich eine wiederholt, und nie dieselbe zweimal nacheinander', () => {
    let seen = [];
    const shown = [];
    for (let i = 0; i < 150; i += 1) {
      const name = pickShow(seen, () => ((i * 7) % 10) / 10);
      shown.push(name);
      seen = addSeen(seen, name);
    }
    for (const round of [0, 50, 100]) expect(new Set(shown.slice(round, round + 50)).size).toBe(50);
    expect(shown.every((name, i) => name !== shown[i - 1])).toBe(true);
  });

  it('nimmt eine schon gezeigte nicht gleich wieder', () => {
    const seen = addSeen(['ufo', 'booty', 'disco'], 'booty');
    expect(seen).toEqual(['ufo', 'disco', 'booty']);
    for (const r of [0, 0.5, 0.99]) expect(seen).not.toContain(pickShow(seen, () => r));
  });

  it('kommt mit unbekannten alten Namen zurecht', () => {
    expect(MIX).toContain(pickShow(['gibtsnicht']));
  });
});

describe('Öffnen', () => {
  afterEach(() => vi.unstubAllGlobals());

  const storage = (store = {}) => ({
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => (store[k] = v),
    removeItem: (k) => delete store[k],
  });

  it('merkt sich am 1., dass der Monatswechsel gelaufen ist', () => {
    vi.stubGlobal('window', { localStorage: storage() });
    const first = new Date(2027, 1, 1, 8);
    expect(flipSeen(first)).toBe(false);
    rememberFlip(first);
    expect(flipSeen(new Date(2027, 1, 1, 23))).toBe(true);
    // Wer kurz nach Mitternacht schaut, sieht ihn am Morgen trotzdem nochmals
    rememberFlip(new Date(2027, 2, 1, 0, 35));
    expect(flipSeen(new Date(2027, 2, 1, 9))).toBe(false);
  });

  it('jedes Laden zählt, das Neuladen für ein Update und eine kurze Pause nicht', async () => {
    vi.stubGlobal('window', { sessionStorage: storage() });
    const load = async () => {
      vi.resetModules();
      return import('./headerShow');
    };
    let app = await load();
    expect(app.showDue()).toBe(true);
    app.keepShown(); // Update, bevor die Animation fertig war: Sie läuft danach
    app = await load();
    expect(app.showDue()).toBe(true);
    app.markShown();
    expect(app.showDue()).toBe(false);
    app.keepShown(); // Update danach: keine zweite
    app = await load();
    expect(app.showDue()).toBe(false);
    const minutes = (n) => n * 60 * 1000;
    app.markHidden(minutes(0));
    app.markReturned(minutes(4)); // nur kurz in einer anderen App
    expect(app.showDue()).toBe(false);
    app.markHidden(minutes(6));
    app.markReturned(minutes(11));
    expect(app.showDue()).toBe(true);
    app = await load(); // ganz neu geöffnet
    expect(app.showDue()).toBe(true);
  });
});
