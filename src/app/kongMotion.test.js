import { describe, expect, it } from 'vitest';
import { CLIMB_SECONDS, DRUM_SECONDS, FLOORS, climbAt, drumAt } from './kongMotion';

describe('climbAt', () => {
  const end = (days) => climbAt(days, CLIMB_SECONDS).floors;

  it('endet jeden Tag ein Stockwerk höher, am 1. über dem Dach', () => {
    expect(end(9)).toBe(FLOORS - 9);
    expect(end(8)).toBe(end(9) + 1);
    expect(end(0)).toBeGreaterThan(end(1));
    expect(end(12)).toBe(0);
  });
  it('rückt am letzten Tag mit den Stunden vor, bis zum Start alle Fenster leuchten', () => {
    const at = (days, hours) => climbAt(days, CLIMB_SECONDS, hours);
    expect(at(2, 25).extra).toBe(0);
    expect(at(1, 24)).toMatchObject({ floors: FLOORS - 1, extra: 0 });
    expect(at(1, 10).extra).toBe(9);
    expect(at(1, 9).floors).toBeGreaterThan(at(1, 10).floors);
    expect(at(1, 1).extra).toBe(15);
    expect(at(1, 3).heat).toBeGreaterThan(2 * at(1, 10).heat);
    expect(at(0, 0)).toMatchObject({ floors: FLOORS + 2, extra: 16, heat: 1 });
  });
  it('kommt jeden Tag von ausserhalb des Bildes und bleibt danach stehen', () => {
    for (const days of [12, 5, 0]) expect(climbAt(days, 0).floors).toBe(-12);
    expect(climbAt(5, 99)).toEqual(climbAt(5, CLIMB_SECONDS));
  });
});

describe('drumAt', () => {
  it('springt aufs Dach, schlägt abwechselnd und hält dann still', () => {
    expect(drumAt(0).jump).toBeGreaterThan(0);
    const rolling = drumAt(0.35 + 0.25 + 0.17);
    expect(rolling.l).toBeCloseTo(1);
    expect(rolling.r).toBeCloseTo(0);
    expect(drumAt(DRUM_SECONDS)).toMatchObject({ jump: 0, l: 0, r: 1 });
    expect(drumAt(99)).toEqual(drumAt(DRUM_SECONDS));
  });
  it('bewegt sich ohne Sprünge zwischen zwei Bildern', () => {
    for (let t = 0; t < DRUM_SECONDS + 0.1; t += 1 / 60) {
      const [a, b] = [drumAt(t), drumAt(t + 1 / 60)];
      expect(Math.abs(b.l - a.l)).toBeLessThan(0.2);
      expect(Math.abs(b.r - a.r)).toBeLessThan(0.2);
    }
  });
});
