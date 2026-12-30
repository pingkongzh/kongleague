// Erste Animationen, Anzeigetafel am 1. des Monats und Countdown am 1. Januar.
import { STILL } from '../headerShow';
import { CREAM, ORANGE, HIDDEN, clamp, between, hop } from './basics';

const curve = (u, a, b, c, d) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
const ROLL_S = 0.9;

/** Wo der Ball rechts vom Schriftzug aufspringt. */
const bounceX = (g) => Math.max(g.spot.x, g.word.right + 9);

/** Aufspringen und zurück zum Monat rollen, `s` Sekunden nach dem ersten Aufprall. */
function rollBack(s, g) {
  const back = clamp(s / ROLL_S);
  const bounce = hop(s / 0.35, 7) + hop((s - 0.35) / 0.2, 2.5);
  // Vor dem Start der Liga gibt es keinen Platz für den Ball: Er verschwindet beim Rollen
  const opacity = g.running ? 1 : 1 - back;
  return { x: g.spot.x + (bounceX(g) - g.spot.x) * (1 - back) ** 2, y: g.spot.y - bounce, opacity };
}

/** Im Bogen von `from` über den Schriftzug fliegen, dann zurückrollen. */
function flyOver(t, start, duration, from, up, g) {
  const u = (t - start) / duration;
  if (u >= 1) return rollBack(t - start - duration, g);
  return {
    x: curve(u, from.x, from.x + 4, g.word.right + 34, bounceX(g)),
    y: curve(u, from.y, from.y - up, -13, g.spot.y),
    opacity: 1,
  };
}

const sparkleAt = (t, from, to) => (t > from && t < to ? Math.sin(((t - from) / (to - from)) * Math.PI) : 0);

// --- 1 Booty-Aufschlag ---------------------------------------------------------------------------------------

const HIT = 1.05; // Ball trifft auf den Hintern

// Zeit, Hinterteil: Drehung, x, y, Vorderteil: Drehung
const HIP_MOVES = [
  [0.1, 0, 0, 0, 0],
  [0.25, 6, 0, 0, 1],
  [0.4, -10, 2, 0, -2],
  [0.55, 6, 0, 0, 1],
  [0.7, -10, 2, 0, -2],
  [0.93, 9, -1, 1, 3],
  [1.07, -28, 2, -4, -9],
  [1.24, -24, 2, -3, -8],
  [1.45, 5, 0, 0, 1],
  [1.6, -3, 0, 0, 0],
  [1.75, 0, 0, 0, 0],
];

function bootyKong(t) {
  const next = HIP_MOVES.findIndex((m) => t < m[0]);
  let moves = [0, 0, 0, 0];
  if (next > 0) {
    const a = HIP_MOVES[next - 1];
    const b = HIP_MOVES[next];
    const u = between(t, a[0], b[0]);
    moves = a.slice(1).map((v, i) => v + (b[i + 1] - v) * u);
  }
  return {
    ...STILL,
    hipTurn: moves[0],
    hipX: moves[1],
    hipY: moves[2],
    frontTurn: moves[3],
    // Auge und Mund kommen und gehen zusammen
    face: Math.min(clamp((t - 1) / 0.12), clamp((2.95 - t) / 0.3)),
    wink: t > 1.75 && t < 2.25,
    sparkle: sparkleAt(t, 1.75, 2.35),
  };
}

const hipOf = (g) => ({ x: g.logo.x + 33.5, y: g.logo.y + 9 });

function dropOnHip(t, g) {
  const hip = hipOf(g);
  if (t < 0.7) return HIDDEN;
  return { x: hip.x, y: hip.y - 25 * (1 - ((t - 0.7) / (HIT - 0.7)) ** 2), opacity: 1 };
}

const booty = {
  length: 3,
  frame: (t, g) => ({ ball: t < HIT ? dropOnHip(t, g) : flyOver(t, HIT, 0.85, hipOf(g), 19, g), kong: bootyKong(t) }),
};

// --- Am 1. des Monats: Anzeigetafel -------------------------------------------------------------------------------

/** Buchstabe `i` der Monatszeile: alter oder neuer Text, Höhe (0–1) und ob er gerade hell ist. */
const flipAt = (t, i, start, step) => {
  const u = (t - start - i * step) / 0.3;
  return { next: u >= 0.5, height: u <= 0 || u >= 1 ? 1 : Math.abs(1 - 2 * u), bright: u > 0 && u < 1.6 };
};

const board = {
  length: 2.8,
  flips: true,
  frame: (t, g) => {
    let ball = HIDDEN;
    if (t >= 1.8) ball = rollBack(t - 1.8, g);
    else if (t >= 1.5) ball = { x: bounceX(g), y: -6 + (g.spot.y + 6) * ((t - 1.5) / 0.3) ** 2, opacity: 1 };
    return { ball, month: (i) => flipAt(t, i, 0.35, 0.07) };
  },
};

// --- Am 1. Januar: Silvester-Special ------------------------------------------------------------------------------

/** Alle Funken zur Zeit `t`: Strich von (x1, y1) nach (x2, y2). */
function sparksAt(t, list) {
  return list.flatMap((b) => {
    const u = (t - b.at) / 0.85;
    if (u <= 0 || u >= 1) return [];
    return Array.from({ length: b.count }, (_, i) => {
      const angle = b.turn + (i / b.count) * 2 * Math.PI;
      const reach = b.r * (i % 2 ? 0.62 : 1);
      const from = reach * (1 - (1 - u) ** 3);
      const to = from + Math.max(0.5, reach * 0.3 * (1 - u));
      const fall = b.y + 7 * u * u;
      return {
        x1: b.x + Math.cos(angle) * from,
        y1: fall + Math.sin(angle) * from,
        x2: b.x + Math.cos(angle) * to,
        y2: fall + Math.sin(angle) * to,
        color: b.mixed && i % 2 === 0 ? CREAM : ORANGE,
        opacity: u < 0.45 ? 1 : 1 - (u - 0.45) / 0.55,
      };
    });
  });
}

// --- Silvester 1: Countdown

const COUNT_FROM = 10;
const COUNT_START = 0.25;
const COUNT_STEP = 0.5;
const ZERO = COUNT_START + COUNT_FROM * COUNT_STEP;
const popIn = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);

const countdown = {
  length: ZERO + 2.25,
  flips: true,
  frame: (t, g) => {
    const { left, right } = g.word;
    const wide = g.end - right > 60;
    const counting = t > COUNT_START && t < ZERO;
    const n = Math.floor((t - COUNT_START) / COUNT_STEP);
    const u = ((t - COUNT_START) / COUNT_STEP) % 1;
    const count = counting
      ? { text: String(COUNT_FROM - n), scale: 0.5 + 0.5 * popIn(u / 0.4), opacity: u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1 }
      : { text: '', scale: 1, opacity: 0 };
    const grin = clamp((t - ZERO) / 0.14);
    const closing = between(t, ZERO + 1.85, ZERO + 1.97);
    const front = t > 0.2 && t < ZERO + 1.97;
    return {
      ball: { x: g.spot.x, y: g.spot.y, opacity: g.running ? clamp((t - ZERO - 1.55) / 0.3) : 0 },
      count,
      word:
        t < 0.25
          ? { opacity: 1 - clamp((t - 0.05) / 0.2), scale: 1 }
          : { opacity: t < ZERO ? 0 : 1, scale: t < ZERO ? 1 : 0.6 + 0.4 * popIn((t - ZERO) / 0.4) },
      // Während des Countdowns ist der Monat weg, danach springt er Buchstabe für Buchstabe herein
      month: (i) => {
        const since = t - ZERO - 0.05 - i * 0.05;
        const height = t < ZERO ? 1 - clamp((t - 0.05) / 0.2) : popIn(since / 0.3);
        return { next: true, height, bright: since > 0 && since < 0.48 };
      },
      kong: {
        ...STILL,
        sideWidth: t <= 0.2 ? 1 - 0.75 * between(t, 0.08, 0.2) : 0.25 + 0.75 * between(t, ZERO + 1.97, ZERO + 2.07),
        look: front && {
          width: (0.25 + 0.75 * between(t, 0.2, 0.34)) * (1 - 0.75 * closing),
          size: 1.08,
          dip: 0,
          grin,
        },
        hat: front ? 1 : 0,
        // Beim Zählen wippt er mit
        lift: (counting ? hop(u / 0.6, 1.8) : 0) + hop((t - ZERO) / 0.35, 6) + hop((t - ZERO - 0.35) / 0.3, 4),
        wink: front && t > ZERO + 0.85 && t < ZERO + 1.3,
        sparkle: sparkleAt(t, ZERO + 0.85, ZERO + 1.4),
      },
      sparks: sparksAt(t, [
        { at: ZERO, x: left + 62, y: 20, r: 40, count: 22, mixed: true, turn: 0.1 },
        { at: ZERO + 0.25, x: wide ? right + 45 : right + 12, y: 22, r: wide ? 25 : 15, count: 14, turn: 0 },
        { at: ZERO + 0.5, x: left + 14, y: 8, r: 16, count: 11, mixed: true, turn: 0.4 },
        { at: ZERO + 0.75, x: wide ? g.end - 16 : left + 100, y: wide ? 34 : 8, r: 16, count: 11, turn: 0.2 },
        { at: ZERO + 0.95, x: left + 80, y: 10, r: 18, count: 12, mixed: true, turn: 0.6 },
      ]),
    };
  },
};

export const FIRST = { booty, tafel: board, countdown };
