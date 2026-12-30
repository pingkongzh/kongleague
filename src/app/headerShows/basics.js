// Farben, Masse, Hilfen und die ersten Animationen, bei denen Kong von vorne zu sehen ist.
import { STILL } from '../headerShow';

const CREAM = '#F4ECC2';
const ORANGE = '#DE754B';
const DARK = '#060708';
const HIDDEN = { x: 0, y: 0, opacity: 0 };
const U = 0.36; // Logo-Einheit in Pixeln
const FOOT = 28.4; // Grundlinie der Buchstaben
const TOP = 17.2; // Oberkante der Buchstaben

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (u) => (1 - Math.cos(Math.PI * clamp(u))) / 2;
const between = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, u) => a + (b - a) * u;
const hop = (u, height) => (u > 0 && u < 1 ? 4 * height * u * (1 - u) : 0);
const pulse = (t, at, len) => (t > at && t < at + len ? Math.sin(((t - at) / len) * Math.PI) : 0);
/** Federt nach einem Schlag bei `at` aus. */
const spring = (t, at, speed = 26, calm = 7) => (t < at ? 0 : Math.exp(-calm * (t - at)) * Math.sin(speed * (t - at)));

/** Der Ball fällt neben dem Monat herunter und springt aus. `at`: erster Aufprall. */
function dropBall(t, at, g, from = -8) {
  if (!g.running || t < at - 0.3) return HIDDEN;
  const s = t - at;
  if (s < 0) return { x: g.spot.x, y: from + (g.spot.y - from) * (1 + s / 0.3) ** 2, opacity: 1 };
  return { x: g.spot.x, y: g.spot.y - hop(s / 0.32, 7) - hop((s - 0.32) / 0.2, 2.5), opacity: 1 };
}

/** Der Ball fällt rechts vom Schriftzug herunter und rollt zum Monat. `at`: erster Aufprall. */
function rollIn(t, at, g) {
  if (!g.running || t < at - 0.3) return HIDDEN;
  const x = Math.max(g.spot.x, g.word.right + 9);
  const s = t - at;
  if (s < 0) return { x, y: -6 + (g.spot.y + 6) * (1 + s / 0.3) ** 2, opacity: 1 };
  return {
    x: g.spot.x + (x - g.spot.x) * (1 - clamp(s / 0.9)) ** 2,
    y: g.spot.y - hop(s / 0.35, 7) - hop((s - 0.35) / 0.2, 2.5),
    opacity: 1,
  };
}

const appear = (opacity, g) => ({ x: g.spot.x, y: g.spot.y, opacity: g.running ? opacity : 0 });

/** Kong dreht den Kopf nach vorne und am Schluss zurück. */
function lookAt(t, from, to, more = {}) {
  const closing = between(t, to - 0.12, to);
  const front = t > from && t < to;
  return {
    ...STILL,
    sideWidth: t <= from ? 1 - 0.75 * between(t, from - 0.12, from) : 0.25 + 0.75 * between(t, to, to + 0.1),
    look: front && {
      width: (0.25 + 0.75 * between(t, from, from + 0.14)) * (1 - 0.75 * closing),
      size: 1.1,
      dip: 0,
      grin: 0,
      ...more,
    },
  };
}
const winkAt = (t, at) => ({ wink: t > at && t < at + 0.45, sparkle: pulse(t, at, 0.55) });

// --- Kong hüpft über die Buchstaben

const STEP = 0.14;
const FIRST = 0.62; // steht auf dem K
const LASTSTEP = FIRST + 9 * STEP; // steht auf dem letzten E
const OFF = 2.75;
const HOME = 3.2;

function climbKong(t, g) {
  const s = 0.45; // so passt er zwischen Schriftzug und oberen Rand
  const home = g.logo.x + 18; // Mitte von Kong
  const spot = (i) => ({ x: g.chars[i] - home, y: TOP - (g.logo.y + 34.2) });
  const face = { face: 1 };
  if (t < 0.3)
    return {
      ...STILL,
      ...face,
      face: clamp(t / 0.12),
      move: { x: 0, y: 0, s: 1, sy: 1 - 0.2 * between(t, 0.1, 0.28) },
    };
  if (t < FIRST) {
    const u = (t - 0.3) / (FIRST - 0.3);
    const to = spot(0);
    return {
      ...STILL,
      ...face,
      move: { x: to.x * u, y: to.y * u - hop(u, 5), s: mix(1, s, ease(u)), flip: u > 0.25 ? -1 : 1 },
    };
  }
  if (t < LASTSTEP) {
    const k = (t - FIRST) / STEP;
    const i = Math.min(8, Math.floor(k));
    const u = k - i;
    const [a, b] = [spot(i), spot(i + 1)];
    return {
      ...STILL,
      ...face,
      move: { x: mix(a.x, b.x, u), y: a.y - hop(u, 3) + 1.5 * (1 - u) ** 4, s, flip: -1, sy: u < 0.25 ? 0.88 : 1.04 },
    };
  }
  if (t < OFF) {
    const to = spot(9);
    const c = t - LASTSTEP;
    const jump = hop((c - 0.12) / 0.24, 3) + hop((c - 0.36) / 0.24, 3);
    return {
      ...lookAt(t, LASTSTEP + 0.02, OFF + 1, { grin: clamp(c / 0.1), size: 1.12 }),
      move: { x: to.x, y: to.y - jump, s, sy: t > OFF - 0.12 ? 0.8 : 1 },
    };
  }
  if (t < HOME) {
    const out = (t - OFF) / 0.25;
    if (out < 1) {
      const from = spot(9);
      return { ...STILL, ...face, move: { x: mix(from.x, 60, out), y: from.y - 52 * ease(out), s } };
    }
    const u = clamp((t - HOME + 0.2) / 0.2);
    return { ...STILL, ...face, move: { x: 0, y: -60 * (1 - u * u), s: 1, sy: 1.06 } };
  }
  return {
    ...STILL,
    face: clamp((3.95 - t) / 0.2),
    move: { x: 0, y: 0, s: 1, sy: 1 - 0.3 * Math.max(0, 1 - (t - HOME) / 0.18) },
  };
}

const klettern = {
  length: 4.1,
  frame: (t, g) => ({
    ball: rollIn(t, HOME + 0.1, g),
    kong: climbKong(t, g),
    chars: (i) => {
      const hit = FIRST + i * STEP;
      const cheer = i === 9 ? spring(t, LASTSTEP + 0.36) + spring(t, LASTSTEP + 0.6) : 0;
      const sink = (t > hit && t < hit + 0.6 ? Math.exp(-9 * (t - hit)) * Math.cos(22 * (t - hit)) : 0) + cheer * 0.6;
      const shock = hop((t - HOME - i * 0.035) / 0.24, 4);
      return { move: `translateY(${-shock}px) scale(${1 + 0.12 * sink}, ${1 - 0.3 * sink})` };
    },
  }),
};

// --- Der Flieger bringt den Schriftzug

const PLANE_IN = 0.25;
const PLANE_OUT = 2.5;
const ROPE = 25;

function planeArt(x, y, tilt, t, loose) {
  const blade = 5.5 * Math.abs(Math.cos(t * 45)) + 0.8;
  return `<g transform="translate(${x} ${y}) rotate(${tilt})">
    <path d="M10 -1.500 Q${loose ? 15 : 18} ${loose ? 3 : -1} ${loose ? 17 : ROPE - 5} ${loose ? 7 : 1}" fill="none" stroke="#8E95A2" stroke-width="1"/>
    <path d="M7 -2 L12.500 -8 L14 -8 L12.500 0.500Z" fill="${ORANGE}"/>
    <path d="M-10 -1 Q-9 -4.500 -4 -4.500 L4 -4 L13 -2.500 L12.500 0.500 L2 4 L-6 4 Q-10 3 -10 -1Z" fill="${CREAM}"/>
    <path d="M-4.500 -4.500 Q-3 -7.500 0 -7 L2.500 -4.200Z" fill="#8E95A2"/>
    <path d="M-4 0.200 L4.500 0.200 L8 3.400 L0 3.400Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.800"/>
    <ellipse cx="-11.200" cy="-0.500" rx="0.900" ry="${blade}" fill="#C6CAD1"/>
  </g>`;
}

const flieger = {
  length: 3.8,
  frame: (t, g) => {
    const from = g.end + 16;
    const to = -45;
    const u = clamp((t - PLANE_IN) / (PLANE_OUT - PLANE_IN));
    const planeX = (v) => from + (to - from) * v;
    const x = planeX(u);
    const stop = g.chars[0] - ROPE; // hier löst sich das Seil
    const free = PLANE_IN + ((stop - from) / (to - from)) * (PLANE_OUT - PLANE_IN);
    const rise = clamp((stop + 30 - x) / 52);
    const y = 23 + Math.sin(t * 7) * 1.3 * (1 - rise) - 30 * rise ** 1.15;
    const shift = Math.max(0, x - stop);
    const wave = (i) =>
      t < free ? Math.sin(t * 13 - i * 0.75) * 2.6 : 2.6 * Math.exp(-6 * (t - free)) * Math.sin(t * 13 - i * 0.75);
    // Der Ball fällt ab, sobald der Flieger über dem Monat ist
    const drop = PLANE_IN + ((g.spot.x - from) / (to - from)) * (PLANE_OUT - PLANE_IN) + 0.3;
    const near = clamp(1 - Math.abs(x - 28) / 45);
    const visible = clamp((g.end - 4 - x) / 14);
    const plane = { x, y, tilt: rise > 0 ? 20 * Math.min(1, rise * 2) : 0, from, to };
    return {
      plane,
      ball: dropBall(t, drop, g, 24),
      kong: {
        ...lookAt(t, PLANE_IN + 0.2, 3.6, { dip: 10 * ease(near), grin: clamp((t - free - 0.35) / 0.14) }),
        ...winkAt(t, 2.75),
      },
      chars: (i) => {
        if (t < PLANE_IN) return { opacity: 1 - clamp(t / 0.2) };
        const at = g.chars[i] + shift;
        return {
          move: `translate(${shift}px, ${wave(i)}px) rotate(${wave(i + 1.5) * 3}deg)`,
          opacity: clamp((g.end - 6 - at) / 10),
        };
      },
      art:
        u > 0 && u < 1
          ? {
              front: `<g opacity="${visible}">${planeArt(x, y, rise > 0 ? 20 * Math.min(1, rise * 2) : 0, t, t > free)}</g>`,
            }
          : null,
    };
  },
};

// --- Kong trommelt

const DRUM = 0.55;
const BEAT = 0.24;
const FINAL = 2.45;
const HITS = Array.from({ length: 7 }, (_, k) => DRUM + k * BEAT);

/** Wie nah die Faust an der Brust ist: 1 = Schlag. */
const fistAt = (t, side) => {
  const last = clamp((t - FINAL + 0.35) / 0.12);
  const regular = HITS.reduce((m, hit, k) => (k % 2 === side ? Math.max(m, 1 - Math.abs(t - hit) / 0.17) : m), 0);
  const slam = t < FINAL ? clamp((t - FINAL + 0.12) / 0.12) : 1;
  return last > 0 ? slam : ease(regular);
};

function drumArt(t, g, visible) {
  const raise = between(t, FINAL - 0.4, FINAL - 0.2) * (1 - between(t, FINAL - 0.12, FINAL));
  const arm = (side) => {
    const f = fistAt(t, side);
    const m = side ? -1 : 1; // rechts spiegelt links
    const p = (x, y) => `${48 + m * x} ${y}`;
    const fist = [mix(mix(39, 11, f), 46, raise), mix(mix(58, 64, f), 6, raise)];
    const elbow = [mix(mix(48, 40, f), 47, raise), mix(80, 38, raise)];
    const d = `M${p(24, 52)} L${p(...elbow)} L${p(...fist)}`;
    return `<path d="${d}" stroke="${DARK}" stroke-width="18"/><path d="${d}" stroke="${CREAM}" stroke-width="12"/>
      <circle cx="${48 + m * fist[0]}" cy="${fist[1]}" r="8" fill="${CREAM}" stroke="${DARK}" stroke-width="2.500"/>`;
  };
  const near = [...HITS, FINAL].findLast((hit) => t >= hit);
  const s = near ? (t - near) / 0.2 : 1;
  const big = near === FINAL ? 1.7 : 1;
  const rays =
    s < 1
      ? [-150, -168, 168, -30, -12, 12]
          .map((deg) => {
            const a = (deg * Math.PI) / 180;
            const at = (d) => `${48 + Math.cos(a) * d} ${56 + Math.sin(a) * d}`;
            return `<path d="M${at(56 + 10 * s)} L${at(56 + 10 * s + 11 * big * (1 - s))}" stroke="${ORANGE}" stroke-width="5"/>`;
          })
          .join('')
      : '';
  const wrap = (inner) =>
    `<g opacity="${visible}" transform="translate(${g.logo.x} ${g.logo.y}) scale(${U})" fill="none" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
  return {
    back: wrap(
      `<path d="M28 41 L68 41 L80 54 L67 80 L74 97 L54 97 L48 86 L42 97 L22 97 L29 80 L16 54Z" fill="${CREAM}"/>`,
    ),
    front: wrap(rays + arm(0) + arm(1)),
  };
}

const trommeln = {
  length: 4,
  frame: (t, g) => {
    const up = t > 0.3 && t < 3.3;
    const all = [...HITS, FINAL];
    const bob = all.reduce((sum, hit) => sum + pulse(t, hit, 0.16), 0);
    const kong = lookAt(t, 0.2, 3.42, {
      x: up ? 25 : 0,
      dip: up ? 2 * bob - 2 : 0,
      grin: clamp((t - 0.45) / 0.14),
      size: 1,
    });
    return {
      ball: rollIn(t, FINAL + 0.4, g),
      kong: { ...kong, upright: up, ...winkAt(t, 2.75) },
      chars: (i) => {
        const beat = HITS.reduce((y, hit, k) => y + (i % 2 === k % 2 ? hop((t - hit) / 0.22, 4.5) : 0), 0);
        const last = hop((t - FINAL - Math.abs(i - 0) * 0.02) / 0.42, 11);
        const turn = last ? Math.sin(((t - FINAL - i * 0.02) / 0.42) * Math.PI * 2) * (i % 2 ? 14 : -14) : 0;
        return { move: `translateY(${-beat - last}px) rotate(${turn}deg)` };
      },
      art: up ? drumArt(t, g, 1) : null,
    };
  },
};

// --- Bananenschale

const BITES = [0.75, 1.05, 1.35];
const THROW = 1.65;
const LAND = 2.2;
const SLIP = 2.3;
const FALLEN = 2.7;
const BACK = 3.25;

const PEEL = `<g stroke="${DARK}" stroke-width="0.700" fill="${ORANGE}">
  <path d="M0 -5 Q-6 -4.500 -8 0.500 Q-4 -1.500 -1 -1Z"/><path d="M0 -5 Q6 -4.500 8 0.500 Q4 -1.500 1 -1Z"/>
  <path d="M-1.600 -5 Q-2.500 -1 0 1.500 Q2.500 -1 1.600 -5Z"/><path d="M-1.300 -4.500 L-0.800 -7.500 L0.800 -7.500 L1.300 -4.500Z" fill="${CREAM}"/></g>`;

const banane = {
  length: 4.1,
  frame: (t, g) => {
    const hand = { x: g.logo.x + 15, y: g.logo.y + 20 };
    const target = { x: g.chars[9], y: FOOT };
    const eaten = BITES.filter((b) => t >= b).length;
    const chew = t > BITES[0] && t < THROW ? Math.abs(Math.sin((t - BITES[0]) * 16)) : 0;
    const show = clamp((t - 0.35) / 0.15);
    let front = '';
    if (show && t < THROW) {
      const len = 8.5 - eaten * 2.7;
      const push = Math.max(...BITES.map((b) => pulse(t, b - 0.12, 0.2)));
      const windup = between(t, THROW - 0.2, THROW - 0.05);
      front = `<g transform="translate(${hand.x + 2 - 2.5 * push + 3 * windup} ${hand.y + 12 * (1 - show) - 1.5 * push}) rotate(${-24 + 40 * windup}) scale(1.150)">
        <path d="M-2.100 0 L-2.100 ${-len} Q0 ${-len - (eaten ? -1.4 : 2.6)} 2.100 ${-len} L2.100 0Z" fill="${CREAM}" stroke="${DARK}" stroke-width="0.700"/>
        <path d="M-2.700 7 Q0 10 2.700 7 L3 -1 L7 2.500 Q6.500 -3 2.500 -4 L0 -1.500 L-2.500 -4 Q-6.500 -3 -7 2.500 L-3 -1Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.700" stroke-linejoin="round"/></g>`;
    } else if (t >= THROW && t < LAND) {
      const u = (t - THROW) / (LAND - THROW);
      front = `<g transform="translate(${mix(hand.x, target.x, u)} ${mix(hand.y, target.y, u) - hop(u, 24)}) rotate(${u * 720})">${PEEL}</g>`;
    } else if (t >= LAND) {
      // Die Schale rutscht mit weg und verschwindet
      const u = clamp((t - SLIP) / 0.35);
      front = `<g opacity="${1 - clamp((t - SLIP - 0.15) / 0.25)}" transform="translate(${target.x - 26 * ease(u)} ${target.y}) scale(1 ${1 - 0.25 * pulse(t, LAND, 0.15)})">${PEEL}</g>`;
    }
    const crumbs = BITES.flatMap((b) =>
      t > b && t < b + 0.35
        ? [-1, 0.3, 1.2].map((v, i) => {
            const s = t - b;
            const x = hand.x - 3 + v * 26 * s;
            const y = hand.y - 9 - 18 * s + 120 * s * s - i;
            return {
              x1: x,
              y1: y,
              x2: x + 0.1,
              y2: y + 0.1,
              color: CREAM,
              width: 1.6,
              front: true,
              opacity: 1 - s / 0.35,
            };
          })
        : [],
    );
    const laugh = t > FALLEN && t < 3.4 ? Math.abs(Math.sin((t - FALLEN) * 14)) : 0;
    return {
      ball: appear(clamp((t - 3.55) / 0.25), g),
      kong: {
        ...lookAt(t, 0.2, 3.9, { dip: chew * 1.8 + laugh * 2, grin: Math.max(clamp((t - FALLEN) / 0.14), chew * 0.4) }),
        ...(t > 3.3 ? winkAt(t, 3.35) : {}),
      },
      chars: (i) => {
        if (i === 9) {
          const fall = clamp((t - SLIP) / (FALLEN - SLIP));
          const back = clamp((t - BACK) / 0.35);
          const lie = ease(fall) * (1 - ease(back));
          const y = hop(fall, 12) + hop((t - FALLEN) / 0.18, 2.5) + hop(back, 9);
          return { move: `translate(${8 * lie}px, ${-y - 2.5 * lie}px) rotate(${-90 * lie}deg)` };
        }
        // Die anderen schauen hinüber
        const lean = between(t, FALLEN, FALLEN + 0.2) * (1 - between(t, BACK, BACK + 0.25));
        const bump = hop((t - FALLEN - (8 - i) * 0.02) / 0.2, 2);
        return { move: `translateY(${-bump}px) rotate(${lean * (3 + i)}deg)` };
      },
      sparks: crumbs,
      art: { front },
    };
  },
};

// --- Licht aus

const OUT = 0.35;
const ON = 2.85;

function lightAt(t) {
  if (t < OUT) return 1;
  if (t < OUT + 0.05) return 0.35;
  if (t < OUT + 0.1) return 0.8;
  if (t < ON) return 0;
  if (t < ON + 0.06) return 0.9;
  if (t < ON + 0.13) return 0.1;
  return 1;
}

const licht = {
  length: 4.2,
  frame: (t, g) => {
    const light = lightAt(t);
    const pair = (x, y, r, gap, open, color) =>
      `<g fill="${color}"><ellipse cx="${x - gap}" cy="${y}" rx="${r}" ry="${r * 1.2 * open}"/><ellipse cx="${x + gap}" cy="${y}" rx="${r}" ry="${r * 1.2 * open}"/></g>`;
    const blink = (at) => 1 - pulse(t, at, 0.14);
    let front = '';
    if (light < 0.2 && t > 0.5) {
      const open = clamp((t - 0.62) / 0.1) * blink(0.95) * blink(2.2);
      // Kong schaut den Augen nach, dann schauen alle zu ihm
      const gaze = 2.2 * between(t, 1.15, 1.3) - 2.2 * between(t, 2.45, 2.55);
      const wide = 1 + 0.35 * between(t, 2.45, 2.55);
      const down = 0.6 * Math.sin(t * 2);
      front = pair(g.logo.x + 23 * U + gaze, g.logo.y + 18.5 * U + down, 1.7 * wide, 2.7, open, ORANGE);
      const order = [3, 7, 1, 9, 5, 0, 8, 4, 2, 6];
      front += order
        .map((k, i) => {
          const o = clamp((t - 1.25 - k * 0.075) / 0.08) * blink(2.2) * blink(1.9 + ((i * 7) % 5) * 0.04);
          const turn = -1.3 * between(t, 2.4, 2.5);
          return o > 0 ? pair(g.chars[i] + turn, 22 + (i % 3) - 1, 1.15, 2.1, o, CREAM) : '';
        })
        .join('');
    }
    const caught = t > ON + 0.13;
    return {
      ball: appear(t < ON ? 0 : light, g),
      kong: {
        ...lookAt(t, OUT + 0.05, 4, { grin: caught ? clamp((t - ON - 0.3) / 0.14) : 0 }),
        lift: hop((t - ON - 0.02) / 0.22, 4),
        ...winkAt(t, 3.35),
      },
      // Beim Licht erschrecken sie kurz und stehen dann still
      chars: (i) => ({
        opacity: light,
        move: `translateY(${-hop((t - ON - 0.02) / 0.22, 3 + (i % 3))}px) rotate(${(i % 2 ? 7 : -7) * Math.max(0, 1 - (t - ON) / 0.3) * (t > ON ? 1 : 0)}deg)`,
      }),
      dim: light,
      art: { front },
    };
  },
};

export const NEW = { klettern, flieger, trommeln, banane, licht };
export {
  CREAM,
  ORANGE,
  DARK,
  HIDDEN,
  U,
  FOOT,
  TOP,
  planeArt,
  clamp,
  ease,
  between,
  mix,
  hop,
  pulse,
  spring,
  rollIn,
  appear,
  lookAt,
  winkAt,
};
