import { describe, expect, it } from 'vitest';
import { PLANE_WIDTH, flightAt, flightSeconds, planePose } from './kongPlane';

describe('Flieger hinter Kong', () => {
  it('fliegt durch die ganze Box und macht dann Pause', () => {
    expect(planePose(0).x).toBe(-PLANE_WIDTH);
    expect(planePose(flightSeconds(358)).x).toBeCloseTo(358);
    expect(flightAt(0, 358).time).toBeNull();
    expect(flightAt(5, 358).time).toBeGreaterThan(0);
    const pause = flightAt(20, 358);
    expect(pause.time).toBeNull();
    expect(flightAt(20 + pause.wait + 0.01, 358).time).toBeCloseTo(0.01);
  });
});
