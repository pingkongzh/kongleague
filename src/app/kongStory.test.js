import { describe, expect, it } from 'vitest';
import { STORY_START, juggle, storyAt } from './kongStory';

describe('storyAt', () => {
  it('beginnt mit Jonglieren im Cockpit', () => {
    expect(storyAt(1).ball).toMatchObject(juggle(1).ball);
    expect(storyAt(1).kong).toMatchObject({ air: 0, chute: 0, inside: true });
  });

  it('öffnet bei Kong und beim Ball den Fallschirm, während der Flieger weg ist', () => {
    for (const s of [7, 30, 600]) {
      const { kong, ball, plane } = storyAt(STORY_START + s);
      expect([kong.chute, ball.chute]).toEqual([1, 1]);
      expect(plane).toBeNull();
    }
  });

  it('lässt Kong rund drei Sekunden kopfüber fallen, neben ihm den Ball', () => {
    for (let s = 2.9; s < 5.6; s += 0.1) {
      const { kong } = storyAt(STORY_START + s);
      expect(Math.cos(kong.turn)).toBeLessThan(-0.9);
      expect(kong.chute).toBe(0);
    }
    expect(Math.abs(storyAt(STORY_START + 5).ball.y - 735)).toBeLessThan(15);
    expect(Math.cos(storyAt(STORY_START + 7).kong.turn)).toBeGreaterThan(0.9);
  });

  it('lässt den Flieger später einmal klein vorbeiziehen', () => {
    const at = (s) => storyAt(STORY_START + s).plane;
    expect(at(13).size).toBeLessThan(0.5);
    expect(at(15).x).toBeGreaterThan(at(11).x);
    expect(at(20)).toBeNull();
  });

  it('lässt Kong und den Ball am Schluss nebeneinander im Bild schweben', () => {
    for (let t = STORY_START + 9; t < 120; t += 0.5) {
      const { kong, ball } = storyAt(t);
      expect(kong.y).toBeGreaterThan(-90);
      expect(kong.y).toBeLessThan(-30);
      expect(Math.abs(ball.y - 615)).toBeLessThan(20);
      // Kongs Schläger reicht bis 564, der Schirm des Balls beginnt 54 links von ihm
      expect(ball.x - 54 - (564 + kong.x)).toBeGreaterThan(0);
    }
  });

  it('bewegt Kong und den Ball ohne Sprünge', () => {
    const step = 1 / 240;
    for (let t = 0; t < STORY_START + 10; t += step) {
      const a = storyAt(t);
      const b = storyAt(t + step);
      expect(Math.hypot(b.kong.x - a.kong.x, b.kong.y - a.kong.y)).toBeLessThan(12);
      // Der Ball wechselt nur ausserhalb des Bilds von Fallen auf Schweben
      if (a.ball.y < 1600) expect(Math.hypot(b.ball.x - a.ball.x, b.ball.y - a.ball.y)).toBeLessThan(25);
    }
  });
});
