import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { SERVE_S, ballAt, kongAt, rememberServe, servedToday } from './serve';

const path = { hip: { x: -113, y: -21 }, bounceX: 32 };

describe('Booty-Aufschlag im Header', () => {
  it('der Ball endet genau neben dem Monat', () => {
    expect(ballAt(0, path).visible).toBe(false);
    const end = ballAt(SERVE_S, path);
    expect(end.x).toBeCloseTo(0);
    expect(end.y).toBeCloseTo(0);
    expect(end.visible).toBe(true);
  });

  it('der Ball trifft den Hintern und springt rechts vom Schriftzug auf', () => {
    expect(ballAt(1.05, path)).toMatchObject(path.hip);
    expect(ballAt(1.9, path).x).toBeCloseTo(32);
  });

  it('der Ball springt nirgends', () => {
    for (let t = 0.7; t < SERVE_S; t += 0.01) {
      const a = ballAt(t, path);
      const b = ballAt(t + 0.01, path);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(8);
    }
  });

  it('Kong ist am Anfang und am Schluss das normale Logo', () => {
    for (const t of [-0.5, 0, SERVE_S]) {
      expect(kongAt(t)).toMatchObject({ hipTurn: 0, hipX: 0, hipY: 0, frontTurn: 0, face: 0, sparkle: 0 });
    }
  });

  it('beim Wackeln hat er noch kein Gesicht, dann grinst er und zwinkert', () => {
    for (let t = 0; t < 1; t += 0.01) expect(kongAt(t)).toMatchObject({ face: 0, wink: false });
    expect(kongAt(1.3)).toMatchObject({ face: 1, wink: false });
    expect(kongAt(2)).toMatchObject({ face: 1, wink: true });
  });

  it('hat die gleichen Formen wie das Logo', () => {
    const shapes = (file) =>
      readFileSync(new URL(file, import.meta.url), 'utf8').match(/points="\d+\.\d,\d+\.\d [\d., ]+"/g);
    const logo = shapes('../components/Logo.jsx').slice(0, 6);
    expect(logo).toHaveLength(6);
    expect(shapes('./HeaderKong.jsx')).toEqual(expect.arrayContaining(logo));
  });

  it('schlägt einmal pro Tag auf', () => {
    const store = {};
    vi.stubGlobal('window', {
      localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
    });
    const today = new Date(2027, 0, 6, 8);
    expect(servedToday(today)).toBe(false);
    rememberServe(today);
    expect(servedToday(new Date(2027, 0, 6, 23))).toBe(true);
    expect(servedToday(new Date(2027, 0, 7, 0, 1))).toBe(false);
    vi.unstubAllGlobals();
  });
});
