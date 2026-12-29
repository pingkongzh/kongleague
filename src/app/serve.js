// Aufschlag im Header: Kong schlägt den Ball über KONGLEAGUE, er springt rechts davon auf und rollt zurück zum Monat.
// Alle Angaben in Pixeln, gemessen vom Platz des Balls neben dem Monat (0, 0), y nach unten.

export const SERVE_MS = 2200;

const HIT = 0.4; // Kong trifft den Ball
const LANDED = 1.3; // erster Aufsprung rechts vom Schriftzug
const RESTED = 2.2; // Ball liegt beim Monat
const STEPS = 66;

const clamp = (v) => Math.min(1, Math.max(0, v));

/** Ort des Balls nach `t` Sekunden. `from`: bei Kong, `bounceX`: Aufsprung rechts vom Schriftzug. */
export function ballAt(t, { from, bounceX }) {
  if (t < HIT) return { x: from.x, y: from.y, opacity: clamp((t - 0.1) / 0.15) };
  if (t < LANDED) {
    const u = (t - HIT) / (LANDED - HIT);
    return {
      x: from.x + (bounceX - from.x) * (1 - (1 - u) ** 3.2),
      y: from.y * (1 - u) - 94 * u * (1 - u),
      opacity: 1,
    };
  }
  const s = t - LANDED;
  const back = clamp(s / (RESTED - LANDED));
  const hop = s < 0.35 ? hopAt(s / 0.35, 7) : s < 0.55 ? hopAt((s - 0.35) / 0.2, 2.5) : 0;
  return { x: bounceX * (1 - back) ** 2, y: 0 - hop, opacity: 1 };
}

const hopAt = (u, height) => 4 * height * u * (1 - u);

/** Neigung von Kong in Grad: ausholen, schlagen, zurück. */
export function kongAt(t) {
  const u = (t - 0.15) / 0.75;
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.35) return -9 * Math.sin(((u / 0.35) * Math.PI) / 2);
  if (u < 0.6) return -9 + (23 * (u - 0.35)) / 0.25;
  return 14 * (1 - (u - 0.6) / 0.4);
}

const frames = (at) => Array.from({ length: STEPS + 1 }, (_, i) => at((i / STEPS) * (SERVE_MS / 1000)));

export const ballFrames = (path) =>
  frames((t) => {
    const { x, y, opacity } = ballAt(t, path);
    return { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`, opacity };
  });

export const kongFrames = () => frames((t) => ({ transform: `rotate(${kongAt(t).toFixed(2)}deg)` }));
