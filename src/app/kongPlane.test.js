import { describe, expect, it } from 'vitest';
import { PLANE_WIDTH, flightAt, flightSeconds, planePose } from './kongPlane';

const BOX = 358;
const end = flightSeconds(BOX);

describe('Flieger hinter Kong', () => {
  it('fliegt durch die ganze Box und macht dann Pause', () => {
    expect(planePose(0, BOX).x).toBe(-PLANE_WIDTH);
    expect(planePose(end, BOX).x).toBeCloseTo(BOX);
    expect(flightAt(0, BOX, 2.5).time).toBeNull();
    expect(flightAt(5, BOX, 2.5)).toMatchObject({ time: 2.5, back: false });
    expect(flightAt(20, BOX, 2.5).time).toBeNull();
  });

  it('kommt nach der Pause von der anderen Seite zurück, danach abwechselnd', () => {
    const second = 20 + flightAt(20, BOX, 2.5).wait + 0.01;
    expect(flightAt(second, BOX, 2.5).back).toBe(true);
    expect(flightAt(second + end + 30, BOX, 2.5).back).toBe(false);
    expect(planePose(0, BOX, { back: true }).x).toBe(BOX);
    expect(planePose(end, BOX, { back: true }).x).toBeCloseTo(-PLANE_WIDTH);
  });

  it('fliegt zurück tiefer, ist bei der Schrift aber wieder oben', () => {
    const lower = (time, options) => planePose(time, BOX, { back: true, ...options }).y - planePose(time, BOX).y;
    expect(lower(1)).toBeGreaterThan(40);
    expect(lower(5)).toBe(0);
    expect(lower(1, { roof: true })).toBeGreaterThan(lower(1));
    expect(lower(5, { roof: true })).toBe(0);
  });
});
