import { describe, expect, it } from 'vitest';
import { FIRST_MOMENT, LOOP, STORY_START, juggle, storyAt } from './kongStory';

describe('storyAt', () => {
  it('beginnt mit Jonglieren im Cockpit', () => {
    expect(storyAt(1).ball).toMatchObject(juggle(1).ball);
    expect(storyAt(1).kong).toMatchObject({ air: 0, chute: 0, inside: true });
  });

  it('lässt den Ball beim ersten Mal nach zwei Schlägen fallen, danach nach vier', () => {
    const hits = (from, to) => {
      let count = 0;
      const y = (t) => storyAt(t).ball.y;
      // Ein Schlag ist, wo der Ball nicht mehr sinkt, sondern steigt
      for (let t = from; t < to; t += 0.01) if (y(t) > y(t - 0.01) && y(t) >= y(t + 0.01)) count += 1;
      return count;
    };
    expect(hits(FIRST_MOMENT - 0.02, STORY_START - 0.02)).toBe(2);
    expect(hits(LOOP - 0.02, LOOP + STORY_START - 0.02)).toBe(4);
  });

  it('öffnet bei Kong und beim Ball den Fallschirm, während der Flieger weg ist', () => {
    for (const s of [7, 9, 18]) {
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
    for (let t = STORY_START + 9; t < STORY_START + 15; t += 0.5) {
      const { kong, ball } = storyAt(t);
      expect(kong.y).toBeGreaterThan(-90);
      expect(kong.y).toBeLessThan(5);
      expect(Math.abs(ball.y - 615)).toBeLessThan(70);
      // Kongs Schläger reicht bis 564, der Schirm des Balls beginnt 54 links von ihm
      expect(ball.x - 54 - (564 + kong.x)).toBeGreaterThan(0);
    }
  });

  it('lässt den Schläger nachkommen, sobald Kong und der Ball am Schirm hängen', () => {
    const at = (s) => storyAt(STORY_START + s);
    expect(at(6.9)).toMatchObject({ free: null, kong: { chute: 1 }, ball: { chute: 1 }, paddle: { lost: true } });
    expect(at(7.5).free.chute).toBe(0);
    expect(at(9).free.chute).toBe(1);
  });

  it('räumt den Himmel, bevor Kong wieder hereinfliegt, und beginnt nahtlos von vorne', () => {
    // Auf dem höchsten Handy liegt die Oberkante der Bordkarte bei etwa 1600, Kongs Schirm beginnt 360 über y = 600
    const end = storyAt(24.5);
    expect(end.kong.y).toBeGreaterThan(1360);
    expect(end.ball.y).toBeGreaterThan(1750);
    expect(storyAt(24.6).enter.x).toBeCloseTo(-1300);
    const last = storyAt(LOOP - 1e-6);
    const next = storyAt(LOOP);
    expect(last.enter.x).toBeCloseTo(next.enter.x, 1);
    expect(last.ball.y).toBeCloseTo(next.ball.y, 1);
    // Beim Absturz des Balls ist der Flieger an seinem Platz
    expect(storyAt(LOOP + STORY_START - 1e-6).enter.x).toBeCloseTo(0);
    expect(storyAt(LOOP + 9).kong.y).toBeCloseTo(storyAt(9).kong.y);
  });

  it('bewegt Kong und den Ball ohne Sprünge', () => {
    const step = 1 / 240;
    for (let t = 0; t < LOOP + 2; t += step) {
      const a = storyAt(t);
      const b = storyAt(t + step);
      // Beim Wechsel zum neuen Anflug ist niemand im Bild
      if (a.kong.y > 1300) continue;
      expect(Math.hypot(b.kong.x - a.kong.x, b.kong.y - a.kong.y)).toBeLessThan(12);
      // Der Ball wechselt nur ausserhalb des Bilds von Fallen auf Schweben
      if (a.ball.y < 1600) expect(Math.hypot(b.ball.x - a.ball.x, b.ball.y - a.ball.y)).toBeLessThan(25);
    }
  });
});
