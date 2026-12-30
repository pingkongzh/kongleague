// Aufrecht stehender Kong und weitere Animationen.
import { STILL } from '../headerShow';
import {
  CREAM,
  ORANGE,
  DARK,
  HIDDEN,
  U,
  clamp,
  ease,
  between,
  mix,
  hop,
  spring,
  rollIn,
  lookAt,
  winkAt,
} from './basics';

const GREY = '#8E95A2';
const BASE = 34.2; // Kongs Füsse im Logo, in Pixeln
const move = (x = 0, y = 0, r = 0, sx = 1, sy = 1) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sx}, ${sy})`;
const noise = (i, k) => Math.abs((Math.sin((i + 1) * k) * 43758.5453) % 1);
const dot = (x, y, r, color, opacity = 1) =>
  `<circle cx="${x}" cy="${y}" r="${Math.max(0, r)}" fill="${color}" opacity="${opacity}"/>`;

/**
 * Kong aufrecht mit zwei Armen. `left`/`right`: Faust [x, y], x gemessen von der Körpermitte nach aussen (Logo-Einheiten).
 * `at`: Verschiebung in Pixeln, `s`: Grösse.
 */
function upright(g, { left, right, at = { x: 0, y: 0 }, s = 1, sway = 0, look = {}, wink = {}, over = '' }) {
  const wrap = (inner) =>
    `<g transform="translate(${g.logo.x + at.x + 18} ${g.logo.y + at.y + BASE}) rotate(${sway}) scale(${s}) translate(-18 ${-BASE}) scale(${U})" fill="none" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
  const arm = ([x, y], m) => {
    const elbow = [mix(24, x, 0.5) + 11, mix(52, y, 0.5) + 4];
    const d = `M${48 + m * 24} 52 L${48 + m * elbow[0]} ${elbow[1]} L${48 + m * x} ${y}`;
    return `<path d="${d}" stroke="${DARK}" stroke-width="18"/><path d="${d}" stroke="${CREAM}" stroke-width="12"/><circle cx="${48 + m * x}" cy="${y}" r="8" fill="${CREAM}" stroke="${DARK}" stroke-width="2.500"/>`;
  };
  return {
    kong: {
      ...STILL,
      upright: true,
      look: { width: 1, size: 1, dip: -1, grin: 1, x: 25 + sway * 1.2, ...look },
      move: { x: at.x, y: at.y, s },
      ...wink,
    },
    back: wrap(
      `<path d="M28 41 L68 41 L80 54 L67 80 L74 97 L54 97 L48 86 L42 97 L22 97 L29 80 L16 54Z" fill="${CREAM}"/>`,
    ),
    front: wrap(arm(left, -1) + arm(right, 1) + over),
  };
}

// --- 11 Domino

const PUSH = 0.55;
const domino = {
  length: 3.9,
  frame: (t, g) => {
    const lean = between(t, 0.38, PUSH) * (1 - between(t, 0.8, 1));
    const flip = t > 0.2 && t < 1.05 ? -1 : 1;
    const kong =
      t < 1.1
        ? { ...STILL, face: 1, tilt: -9 * lean, move: { x: 7 * lean, y: 0, s: 1, flip } }
        : { ...lookAt(t, 1.2, 3.7, { grin: clamp((t - 1.9) / 0.14) }), ...winkAt(t, 3.1) };
    return {
      ball: rollIn(t, 2.8, g),
      kong,
      chars: (i) => {
        const at = PUSH + i * 0.1;
        const down = clamp((t - at) / 0.26) ** 2;
        const up = 2.35 + (9 - i) * 0.07;
        const back = t < up ? 1 : 1 - ease((t - up) / 0.28);
        const flat = (i === 9 ? 90 : 64) * down * back;
        const wobble = 9 * spring(t, up + 0.28, 24, 8) - 5 * spring(t, at + 0.26, 30, 12);
        return { move: move((4 * flat) / 64, (1.5 * flat) / 64, flat + wobble) };
      },
    };
  },
};

// --- 12 Ufo

const ufoArt = (x, y, tilt, beam) => `<g transform="translate(${x} ${y})">
  ${beam > 0 ? `<path d="M-7 3 L7 3 L${7 + 13 * beam} ${3 + 40 * beam} L${-7 - 13 * beam} ${3 + 40 * beam}Z" fill="${CREAM}" opacity="0.220"/>` : ''}
  <g transform="rotate(${tilt})"><path d="M-7 -1 Q-6 -8 0 -8 Q6 -8 7 -1Z" fill="${GREY}"/><ellipse cx="0" cy="1" rx="16" ry="4.400" fill="${ORANGE}"/>
  <ellipse cx="0" cy="-0.600" rx="11" ry="2" fill="#B4532E"/>${[-10, -3.4, 3.4, 10].map((v) => dot(v, 2, 1.1, CREAM)).join('')}</g></g>`;

const ufo = {
  length: 4.4,
  frame: (t, g) => {
    const home = g.logo.x + 18;
    const far = g.end + 40;
    const spotX = g.spot.x;
    let x;
    if (t < 0.75) x = mix(far, home, ease((t - 0.1) / 0.65));
    else if (t < 2.75) x = home;
    else x = mix(home, far + 30, clamp((t - 2.75) / 0.85) ** 1.5);
    const shake = t > 1.55 && t < 2.35 ? Math.sin(t * 55) * 2.2 : 0;
    const beam = Math.max(
      between(t, 0.75, 0.9) * (1 - between(t, 1.45, 1.55)),
      between(t, 2.3, 2.38) * (1 - between(t, 2.62, 2.75)),
    );
    const up = between(t, 0.95, 1.45);
    const down = clamp((t - 2.35) / 0.25) ** 2;
    const inside = t > 1.45 && t < 2.35;
    const s = t < 2 ? 1 - 0.85 * up : 0.15 + 0.85 * down;
    const landed = t > 2.6;
    const dropAt = 2.75 + 0.85 * ((spotX - home) / (far + 30 - home)) ** (1 / 1.5) + 0.25;
    const kong =
      t < 3
        ? {
            ...STILL,
            face: 1,
            move: {
              x: 0,
              y: t < 2 ? -30 * up : -30 * (1 - down),
              s,
              sy: landed ? 1 - 0.25 * Math.max(0, 1 - (t - 2.6) / 0.2) : 1,
            },
          }
        : { ...lookAt(t, 3.1, 4.2, { grin: clamp((t - 3.35) / 0.14) }), ...winkAt(t, 3.55) };
    const s2 = t - dropAt;
    const ball =
      !g.running || s2 < -0.22
        ? HIDDEN
        : s2 < 0
          ? { x: spotX, y: 12 + (g.spot.y - 12) * (1 + s2 / 0.22) ** 2, opacity: 1 }
          : { x: spotX, y: g.spot.y - hop(s2 / 0.3, 6) - hop((s2 - 0.3) / 0.2, 2), opacity: 1 };
    const visible = clamp((g.end - 2 - x) / 14);
    return {
      ball,
      kong,
      kongDim: inside ? 0 : 1,
      chars: (i) => ({ move: move(0, -hop((t - 2.6 - i * 0.03) / 0.24, 3.5)) }),
      art: {
        front: `<g opacity="${visible}">${ufoArt(x + shake, 9 + Math.sin(t * 6) * 0.8 + Math.abs(shake) * 0.4, t < 0.75 || t > 2.75 ? (t < 1 ? -10 : 12) * (t < 1 ? 1 - between(t, 0.5, 0.75) : 1) : shake * 3, beam)}</g>`,
      },
    };
  },
};

// --- 13 Kaugummi

const POP = 2.35;
const kaugummi = {
  length: 4,
  frame: (t, g) => {
    const size = t < POP ? 1.2 + 11 * between(t, 0.55, 1.6) + 0.5 * Math.sin(t * 9) * clamp(t - 1.2) : 0;
    const rise = t < POP ? 21 * between(t, 1.35, 2.2) : 0;
    const drop = t >= POP ? 21 * (1 - clamp((t - POP - 0.12) / 0.2) ** 2) : 0;
    const land = POP + 0.32;
    const y = -(rise + drop);
    const mouth = { x: g.logo.x + 8.3, y: g.logo.y + 12 + y };
    const chew = t < 0.6 ? Math.abs(Math.sin(t * 14)) * 1.6 : 0;
    const swing = rise > 2 ? Math.sin(t * 6) * 5 : 0;
    const rag = t >= POP && t < POP + 0.3 ? (t - POP) / 0.3 : null;
    const bits =
      rag === null
        ? []
        : Array.from({ length: 11 }, (_, i) => {
            const a = (i / 11) * Math.PI * 2;
            const [p, q] = [8 + 11 * rag, 8 + 11 * rag + 5 * (1 - rag)];
            return {
              x1: mouth.x + Math.cos(a) * p,
              y1: mouth.y + Math.sin(a) * p,
              x2: mouth.x + Math.cos(a) * q,
              y2: mouth.y + Math.sin(a) * q,
              color: ORANGE,
              width: 2.4,
              front: true,
              opacity: 1 - rag * 0.6,
            };
          });
    const feet = Math.sin(t * 16) * 4 * (rise > 3 ? 1 : 0);
    return {
      ball: rollIn(t, land + 0.25, g),
      kong: {
        ...lookAt(t, 0.15, 3.8, { dip: chew, grin: t > land + 0.2 ? clamp((t - land - 0.2) / 0.14) : 0 }),
        tilt: swing,
        hipTurn: feet,
        move: { x: 0, y, s: 1, sy: t > land ? 1 - 0.28 * Math.max(0, 1 - (t - land) / 0.2) : 1 },
        ...winkAt(t, 3.2),
      },
      chars: (i) => ({ move: move(0, -hop((t - land - i * 0.03) / 0.26, 5)) }),
      sparks: bits,
      art: {
        front:
          t > 0.55 && t < POP
            ? `${dot(mouth.x + swing * 0.5, mouth.y + size * 0.25, size, ORANGE)}<path d="M${mouth.x + swing * 0.5 - size * 0.55} ${mouth.y - size * 0.1} Q${mouth.x + swing * 0.5 - size * 0.45} ${mouth.y - size * 0.45} ${mouth.x + swing * 0.5 - size * 0.1} ${mouth.y - size * 0.5}" fill="none" stroke="${CREAM}" stroke-width="${size * 0.14}" stroke-linecap="round"/>`
            : '',
      },
    };
  },
};

// --- 14 Hütchenspiel

// Platz jedes Buchstabens nach jedem Tausch, am Schluss wieder sortiert
const ORDERS = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [2, 4, 0, 5, 1, 3, 8, 9, 6, 7],
  [5, 7, 3, 1, 6, 0, 9, 4, 2, 8],
  [8, 3, 6, 9, 0, 7, 1, 2, 5, 4],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
];
const MIX = 1.05;
const SWAP = 0.36;
const salat = {
  length: 4.2,
  frame: (t, g) => {
    const k = clamp((t - MIX) / (SWAP * 4)) * 4;
    const n = Math.min(3, Math.floor(k));
    const u = ease(k - n);
    const done = MIX + 4 * SWAP;
    const lift = hop((t - 0.2) / 0.75, 9) + hop((t - done - 0.15) / 0.9, 10);
    const oy = 28;
    let ball = HIDDEN;
    if (t < 0.95) {
      // Der Ball rollt unter das O
      const v = clamp((t - 0.1) / 0.5);
      ball = {
        x: mix(g.word.right + 14, g.chars[1], ease(v)),
        y: mix(g.spot.y, oy - 3.5, ease(v)),
        opacity: t > 0.1 && t < 0.86 ? 1 : 0,
      };
    } else if (t > done + 0.3 && g.running) {
      const v = clamp((t - done - 0.55) / 0.75);
      ball = { x: mix(g.chars[1], g.spot.x, ease(v)), y: mix(oy - 3.5, g.spot.y, ease(v)) - hop(v, 3), opacity: 1 };
    }
    return {
      ball,
      kong: {
        ...lookAt(t, 0.2, 4, {
          grin: clamp((t - done - 0.5) / 0.14),
          x: 1.6 * Math.sin(t * 9) * (t > MIX && t < done ? 1 : 0),
        }),
        ...winkAt(t, 3.3),
      },
      chars: (i) => {
        const [a, b] = [ORDERS[n][i], ORDERS[n + 1][i]];
        const way = b - a;
        const x = mix(g.chars[a], g.chars[b], u) - g.chars[i];
        const y = k < 4 ? -Math.sign(way) * Math.sin(u * Math.PI) * (way > 0 ? 9 : 6) : 0;
        return { move: move(x, y - (i === 1 ? lift : 0)), color: i === 1 && t > 0.2 && t < MIX ? ORANGE : '' };
      },
    };
  },
};

// --- 15 Gewichtheben

const stemmen = {
  length: 4.4,
  frame: (t, g) => {
    const mid = (g.word.left + g.word.right) / 2 - (g.logo.x + 18);
    const s = 0.86;
    const run = between(t, 0.25, 0.75);
    const home = between(t, 3.3, 3.8);
    const x = mid * run * (1 - home);
    const hoist = between(t, 1.05, 1.5) * (1 - clamp((t - 2.85) / 0.16) ** 2);
    const strain = t > 1.5 && t < 2.85 ? Math.sin(t * 42) * 0.7 : 0;
    const base = 6.5; // steht vor dem Monat
    const y = base * run * (1 - home) - hop(run, 5) - hop(home, 8);
    const small = mix(1, s, run * (1 - home));
    const fistY = mix(33, -9, hoist);
    const working = t > 0.75 && t < 3.3;
    const k = upright(g, {
      left: working ? [40, fistY] : [36, 74],
      right: working ? [40, fistY] : [36, 74],
      at: { x: x + strain * 0.5, y },
      s: small,
      look: { grin: t > 2 ? 1 : 0, dip: working ? 2 - 2 * hoist : -1 },
      wink: winkAt(t, 2.2),
    });
    const on = t > 0.22 && t < 3.85;
    return {
      ball: rollIn(t, 3.25, g),
      kong: on ? k.kong : lookAt(t, 0.12, 4.1, { grin: t > 3 ? 1 : 0 }),
      monthDim: 1 - 0.85 * run * (1 - home),
      // Die Stange biegt sich: aussen hängen die Buchstaben tiefer
      chars: (i) => {
        const side = (i - 4.5) / 4.5;
        const bend = side * side * 5 * hoist;
        const thud = hop((t - 3.01 - Math.abs(side) * 0.05) / 0.22, 3);
        return { move: move(strain, -14 * hoist + bend + strain * side - thud, side * 13 * hoist) };
      },
      art: on ? { back: k.back, front: k.front } : null,
    };
  },
};

// --- 18 Disco

const disco = {
  length: 4.5,
  frame: (t, g) => {
    const x = Math.min(g.word.right + 34, (g.word.right + g.end) / 2);
    const y = t < 3.3 ? mix(-14, 17, ease((t - 0.15) / 0.55)) : 0;
    const beat = (t - 0.75) / 0.5;
    const on = t > 0.75 && t < 3.3;
    const side = Math.sin(beat * Math.PI);
    const step = on ? side : 0;
    const lit = on ? Math.min(clamp((t - 0.75) / 0.15), clamp((3.3 - t) / 0.15)) : 0;
    const lights = Array.from({ length: 16 }, (_, i) => {
      const lane = (noise(i, 12.9) * 1.3 + t * (0.16 + 0.1 * noise(i, 5.3)) * (i % 2 ? 1 : -1) + 3) % 1;
      const px = 4 + lane * (g.end - 14);
      const py = 6 + noise(i, 71.7) * 44 + Math.sin(t * 2 + i) * 3;
      return dot(
        px,
        py,
        2 + 2.4 * noise(i, 3.7),
        [ORANGE, CREAM, GREY][i % 3],
        lit * 0.38 * (0.5 + 0.5 * Math.sin(t * 7 + i * 2)),
      );
    }).join('');
    const r = 8;
    const turn = (t * 1.4) % 1;
    const tiles = [-1, 0, 1, 2]
      .map((k) => {
        const v = clamp((k + turn + 1) / 3) * 2 - 1;
        return `<path d="M0 ${-r} Q${v * r * 1.9} 0 0 ${r}" fill="none" stroke="${DARK}" stroke-width="0.900"/>`;
      })
      .join('');
    const mirror = (py, s, cut) =>
      `<g transform="translate(${x} ${py}) scale(${s})">${cut ? '' : `<path d="M0 -60 L0 ${-r}" stroke="${GREY}" stroke-width="1"/>`}${dot(0, 0, r, CREAM)}${tiles}<path d="M${-r * 0.88} -3.800 L${r * 0.88} -3.800 M${-r} 0 L${r} 0 M${-r * 0.88} 3.800 L${r * 0.88} 3.800" stroke="${DARK}" stroke-width="0.900"/></g>`;
    // Am Schluss reisst die Schnur: Die Discokugel wird zum Ball
    const fall = clamp((t - 3.3) / 0.28);
    const falling = t >= 3.3 && t < 3.58;
    const settle = clamp((t - 3.58) / 0.6);
    const ball =
      t < 3.58 || !g.running
        ? HIDDEN
        : {
            x: mix(x, g.spot.x, 1 - (1 - settle) ** 2),
            y: g.spot.y - hop((t - 3.58) / 0.3, 6) - hop((t - 3.88) / 0.2, 2),
            opacity: 1,
          };
    const up = t > 0.32 && t < 3.6;
    const arms = (dir) =>
      on
        ? step * dir > 0
          ? [34 + 8 * Math.abs(step), 52 - 48 * Math.abs(step)]
          : [38, 52 + 18 * Math.abs(step)]
        : [36, 72];
    const k = upright(g, {
      left: arms(-1),
      right: arms(1),
      at: { x: step * 1.5, y: -Math.abs(Math.cos(beat * Math.PI)) * (on ? 1.6 : 0) },
      sway: step * 5,
      wink: winkAt(t, 2.2),
    });
    return {
      ball,
      kong: up ? k.kong : lookAt(t, 0.2, 4.2, { grin: 1 }),
      chars: (i) => ({
        move: move(0, on ? -3.4 * Math.max(0, side * (i % 2 ? 1 : -1)) : 0, on ? side * 9 : 0),
        color: on && (Math.floor(beat) + i) % 3 === 0 ? ORANGE : '',
      }),
      art: {
        back: lights + (up ? k.back : ''),
        front:
          (up ? k.front : '') +
          (t < 3.3 ? mirror(y, 1) : falling ? mirror(mix(17, g.spot.y, fall ** 2), 1 - 0.56 * fall, true) : ''),
      },
    };
  },
};

// --- 19 Kong schläft ein

const WAKE = 2.75;
const schlaf = {
  length: 4.4,
  frame: (t, g) => {
    const tired = between(t, 0.35, 0.95);
    const asleep = t > 0.8 && t < WAKE;
    const breath = Math.sin((t - 0.9) * 4.2);
    const head = { x: g.logo.x + 8.3, y: g.logo.y - 1 };
    const zzz = [0, 1, 2, 3, 4]
      .map((k) => {
        const s = t - 0.95 - k * 0.36;
        if (s < 0 || s > 1.15 || t > WAKE) return '';
        const size = 4 + 6 * s;
        const [x, y] = [head.x + 13 + 15 * s, head.y + 10 - 13 * s + Math.sin(s * 7) * 1.2];
        return `<path d="M${x} ${y} h${size} l${-size} ${size} h${size}" fill="none" stroke="${ORANGE}" stroke-width="${1.2 + s * 0.7}" stroke-linejoin="round" stroke-linecap="round" opacity="${Math.min(1, s * 5, (1.15 - s) * 4)}"/>`;
      })
      .join('');
    let ball = HIDDEN;
    if (t > WAKE - 0.3 && t < WAKE)
      ball = { x: head.x, y: -5 + (head.y + 1) * ((t - WAKE + 0.3) / 0.3) ** 2, opacity: 1 };
    else if (t >= WAKE) {
      // Prallt vom Kopf ab, über den Schriftzug zum Monat
      const v = (t - WAKE) / 0.6;
      const land = g.word.right + 9;
      if (v < 1) ball = { x: mix(head.x, land, v), y: mix(head.y - 4, g.spot.y, v * v) - hop(v, 9), opacity: 1 };
      else if (g.running) ball = rollIn(t, WAKE + 0.6, g);
    }
    const shock = hop((t - WAKE) / 0.3, 8);
    return {
      ball,
      kong: {
        ...lookAt(t, 0.15, 4.2, {
          dip: t < WAKE ? 9 * tired + 2 * tired * breath : 0,
          grin: clamp((t - WAKE - 0.55) / 0.14),
        }),
        sleep: asleep,
        lift: shock,
        ...(t > 3.5 ? winkAt(t, 3.6) : {}),
      },
      dim: t < WAKE ? 1 - 0.25 * tired : 1,
      // Die Buchstaben nicken mit ein und schrecken auf
      chars: (i) => {
        const sleepy = between(t, 0.8 + i * 0.05, 1.3 + i * 0.05);
        if (t >= WAKE)
          return {
            move: move(0, -hop((t - WAKE - i * 0.015) / 0.32, 7), 10 * spring(t, WAKE + 0.3, 26, 8) * (i % 2 ? 1 : -1)),
          };
        return {
          move: move(0, 0, sleepy * (i % 2 ? -13 : 13), 1 + 0.05 * sleepy, 1 - sleepy * (0.2 - 0.07 * breath)),
          opacity: 1 - 0.35 * sleepy,
        };
      },
      art: { front: zzz },
    };
  },
};

// --- 20 Jonglieren

const jonglieren = {
  length: 4.2,
  frame: (t, g) => {
    const s = 0.7;
    const small = 1 - (1 - s) * between(t, 0.3, 0.45) * (1 - between(t, 3.35, 3.5));
    const END = 2.7;
    const PERIOD = 0.84;
    const cx = g.logo.x + 17.3; // Körpermitte
    const hand = 11.5; // Abstand der Hände
    const low = g.logo.y + 21;
    const up = t > 0.3 && t < 3.5;
    const throwing = (t - 0.55) / PERIOD;
    const at = (k) => {
      const u = (throwing + k / 3 + 6) % 1;
      // hoher Bogen von links nach rechts, flach zurück
      if (u < 0.7) return { x: cx - hand + (2 * hand * u) / 0.7, y: low - hop(u / 0.7, 19) };
      return { x: cx + hand - (2 * hand * (u - 0.7)) / 0.3, y: low + 1.5 };
    };
    const last = at(0);
    let ball = HIDDEN;
    let front = '';
    if (t > 0.5 && t < END) {
      ball = { ...last, opacity: 1 };
      front = [1, 2]
        .map((k) => {
          const p = at(k);
          return dot(p.x, p.y, 3.9, DARK) + dot(p.x, p.y, 3.2, ORANGE);
        })
        .join('');
      front += dot(last.x, last.y, 4.4, DARK);
    } else if (t >= END && t < 3.4) {
      // Zwei fängt er, der dritte fliegt zum Monat
      front = [-1, 1]
        .map(
          (m) =>
            dot(cx + m * hand, low, 3.9, DARK, clamp((3.35 - t) / 0.2)) +
            dot(cx + m * hand, low, 3.2, ORANGE, clamp((3.35 - t) / 0.2)),
        )
        .join('');
    }
    if (t >= END && g.running) {
      const u = (t - END) / 0.6;
      const from = { x: cx, y: 4 };
      ball =
        u < 1
          ? { x: mix(from.x, g.word.right + 9, u), y: mix(from.y, g.spot.y, u * u) - hop(u, 4), opacity: 1 }
          : rollIn(t, END + 0.6, g);
    }
    const reach = (k) => Math.max(0, Math.sin((throwing + k) * Math.PI * 6)) * 5;
    const k = upright(g, {
      left: [44, 60 - (up && t < END ? reach(0) : 0)],
      right: [44, 60 - (up && t < END ? reach(0.17) : 0)],
      s: small,
      look: { x: 25 + (t < END ? 1.5 * Math.sin(throwing * 6.3) : 0), dip: -1 },
      wink: winkAt(t, 2.85),
    });
    return {
      ball,
      kong: up ? k.kong : lookAt(t, 0.18, 4, { grin: 1 }),
      chars: (i) => ({ move: move(0, -hop((t - END - 0.05 - i * 0.045) / 0.24, 3)) }),
      art: up ? { back: k.back, front: k.front + front } : null,
    };
  },
};

export { GREY, BASE, move, noise, dot, upright };
export const UPRIGHT = { domino, ufo, kaugummi, salat, stemmen, disco, schlaf, jonglieren };
