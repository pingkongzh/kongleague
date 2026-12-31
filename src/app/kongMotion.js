// Bewegung von Kong: Beim Öffnen klettert oder trommelt er kurz, danach hält er still.
// Wer auf dem Handy Bewegungen reduziert hat, sieht nur das Endbild.
import { useEffect, useState } from 'react';

/** Stockwerke des Hochhauses, eines pro Tag. */
export const FLOORS = 11;

const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
const REST_STEP = 0.9;

/** Tief genug, dass Kong unter dem Bildrand ist. */
const BELOW = -12;
/** Immer gleich lang: Je näher der neue Monat, desto flinker klettert er. */
export const CLIMB_SECONDS = 3.5;
/** Fenster über seinen Beinen, die am letzten Tag nach und nach angehen: vier Reihen zu vier. */
export const LAST_WINDOWS = 16;
/**
 * Kong klettert von unten ins Bild bis zum Stand des Tages. days: Tage bis zum neuen Monat, t in Sekunden.
 * hours: Stunden bis zum neuen Monat. Am letzten Tag rückt er damit jede Stunde etwas vor, bis er übers Dach greift, und
 * über ihm geht Fenster um Fenster an (extra). Beim Start leuchten alle, und die Kuppe brennt fast (heat, 0 bis 1).
 */
export function climbAt(days, t, hours = 24) {
  const lastDay = days <= 0 ? 1 : days === 1 ? clamp(1 - hours / 24) : 0;
  const target = Math.max(0, FLOORS - Math.max(1, days)) + 3 * lastDay;
  const u = ease(clamp(t / CLIMB_SECONDS));
  // Erst wenn er fast oben ist
  const arrived = clamp((u - 0.7) / 0.3);
  const extra = Math.floor(LAST_WINDOWS * lastDay * arrived);
  const heat = lastDay ** 2 * arrived;
  return { floors: BELOW + (target - BELOW) * u, step: REST_STEP + Math.PI * 7 * (u - 1), extra, heat };
}

const BEAT = 0.17;
const BEATS = 8;
const LAND = 0.35;
const FIRST_ROLL = LAND + 0.25;
const SECOND_ROLL = FIRST_ROLL + BEATS * BEAT + 0.45;
export const DRUM_SECONDS = SECOND_ROLL + BEATS * BEAT;
/** Kong springt aufs Dach und trommelt zweimal kurz auf die Brust. l/r: 0 = Faust auf der Brust, 1 = Faust oben. */
export function drumAt(t) {
  const rest = { floors: FLOORS, top: true, l: 0, r: 1, jump: 0, squash: 0, waves: 1 };
  if (t >= DRUM_SECONDS) return rest;
  if (t < LAND) return { ...rest, l: 1, jump: 130 * (1 - (t / LAND) ** 2), waves: 0 };
  const squash = Math.sin(Math.PI * clamp((t - LAND) / 0.2));
  const start = [SECOND_ROLL, FIRST_ROLL].find((s) => t >= s && t < s + BEATS * BEAT);
  if (start === undefined) return { ...rest, l: t < FIRST_ROLL ? 1 - clamp((t - LAND) / 0.25) : 0, squash, waves: 0 };
  const beat = (t - start) / BEAT;
  const left = Math.abs(Math.sin((Math.PI * beat) / 2));
  return { ...rest, l: left, r: 1 - left, squash, waves: 1 - (beat % 1) * 0.8 };
}

/** Sekunden seit dem Öffnen, bis die Bewegung fertig ist. */
export function useMotionTime(seconds) {
  const [t, setT] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? seconds : 0));
  const done = t >= seconds;
  useEffect(() => {
    if (done) return undefined;
    let frame;
    let start;
    const tick = (now) => {
      start ??= now;
      const elapsed = Math.min(seconds, (now - start) / 1000);
      setT(elapsed);
      if (elapsed < seconds) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seconds, done]);
  return t;
}
