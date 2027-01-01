import { describe, expect, it } from 'vitest';
import { FIRST_STORY, REST, STORY_LENGTH, juggle, storyAt } from './kongStory';

const END = FIRST_STORY + STORY_LENGTH;

describe('storyAt', () => {
  it('jongliert am Anfang und nach der Geschichte am selben Ort weiter', () => {
    expect(storyAt(1).ball).toMatchObject(juggle(1).ball);
    expect(storyAt(END + 1).ball).toMatchObject(juggle(1).ball);
    expect(storyAt(END + 1)).toEqual(storyAt(1));
  });

  it('wiederholt die Geschichte nach der Pause', () => {
    expect(storyAt(FIRST_STORY + 4).kong.chute).toBe(1);
    const again = storyAt(FIRST_STORY + 4 + STORY_LENGTH + REST);
    expect(again.kong.y).toBeCloseTo(storyAt(FIRST_STORY + 4).kong.y);
  });

  it('öffnet bei Kong und beim Ball den Fallschirm, während der Flieger weg ist', () => {
    const { kong, ball, plane } = storyAt(FIRST_STORY + 4.5);
    expect([kong.chute, ball.chute]).toEqual([1, 1]);
    expect(plane.x).toBeGreaterThan(1500);
  });

  it('bewegt Kong und den Ball ohne Sprünge', () => {
    const step = 1 / 240;
    for (let t = 0; t < END + 2; t += step) {
      const a = storyAt(t);
      const b = storyAt(t + step);
      expect(Math.hypot(b.kong.x - a.kong.x, b.kong.y - a.kong.y)).toBeLessThan(12);
      // Der Ball wechselt nur ausserhalb des Bilds von Fallen auf Schweben
      if (a.ball.y < 1600) expect(Math.hypot(b.ball.x - a.ball.x, b.ball.y - a.ball.y)).toBeLessThan(25);
    }
  });
});
