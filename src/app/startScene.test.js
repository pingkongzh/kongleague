import { describe, expect, it } from 'vitest';
import { strandPoints } from './startScene';

const strand = { x0: 440, y0: 896, x1: 53, y1: 993, sag: 0.1, amplitude: 15, phase: 1, beat: 0 };

describe('strandPoints', () => {
  it('bleibt am Flügel fest und bewegt sich am Ende', () => {
    const a = strandPoints(strand, 0);
    const b = strandPoints(strand, 0.4);
    expect(a[0]).toEqual([440, 896]);
    expect(b[0]).toEqual([440, 896]);
    expect(b.at(-1)).not.toEqual(a.at(-1));
  });

  it('schlägt nie weiter aus als vorgesehen', () => {
    for (let t = 0; t < 12; t += 0.1) {
      const [x, y] = strandPoints(strand, t).at(-1);
      expect(Math.hypot(x - 53, y - 993)).toBeLessThanOrEqual(15 * 1.35 + 1e-6);
    }
  });
});
