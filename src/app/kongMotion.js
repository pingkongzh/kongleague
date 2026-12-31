// Bewegung von Kong: Beim Öffnen klettert er, oder er trommelt und tanzt auf dem Dach. Danach hält er still, auf dem Dach nur kurz.
// Wer auf dem Handy Bewegungen reduziert hat, sieht nur das Endbild.
import { useEffect, useRef, useState } from 'react';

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

const DANCE_BEAT = 0.46;
const DANCE_BEATS = 15;
/** Danach hält er kurz still, bevor er wieder tanzt. */
export const DANCE_PAUSE = 12;
export const SHOW_SECONDS = DRUM_SECONDS + DANCE_BEATS * DANCE_BEAT;

/** Grundhaltung nach dem Trommeln, von hier beginnt und endet jeder Tanz. */
const STAND = { l: 0, r: 1, raiseL: 0, raiseR: 0, sway: 0, lean: 0, head: 0, spin: 1, squash: 0, jump: 0 };
const wave = (beats) => Math.sin(Math.PI * beats);
/** Bleibt auf den Schlägen stehen und wechselt schnell dazwischen, -1 bis 1. */
const snap = (beats) => Math.max(-1, Math.min(1, 2.2 * wave(beats)));

/** Die Moves in Schlägen: ab wann, und die Haltung b Schläge nach Beginn des Moves. */
const MOVES = [
  // Seitenschritt, abwechselnd ein Arm hoch
  [
    0,
    (b) => {
      const s = wave(b);
      const [up, down] = [Math.max(0, s), Math.max(0, -s)];
      return { l: down * 1.3, r: up * 1.3, raiseL: down * 95, raiseR: up * 95, sway: 7 * s, lean: 5 * s, head: 6 * s };
    },
  ],
  // Beide Arme hoch, zum Himmel pumpen
  [
    4,
    (b) => {
      const pump = Math.abs(wave(b));
      return {
        l: 1.35,
        r: 1.35,
        raiseL: 78 + 26 * pump,
        raiseR: 78 + 26 * pump,
        sway: 4 * wave(b),
        squash: 1 - pump,
        jump: 7 * pump,
      };
    },
  ],
  // Drehung
  [8, (b) => ({ l: 0, r: 0, spin: Math.cos(Math.PI * Math.min(2, b * 1.1)), jump: 5 * Math.abs(wave(b / 2)) })],
  // Disco: ein Arm zeigt schräg nach oben, die Hüfte geht auf die andere Seite
  [
    10,
    (b) => {
      const s = snap(b + 0.5);
      const [right, left] = [(1 + s) / 2, (1 - s) / 2];
      return {
        l: 1.5 * left,
        r: 1.5 * right,
        raiseL: 80 * left,
        raiseR: 80 * right,
        sway: -8 * s,
        lean: 9 * s,
        head: 5 * s,
      };
    },
  ],
  // Schlusssprung zurück in die Grundhaltung
  [14, (b) => ({ jump: 14 * Math.max(0, wave(b)), l: 1 - b, r: 1 })],
  [DANCE_BEATS, () => ({})],
];

/** Haltung im Tanz, t in Sekunden seit dem ersten Schlag. Zwischen zwei Moves gleitet er weich hinüber. */
export function danceAt(t) {
  const beats = Math.max(0, Math.min(DANCE_BEATS, t / DANCE_BEAT));
  const index = MOVES.findLastIndex(([start]) => beats >= start);
  const pose = ([start, move]) => ({ ...STAND, ...move(beats - start) });
  const to = pose(MOVES[index]);
  const from = index > 0 ? pose(MOVES[index - 1]) : STAND;
  const mix = index === MOVES.length - 1 ? 1 : ease(clamp((beats - MOVES[index][0]) / 0.5));
  return {
    floors: FLOORS,
    top: true,
    waves: 1 - (beats % 1) * 0.6,
    ...Object.fromEntries(Object.keys(STAND).map((k) => [k, from[k] + (to[k] - from[k]) * mix])),
  };
}

/** Der ganze Auftritt auf dem Dach: Sprung, Trommeln, Tanz. */
export const showAt = (t) => (t < DRUM_SECONDS ? drumAt(t) : danceAt(t - DRUM_SECONDS));

/**
 * Sekunden seit dem Öffnen, bis die Bewegung fertig ist.
 * repeat: { from, pause, ref }: nach pause Sekunden ab from wiederholen, solange ref im Bild ist.
 */
export function useMotionTime(seconds, repeat = null) {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [t, setT] = useState(reduced ? seconds : 0);
  const from = useRef(0);
  const done = t >= seconds;
  useEffect(() => {
    if (done) {
      if (!repeat || reduced) return undefined;
      const timer = setInterval(() => {
        const box = repeat.ref.current?.getBoundingClientRect();
        if (document.hidden || !box || box.bottom < 0 || box.top > window.innerHeight) return;
        from.current = repeat.from;
        setT(repeat.from);
      }, repeat.pause * 1000);
      return () => clearInterval(timer);
    }
    let frame;
    let start;
    const tick = (now) => {
      start ??= now;
      const elapsed = Math.min(seconds, from.current + (now - start) / 1000);
      setT(elapsed);
      if (elapsed < seconds) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seconds, done, reduced, repeat]);
  return t;
}
