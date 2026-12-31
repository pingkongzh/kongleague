import { describe, expect, it } from 'vitest';
import { CLIMB_SECONDS, DRUM_SECONDS, FLOORS, SHOW_SECONDS, climbAt, drumAt, litAbove, showAt } from './kongMotion';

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
  it('lässt das Haus dunkel, bis Kong kommt', () => {
    const lit = (extra) =>
      Array.from({ length: 40 }, (_, i) => litAbove(Math.floor(i / 4), i % 4, extra)).filter(Boolean).length;
    for (const [days, hours] of [
      [5, 120],
      [1, 9],
      [0, 0],
    ])
      expect(lit(climbAt(days, 0, hours).extra)).toBe(0);
    expect(lit(10)).toBe(10);
    expect(litAbove(3, 0, 1)).toBe(true);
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

describe('showAt', () => {
  const POSE = ['l', 'r', 'raiseL', 'raiseR', 'sway', 'lean', 'head', 'spin', 'jump', 'squash'];

  it('tanzt nach dem Trommeln und endet in der Grundhaltung', () => {
    expect(showAt(DRUM_SECONDS)).toMatchObject({ l: 0, r: 1, raiseL: 0, raiseR: 0, spin: 1 });
    expect(showAt(DRUM_SECONDS + 2.6).raiseL).toBeGreaterThan(60);
    expect(showAt(SHOW_SECONDS)).toMatchObject({ l: 0, r: 1, raiseL: 0, raiseR: 0, sway: 0, spin: 1, jump: 0 });
  });
  it('bewegt sich im Tanz ohne Sprünge', () => {
    const range = { l: 1, r: 1, raiseL: 100, raiseR: 100, sway: 10, lean: 10, head: 10, spin: 2, jump: 14, squash: 1 };
    for (let t = DRUM_SECONDS; t < SHOW_SECONDS; t += 1 / 60) {
      const [a, b] = [showAt(t), showAt(t + 1 / 60)];
      for (const key of POSE) expect(Math.abs(b[key] - a[key]) / range[key], `${key} bei ${t}`).toBeLessThan(0.35);
    }
  });
});
