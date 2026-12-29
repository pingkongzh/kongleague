import { describe, expect, it } from 'vitest';
import { SERVE_MS, ballAt, ballFrames, kongAt, kongFrames } from './serve';

const path = { from: { x: -123, y: -26 }, bounceX: 28 };

describe('Aufschlag im Header', () => {
  it('beginnt unsichtbar bei Kong und endet genau neben dem Monat', () => {
    expect(ballAt(0, path)).toEqual({ x: -123, y: -26, opacity: 0 });
    const end = ballAt(SERVE_MS / 1000, path);
    expect(end.x).toBeCloseTo(0);
    expect(end.y).toBeCloseTo(0);
    expect(end.opacity).toBe(1);
  });

  it('fliegt über den Schriftzug und springt rechts davon auf', () => {
    // Der Schriftzug reicht bis 19 px rechts vom Platz des Balls, seine Oberkante liegt rund 24 px darüber
    for (let t = 0.45; t < 1.3; t += 0.01) {
      const { x, y } = ballAt(t, path);
      if (x > -104 && x < 16) expect(y).toBeLessThan(-24);
    }
    expect(ballAt(1.3, path).x).toBeCloseTo(28);
  });

  it('springt nirgends', () => {
    for (let t = 0; t < 2.2; t += 0.01) {
      const a = ballAt(t, path);
      const b = ballAt(t + 0.01, path);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(8);
    }
  });

  it('Kong steht am Anfang und am Schluss gerade', () => {
    expect(kongAt(0)).toBe(0);
    expect(kongAt(SERVE_MS / 1000)).toBe(0);
    expect(kongFrames()).toHaveLength(ballFrames(path).length);
  });
});
