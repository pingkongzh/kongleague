// Weitere Animationen, dazu Kopf, Linien und Sterne zum Zeichnen.
import { STILL } from '../headerShow';
import {
  CREAM,
  ORANGE,
  DARK,
  HIDDEN,
  TOP,
  clamp,
  ease,
  between,
  mix,
  hop,
  pulse,
  spring,
  rollIn,
  lookAt,
  winkAt,
} from './basics';
import { GREY, BASE, move, noise, dot, upright } from './upright';

const MITTE = 18; // Kongs Mitte ab linkem Rand des Logos
const line = (d, color, width, more = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const star = (x, y, r, color, opacity = 1) =>
  `<path transform="translate(${x} ${y}) scale(${r / 8})" d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z" fill="${color}" opacity="${opacity}"/>`;
const landing = (t, at) => 1 - 0.28 * Math.max(0, 1 - Math.abs(t - at - 0.05) / 0.15) * (t > at ? 1 : 0);

/** Kopf von vorne, Mitte bei (x, y). `eyes`: Blick zur Seite in Logo-Einheiten. */
function head(x, y, s, { eyes = 0, wink = false, grin = 1, open = 1 } = {}) {
  const eye = (cx) => `<ellipse cx="${cx + eyes}" cy="19.6" rx="2.900" ry="${3.3 * open}" fill="${DARK}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s}) translate(-23 -20)" fill="${CREAM}" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="${DARK}" stroke-width="5" paint-order="stroke"><polygon points="8.500,12 3.500,11 1.500,16 4,22 9,22"/><polygon points="37.500,12 42.500,11 44.500,16 42,22 37,22"/>
    <polygon points="23,-2 30.500,2 36,12 40.500,25 39.500,35 33,42 13,42 6.500,35 5.500,25 10,12 15.500,2"/></g>
    ${line('M12 14.600 L17.500 11.400 L23 13.200 L28.500 11.400 L34 14.600', DARK, 2.3)}${line('M20.800 25.300 L20.300 26.500 M25.200 25.300 L25.700 26.500', DARK, 1.8)}
    ${wink ? line('M12.800 21 Q17 16.400 21.200 21', DARK, 2.8) : eye(17)}${eye(29)}
    ${
      grin > 0.2
        ? `<g transform="translate(23 30) scale(${0.45 + 0.55 * grin} ${grin}) translate(-23 -30)"><path d="M9.500 28.500 Q23 33 36.500 28.500 Q34 39.500 23 39.500 Q12 39.500 9.500 28.500Z" fill="${DARK}"/><path d="M12.800 31.200 Q23 34.300 33.200 31.200 L31.600 34.400 Q23 36.800 14.400 34.400Z"/></g>`
        : line('M16 32 Q23 35.500 30 32', DARK, 2.4)
    }</g>`;
}

/** Kong läuft links aus dem Bild (`out`) und am Schluss wieder herein (`back`). Dazwischen null. */
function runAway(t, out, back) {
  const step = (v) => -Math.abs(Math.sin(v * 15)) * 3;
  if (t < out) return { ...STILL, face: clamp(t / 0.12) };
  if (t < back) {
    const u = clamp((t - out) / 0.38);
    return { ...STILL, face: 1, hidden: u >= 1, move: { x: -58 * u * u, y: step(t - out), s: 1 } };
  }
  const u = clamp((t - back) / 0.4);
  return {
    ...STILL,
    face: clamp((back + 0.95 - t) / 0.2),
    move: { x: -58 * (1 - u) ** 2, y: u < 1 ? step(t - back) : 0, s: 1, flip: u < 0.95 ? -1 : 1 },
  };
}

// --- 21 Angeln

const BITE = 1.6;
const PULL = 1.95;
const fishArt = (x, y, turn, flap) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-3 5 L${-6 + flap} 11 L0 9 L${6 + flap} 11 L3 5Z" fill="${ORANGE}"/><path d="M0 -8 Q6.500 -2 3 6 L-3 6 Q-6.500 -2 0 -8Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.800"/><circle cx="-1.900" cy="-3.200" r="1.300" fill="${CREAM}"/><circle cx="-1.900" cy="-3.400" r="0.600" fill="${DARK}"/>${line('M-2.500 1.500 Q0 3 2.500 1.500', DARK, 0.8)}</g>`;

const angeln = {
  length: 4.5,
  frame: (t, g) => {
    const x = Math.min(g.word.right + 14, g.end - 8);
    const show = between(t, 0.25, 0.45) * (1 - between(t, 3.3, 3.5));
    const back = between(t, 0.5, 0.68) * (1 - between(t, 0.72, 0.88)); // ausholen
    const tug = t > BITE && t < PULL ? Math.abs(Math.sin((t - BITE) * 18)) : 0;
    const bend = tug * 0.6 + pulse(t, PULL, 0.5);
    const grip = { x: g.logo.x + 28, y: g.logo.y + 20 };
    const tip = { x: mix(grip.x + 32, grip.x - 4, back) - 4 * bend, y: mix(4, 3, back) + 6 * bend };
    const cast = clamp((t - 0.78) / 0.35);
    const lift = between(t, PULL, PULL + 0.45);
    const fall = clamp((t - PULL - 0.95) / 0.35);
    const floatY = 51 + Math.sin(t * 7) * 0.8 + 5 * tug;
    const hookY = t < PULL ? floatY : mix(56, 23, lift);
    const gone = t > PULL + 0.95;
    let front = '';
    if (show > 0) {
      const px = mix(tip.x, x, cast);
      const py = cast < 1 ? mix(tip.y + 4, hookY, cast * cast) - hop(cast, 10) : hookY;
      if (cast > 0 && !gone)
        front += line(`M${tip.x} ${tip.y} Q${mix(tip.x, px, 0.92)} ${1 - 2 * cast} ${px} ${py}`, GREY, 0.9);
      front += line(
        `M${grip.x - 3} ${grip.y + 6} Q${mix(grip.x, tip.x, 0.45)} ${mix(grip.y, tip.y, 0.6)} ${tip.x} ${tip.y}`,
        DARK,
        4,
        `opacity="${show}"`,
      );
      front += line(
        `M${grip.x - 3} ${grip.y + 6} Q${mix(grip.x, tip.x, 0.45)} ${mix(grip.y, tip.y, 0.6)} ${tip.x} ${tip.y}`,
        ORANGE,
        2,
        `opacity="${show}"`,
      );
      if (cast > 0.05 && t < PULL) {
        front += dot(px, py, 3, ORANGE) + `<path d="M${px - 3} ${py} A3 3 0 0 0 ${px + 3} ${py}Z" fill="${CREAM}"/>`;
        if (cast === 1) front += line(`M${x - 9} 55 q3 -2.500 6 0 t6 0 t6 0`, GREY, 1.2);
      }
    }
    if (t >= PULL && fall < 1)
      front += `<g opacity="${clamp((62 - mix(hookY + 8, 66, fall * fall)) / 6)}">${fishArt(x, mix(hookY + 8, 66, fall * fall), fall > 0 ? 180 * ease(fall * 2) : Math.sin(t * 26) * 13, Math.sin(t * 40) * 2)}</g>`;
    const drop = PULL + 0.95;
    let ball = HIDDEN;
    if (g.running && t > PULL) {
      if (t < drop) ball = { x, y: hookY - 2.5, opacity: 1 };
      else {
        const s = t - drop;
        ball =
          s < 0.22
            ? { x, y: mix(20.5, g.spot.y, (s / 0.22) ** 2), opacity: 1 }
            : {
                x: g.spot.x + (x - g.spot.x) * (1 - clamp((s - 0.22) / 0.8)) ** 2,
                y: g.spot.y - hop((s - 0.22) / 0.32, 6),
                opacity: 1,
              };
      }
    }
    return {
      ball,
      kong: {
        ...lookAt(t, 0.2, 4.2, { dip: 3 * tug, grin: clamp((t - PULL - 0.2) / 0.14) }),
        tilt: -8 * back - 7 * pulse(t, PULL, 0.6),
        ...winkAt(t, 3.5),
      },
      art: { front },
    };
  },
};

// --- 22 Zauberhut

const TAP = 1;
const HAT = `<path d="M-5.500 0 L-5 -10 L5 -10 L5.500 0Z" fill="#3B404A"/><path d="M-5.500 0 L-5.300 -3.200 L5.300 -3.200 L5.500 0Z" fill="${ORANGE}"/><path d="M-9 0 L9 0" stroke="#3B404A" stroke-width="2" stroke-linecap="round"/>`;
const zauber = {
  length: 4.4,
  frame: (t, g) => {
    const up = t > 0.25 && t < 4;
    const swing = between(t, 0.55, 0.85) * (1 - between(t, 0.9, TAP)); // Stab hoch, dann zack
    const lift = between(t, 1.35, 1.65) * (1 - between(t, 3.3, 3.6)); // Hut ab
    const shots = 1.75;
    const kick = Array.from({ length: 10 }, (_, i) => pulse(t, shots + i * 0.11, 0.1)).reduce((a, b) => a + b, 0);
    const wand = t < 1.4;
    const right = wand ? [mix(44, 40, swing), mix(48, 4, swing)] : [mix(40, 48, lift), mix(60, 38, lift)];
    const k = upright(g, { left: [38, 66], right, look: { grin: t > TAP ? 1 : 0 }, wink: winkAt(t, 3.55) });
    const c = { x: g.logo.x + 48 * 0.36, y: g.logo.y };
    const hand = { x: c.x + right[0] * 0.36, y: g.logo.y + right[1] * 0.36 };
    const headTop = { x: c.x, y: g.logo.y + 1.6 };
    const mouth = { x: hand.x + 7, y: hand.y - 1 };
    const hat = {
      x: mix(headTop.x, mouth.x, lift) - kick * 1.5,
      y: mix(headTop.y, mouth.y, lift) - hop(lift, 5),
      r: mix(0, 235, lift),
    };
    let front = '';
    if (up) {
      front = k.front;
      if (wand) {
        const a = mix(0.1, -1.2, swing);
        const [ex, ey] = [hand.x + Math.cos(a) * 12, hand.y + Math.sin(a) * 12];
        front +=
          line(`M${hand.x} ${hand.y} L${ex} ${ey}`, DARK, 4) +
          line(`M${hand.x} ${hand.y} L${ex} ${ey}`, GREY, 2) +
          star(ex, ey, 4 + 2 * pulse(t, TAP - 0.05, 0.3), ORANGE);
      }
      const size = clamp((t - 0.28) / 0.15) * (1 - clamp((t - 3.75) / 0.2));
      front += `<g transform="translate(${hat.x} ${hat.y}) rotate(${hat.r}) scale(${size})"><g stroke="${DARK}" stroke-width="1.600" paint-order="stroke">${HAT}</g></g>`;
    }
    // Der Schriftzug löst sich in Sterne auf
    g.chars.forEach((x, i) => {
      const s = t - TAP - i * 0.025;
      if (s > 0 && s < 0.6)
        front += [0, 1]
          .map((n) =>
            star(
              x + (noise(i, 7.7 + n) - 0.5) * 14,
              22 + (noise(i, 3.1 + n) - 0.5) * 16 - s * 10,
              4.5 * Math.sin((s / 0.6) * Math.PI),
              n ? CREAM : ORANGE,
            ),
          )
          .join('');
    });
    return {
      ball: rollIn(t, shots + 1.55, g),
      kong: up ? k.kong : lookAt(t, 0.15, 4.2, { grin: t > 1 ? 1 : 0 }),
      chars: (i) => {
        const gone = t > TAP + i * 0.025;
        if (!gone) return { move: '' };
        const s = clamp((t - shots - i * 0.11) / 0.38);
        if (s === 0) return { opacity: 0 };
        const x = mix(mouth.x - g.chars[i], 0, s);
        const y = mix(mouth.y - 22, 0, s) - hop(s, 11);
        const settle = spring(t, shots + i * 0.11 + 0.38, 28, 9);
        return { move: move(x, y, -360 * (1 - s), mix(0.3, 1, s) + 0.15 * settle, mix(0.3, 1, s) - 0.2 * settle) };
      },
      art: up || t < 1.8 ? { back: up ? k.back : '', front } : null,
    };
  },
};

// --- 23 Boxen

const JABS = [0.6, 0.86, 1.12];
const HOOK = 1.62;
const SMACK = 2.0;
const boxen = {
  length: 4.2,
  frame: (t, g) => {
    const up = t > 0.25 && t < 3.6;
    const near = between(t, 0.25, 0.45) * (1 - between(t, SMACK, SMACK + 0.25));
    const jab = JABS.map((at) => (t < at ? clamp(1 - (at - t) / 0.09) : 1 - clamp((t - at) / 0.14)));
    const r = Math.max(jab[0], jab[2], t < HOOK ? clamp(1 - (HOOK - t) / 0.1) : 1 - clamp((t - HOOK) / 0.25));
    const wind = between(t, 1.3, 1.5) * (1 - between(t, HOOK - 0.1, HOOK));
    const daze = t > SMACK ? Math.exp(-1.6 * (t - SMACK)) : 0;
    const sway = t > SMACK ? -20 * daze * Math.cos((t - SMACK) * 9) : -6 * wind + 5 * r;
    const guard = t > SMACK ? [36, 72] : [22, 50];
    const punch = (v) => [mix(guard[0], 58, v), mix(guard[1], 40, v)];
    const glove = ([x, y], m) =>
      `<circle cx="${48 + m * x}" cy="${y}" r="13" fill="${ORANGE}" stroke="${DARK}" stroke-width="3"/>`;
    const right = wind > 0 ? [mix(22, 34, wind), mix(50, 66, wind)] : punch(r);
    // Die Linke schlägt quer am Körper vorbei
    const l = jab[1];
    const left = [mix(guard[0], -50, l), mix(guard[1], 48, l)];
    const k = upright(g, {
      left,
      right,
      at: { x: 12 * near + 1.5 * Math.sin(t * 16) * (t < SMACK ? near : 0), y: 0 },
      sway,
      look: { grin: t < SMACK ? 1 : 0 },
      over: glove(left, -1) + glove(right, 1),
      wink: winkAt(t, 3.05),
    });
    let front = up ? k.front : '';
    if (t > SMACK && t < 3.1) {
      for (let i = 0; i < 4; i += 1) {
        const a = t * 6 + (i * Math.PI) / 2;
        front += star(
          g.logo.x + 17 + Math.cos(a) * 12 + sway * 0.4,
          g.logo.y + 0.5 + Math.sin(a) * 3.2,
          3.2,
          Math.sin(a) > 0 ? ORANGE : CREAM,
          clamp((3.1 - t) / 0.25),
        );
      }
    }
    [...JABS, HOOK, SMACK].forEach((at, i) => {
      const s = (t - at) / 0.2;
      if (s <= 0 || s >= 1) return;
      const [cx, cy, big] = i === 4 ? [g.logo.x + 32, 18, 1.5] : [g.chars[0] - 5, 20, i === 3 ? 1.6 : 1];
      front += [-70, -110, 110, 70]
        .map((deg) => {
          const a = (deg * Math.PI) / 180;
          return line(
            `M${cx + Math.cos(a) * (6 + 5 * s) * big} ${cy + Math.sin(a) * (6 + 5 * s) * big} L${cx + Math.cos(a) * (10 + 5 * s) * big} ${cy + Math.sin(a) * (10 + 5 * s) * big}`,
            CREAM,
            1.6,
            `opacity="${1 - s}"`,
          );
        })
        .join('');
    });
    return {
      ball: rollIn(t, 3, g),
      kong: up ? k.kong : lookAt(t, 0.15, 4, { grin: t > 3 ? 1 : 0 }),
      chars: (i) => {
        if (i === 0) {
          const hits = JABS.reduce((a, at) => a + 34 * spring(t, at, 22, 7), 0);
          if (t < HOOK) return { move: move(0, 0, hits) };
          // Einmal ganz herum, und von links trifft es Kong
          const spin = clamp((t - HOOK) / (SMACK - HOOK));
          const home = between(t, SMACK, SMACK + 0.3);
          const x = -16 * Math.sin(spin * Math.PI * 0.5) * (1 - home);
          return { move: move(x, -hop(spin, 6), 360 * spin + 14 * spring(t, SMACK + 0.3, 20, 6)) };
        }
        const cheer = hop((t - SMACK - 0.1 - i * 0.03) / 0.26, 5) + hop((t - SMACK - 0.45 - i * 0.03) / 0.24, 3);
        const flinch = JABS.reduce((a, at) => a + spring(t, at, 30, 12), 0) * (4 - i * 0.4);
        return { move: move(0, -cheer, Math.max(0, flinch)) };
      },
      art: { back: up ? k.back : '', front },
    };
  },
};

// --- 24 Wellenreiten

const welle = {
  length: 4.2,
  frame: (t, g) => {
    const from = -45;
    const to = g.end + 45;
    const u = clamp((t - 0.25) / 2.1);
    const X = mix(from, to, u);
    const home = g.logo.x + MITTE;
    const swell = (x) => Math.exp(-(((x - X) / (x > X ? 15 : 26)) ** 2));
    const crest = 27;
    const riding = X > home - 6;
    let path = 'M-20 64';
    for (let x = -20; x <= g.end + 6; x += 4) path += ` L${x} ${61 - crest * swell(x)}`;
    path += ` L${g.end + 6} 64Z`;
    const edge = (x) => clamp((g.end - 4 - x) / 16);
    const back = clamp((t - 2.75) / 0.45);
    let kong;
    let front = '';
    if (!riding) kong = { ...STILL, face: clamp(t / 0.12) };
    else if (edge(X) > 0) {
      const y = 61 - crest * 0.93 - (g.logo.y + BASE) - 1.5;
      const jump = clamp((X - home + 6) / 25);
      const s = mix(1, 0.8, jump);
      kong = {
        ...STILL,
        face: 1,
        above: true,
        tilt: -7 + 5 * Math.sin(t * 9),
        move: { x: X - home + 3, y: y * jump - hop(jump, 6), s, flip: -1 },
      };
      const by = g.logo.y + BASE + y * jump - hop(jump, 6) + 1.5;
      front = `<g opacity="${edge(X)}" transform="translate(${X + 3} ${by}) rotate(${7 + 4 * Math.sin(t * 9)})"><path d="M-17 -1 Q-13 2 0 2 Q14 2 19 -4 Q12 -1 0 -1Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.800"/></g>`;
    } else if (back === 0) kong = { ...STILL, move: { x: 0, y: 0, s: 1 } };
    else
      kong = {
        ...STILL,
        face: clamp((4 - t) / 0.2),
        move: { x: -60 * (1 - back), y: -hop(back, 14), s: 1, flip: back < 1 ? -1 : 1, sy: landing(t, 3.2) },
      };
    const spray = Array.from({ length: 9 }, (_, i) => {
      const s = (t * 2.2 + noise(i, 4.4)) % 1;
      return dot(
        X - 6 - 24 * s * noise(i, 8.8),
        61 - crest * 0.9 - 13 * s + 26 * s * s,
        1.5 * (1 - s * 0.5),
        CREAM,
        u > 0 && u < 1 ? 0.9 * edge(X) * (1 - s) : 0,
      );
    }).join('');
    return {
      ball: rollIn(t, 2.95, g),
      kong,
      kongDim: riding && edge(X) < 1 ? (back > 0 ? 1 : edge(X)) : 1,
      chars: (i) => {
        const w = swell(g.chars[i]);
        const slope = ((g.chars[i] - X) / 20) * w;
        return {
          move: move(
            0,
            -11 * w + 1.4 * Math.sin(t * 8 - i) * clamp((X - g.chars[i]) / 20) * clamp((2.9 - t) / 0.4),
            slope * 16,
          ),
        };
      },
      art: {
        back:
          u > 0 && u < 1
            ? `<path d="${path}" fill="#5D7391"/>${line(path.split(' L').slice(0, -1).join(' L').replace('M-20 64 L', 'M'), '#C6CAD1', 1.4)}`
            : '',
        front: front + spray,
      },
    };
  },
};

// --- 25 Nahaufnahme

const gross = {
  length: 4.4,
  frame: (t, g) => {
    const x = (g.word.left + g.word.right) / 2;
    const rise = between(t, 0.75, 1.1) * (1 - between(t, 2.75, 3));
    const y = mix(88, 33, rise) + 1.2 * Math.sin(t * 5) * rise;
    const eyes = 4.5 * (between(t, 1.2, 1.3) * -1 + between(t, 1.5, 1.62) * 2 - between(t, 1.85, 1.95));
    const blink = 1 - pulse(t, 1.42, 0.12);
    const kong = runAway(t, 0.2, 3.1);
    const wink = t > 2.2 && t < 2.62;
    return {
      ball: rollIn(t, 3.3, g),
      kong,
      kongDim: kong.hidden ? 0 : clamp((58 + (kong.move?.x ?? 0)) / 18),
      monthDim: 1,
      // Alle rücken zur Seite, wenn der grosse Kopf auftaucht
      chars: (i) => {
        const side = i < 5 ? -1 : 1;
        const near = 1 - Math.abs(i - 4.5) / 6;
        const back = spring(t, 3, 24, 7) * near;
        return {
          move: move(
            side * rise * (5 + 9 * near) + side * back * -4,
            -hop((t - 3 - Math.abs(i - 4.5) * 0.03) / 0.24, 4),
            side * rise * 14,
          ),
        };
      },
      art:
        rise > 0
          ? {
              front: `<clipPath id="kante-${g.id}"><rect x="-20" y="-20" width="900" height="80"/></clipPath><g clip-path="url(#kante-${g.id})">${head(x, y, 1.25, { eyes, wink, open: blink, grin: clamp((t - 2) / 0.14) })}${wink ? star(x - 24, 12, 7 * Math.sin(((t - 2.2) / 0.42) * Math.PI), CREAM) : ''}</g>`,
            }
          : null,
    };
  },
};

// --- 26 Basketball

const SHOT = 1.35;
const RIM = 2.0;
const IN = 2.75;
const korb = {
  length: 4.4,
  frame: (t, g) => {
    const x = Math.min(g.word.right + 12, g.end - 13);
    const y = 17;
    const show = between(t, 0.2, 0.5) * (1 - between(t, 3.35, 3.65));
    const oy = -34 * (1 - show);
    const cx = g.logo.x + 17.3;
    const hand = { x: cx + 14, y: g.logo.y + 20 };
    const up = t > 0.25 && t < 3.9;
    let ball = HIDDEN;
    let right = [38, 58];
    let left = [36, 72];
    if (t > 0.3 && t < 1.05) {
      const d = Math.abs(Math.cos(((t - 0.3) / 0.25) * Math.PI * 0.5 * 2));
      ball = { x: hand.x + 1, y: mix(g.logo.y + 31, hand.y + 3, d), opacity: 1 };
      right = [40, mix(68, 54, d)];
    } else if (t >= 1.05 && t < SHOT) {
      const v = ease((t - 1.05) / 0.25);
      ball = { x: mix(hand.x + 1, cx + 6, v), y: mix(hand.y + 3, 10, v), opacity: 1 };
      right = [mix(40, 26, v), mix(54, 8, v)];
      left = [mix(36, 14, v), mix(72, 10, v)];
    } else if (t < RIM) {
      const v = (t - SHOT) / (RIM - SHOT);
      ball = { x: mix(cx + 6, x - 5, v), y: mix(8, y - 4, v) - hop(v, 11), opacity: 1 };
    } else if (t < IN) {
      // Rollt um den Ring herum: geht er rein?
      const v = (t - RIM) / (IN - RIM);
      ball = {
        x: x - Math.cos(v * Math.PI * 4) * 6 * (1 - v * 0.6),
        y: y - 3.5 - Math.sin(v * Math.PI * 4) * 1.4 * (1 - v) - hop(clamp(v * 4), 3),
        opacity: 1,
      };
    } else if (g.running) {
      const s = t - IN;
      ball =
        s < 0.3
          ? { x, y: mix(y - 3.5, g.spot.y, (s / 0.3) ** 2), opacity: 1 }
          : {
              x: g.spot.x + (x - g.spot.x) * (1 - clamp((s - 0.3) / 0.85)) ** 2,
              y: g.spot.y - hop((s - 0.3) / 0.35, 7) - hop((s - 0.65) / 0.2, 2.5),
              opacity: 1,
            };
    }
    if (t >= SHOT) {
      const wait = t < IN + 0.05;
      const joy = wait ? 0 : between(t, IN + 0.05, IN + 0.2) * (1 - between(t, 3.6, 3.8));
      right = wait ? [30, 14] : [mix(36, 46, joy), mix(70, 4, joy)];
      left = wait ? [18, 14] : [mix(36, 46, joy), mix(70, 4, joy)];
    }
    const cheer = t > IN + 0.1 ? hop(((t - IN - 0.1) % 0.32) / 0.32, 5) * (t < IN + 0.74 ? 1 : 0) : 0;
    const k = upright(g, {
      left,
      right,
      at: { x: 0, y: -hop((t - SHOT + 0.12) / 0.3, 6) - cheer },
      look: { grin: t > IN ? 1 : 0, x: 25 + (t > RIM && t < IN ? 1.5 : 0) },
      wink: winkAt(t, 3.4),
    });
    const net = pulse(t, IN + 0.05, 0.35);
    const hoop = (v) => `<g transform="translate(${x} ${y + oy})">${v}</g>`;
    return {
      ball,
      kong: up ? k.kong : lookAt(t, 0.15, 4.2, { grin: t > 3 ? 1 : 0 }),
      chars: (i) => {
        const v = t - IN - 0.12 - i * 0.055;
        const lean = between(t, RIM, RIM + 0.2) * (1 - between(t, IN, IN + 0.1));
        return { move: move(0, -hop(v / 0.3, 7), 9 * lean) };
      },
      art: {
        back:
          (up ? k.back : '') +
          (show > 0
            ? hoop(
                `<rect x="8" y="-14" width="2.600" height="19" rx="1" fill="${CREAM}"/><path d="M5 0 L9 0" stroke="${ORANGE}" stroke-width="2"/><ellipse cx="0" cy="0" rx="7.500" ry="2" fill="none" stroke="#B4532E" stroke-width="1.600"/>`,
              )
            : ''),
        front:
          (up ? k.front : '') +
          (t < SHOT && ball.opacity ? dot(ball.x, ball.y, 4.7, DARK) : '') +
          (show > 0
            ? hoop(
                line(
                  `M-7 1 L${-4 + net} ${10 + 3 * net} M7 1 L${4 - net} ${10 + 3 * net} M-3 2 L${3 - net} ${10 + 3 * net} M3 2 L${-3 + net} ${10 + 3 * net}`,
                  GREY,
                  0.9,
                ) + line('M-7.500 0 A7.500 2 0 0 0 7.500 0', ORANGE, 2),
              )
            : ''),
      },
    };
  },
};

// --- 27 Seilspringen

const TURNS = [0.95, 1.5, 2.0, 2.45, 2.85]; // Seil ist unten
const seil = {
  length: 4.2,
  frame: (t, g) => {
    const up = t > 0.25 && t < 3.6;
    // Winkel: 0 = unten, durchläuft pro Sprung eine ganze Runde
    let phase = (t - TURNS[0]) / 0.6;
    for (let i = 0; i < TURNS.length - 1; i += 1)
      if (t >= TURNS[i]) phase = i + (t - TURNS[i]) / (TURNS[i + 1] - TURNS[i]);
    if (t >= TURNS.at(-1)) phase = 4 + Math.min(0.5, (t - TURNS.at(-1)) / 0.45);
    if (t < 0.5) phase = -0.75;
    const a = phase * Math.PI * 2;
    const on = between(t, 0.35, 0.5) * (1 - between(t, 3.05, 3.25));
    const fist = [46 + Math.sin(a) * 5, 34 + Math.cos(a) * 9];
    const k = upright(g, {
      left: [36, 70],
      right: on > 0.1 ? fist : [36, 70],
      look: { grin: t > 0.9 ? 1 : 0, dip: Math.cos(a) * on },
      wink: winkAt(t, 3.1),
    });
    const start = { x: g.logo.x + (48 + fist[0]) * 0.36, y: g.logo.y + fist[1] * 0.36 };
    const end = { x: g.word.right + 8, y: 24 + Math.cos(a) * 3 };
    const mid = 17.5 + Math.cos(a) * 16.5;
    const c = 2 * mid - (start.y + end.y) / 2;
    const rope = line(
      `M${start.x} ${start.y} C${start.x + 22} ${c} ${end.x - 22} ${c} ${end.x} ${end.y}`,
      ORANGE,
      2,
      `opacity="${on}"`,
    );
    // Rechts hält ein Pfosten das Seil
    const post = `<g opacity="${on}">${line(`M${end.x} 21 L${end.x} 50`, GREY, 2.4)}${dot(end.x, end.y, 2.4, CREAM)}</g>`;
    const ahead = Math.sin(a) < 0;
    return {
      ball: rollIn(t, 3.3, g),
      kong: up ? k.kong : lookAt(t, 0.15, 4, { grin: 1 }),
      chars: (i) => {
        const y = TURNS.reduce((sum, at) => sum + hop((t - at + 0.19) / 0.38, 9), 0);
        const squash = TURNS.reduce((sum, at) => sum + pulse(t, at + 0.17, 0.12), 0);
        const wild = t > 2.2 && t < 3 ? Math.sin(t * 30 + i) * 4 : 0;
        return { move: move(0, -y, wild, 1 + 0.08 * squash, 1 - 0.18 * squash) };
      },
      art: { back: (up ? k.back : '') + (ahead ? '' : rope) + post, front: (up ? k.front : '') + (ahead ? rope : '') },
    };
  },
};

// --- 28 Maler

const maler = {
  length: 4.4,
  frame: (t, g) => {
    const s = 0.62;
    const center = g.logo.x + 17.3;
    const [a, b] = [g.chars[0] - 8 - center, g.chars[9] - 4 - center];
    const go = between(t, 0.3, 0.6);
    const home = between(t, 3.35, 3.75);
    const there = clamp((t - 0.7) / 1.05);
    const back = clamp((t - 2.0) / 1.05);
    const x = (t < 0.7 ? a * go : t < 2 ? mix(a, b, there) : mix(b, a, back)) * (1 - home);
    const down = 6.5 * go * (1 - home);
    const size = mix(1, s, go * (1 - home));
    const walking = (there > 0 && there < 1) || (back > 0 && back < 1);
    const step = walking ? Math.abs(Math.sin(t * 15)) * 1.2 : 0;
    const paint = t < 1.88 ? ORANGE : CREAM;
    const works = t > 0.55 && t < 3.35;
    const reach = works ? -22 + (walking ? Math.sin(t * 24) * 7 : 0) : 0;
    const up = t > 0.25 && t < 3.85;
    const right = works ? [26, 6 + reach * 0.35] : [36, 70];
    const k = upright(g, {
      left: [38, 66],
      right,
      at: { x, y: down - step - hop(go, 7) * (t < 0.7 ? 1 : 0) - hop(home, 8) },
      s: size,
      sway: walking ? Math.sin(t * 15) * 3 : 0,
      look: { grin: t > 1.8 ? 1 : 0 },
      wink: winkAt(t, 3.8),
    });
    const roll = { x: center + x + 26 * 0.36 * size + 1, y: 22 + (walking ? Math.sin(t * 24) * 3.5 : 0) };
    const feet = g.logo.y + BASE + down;
    const fist = { x: center + x + right[0] * 0.36 * size, y: feet - (95 - right[1]) * 0.36 * size };
    const tool = works
      ? line(
          `M${fist.x} ${fist.y + 2} L${fist.x} ${roll.y + 6} L${roll.x + 5.5} ${roll.y + 6} L${roll.x + 5.5} ${roll.y}`,
          DARK,
          3.4,
        ) +
        line(
          `M${fist.x} ${fist.y + 2} L${fist.x} ${roll.y + 6} L${roll.x + 5.5} ${roll.y + 6} L${roll.x + 5.5} ${roll.y}`,
          GREY,
          1.6,
        ) +
        `<rect x="${roll.x - 3}" y="${roll.y - 6}" width="6" height="12" rx="2" fill="${paint}" stroke="${DARK}" stroke-width="1"/>`
      : '';
    return {
      ball: rollIn(t, 3.2, g),
      kong: up ? k.kong : lookAt(t, 0.15, 4.2, { grin: t > 3 ? 1 : 0 }),
      monthDim: 1 - 0.8 * go * (1 - home),
      chars: (i) => {
        const at = (from, len, order) => from + (order / 9) * len;
        const first = at(0.72, 1.02, i);
        const second = at(2.02, 1.02, 9 - i);
        const jolt = pulse(t, first, 0.2) + pulse(t, second, 0.2);
        return { color: t > first && t < second ? ORANGE : '', move: move(0, 0, 0, 1 + 0.12 * jolt, 1 + 0.12 * jolt) };
      },
      art: up ? { back: k.back, front: k.front + tool } : null,
    };
  },
};

// --- 29 Vielfrass

const BURP = 2.45;
const vielfrass = {
  length: 4.3,
  frame: (t, g) => {
    const mouth = { x: g.logo.x + 9, y: g.logo.y + 11 };
    const eat = (i) => 0.5 + i * 0.115;
    const eaten =
      Array.from({ length: 10 }, (_, i) => clamp((t - eat(i) - 0.34) / 0.1)).reduce((a, b) => a + b, 0) / 10;
    const full = t < BURP ? eaten : 1 - clamp((t - BURP) / 0.3);
    const gulp = Array.from({ length: 10 }, (_, i) => pulse(t, eat(i) + 0.3, 0.12)).reduce((a, b) => a + b, 0);
    const queasy = t > 1.95 && t < BURP ? Math.sin(t * 45) * 1 : 0;
    const wobble = t > BURP ? spring(t, BURP + 0.2, 24, 7) : 0;
    const wide = 1 + 0.42 * full + 0.05 * gulp + 0.1 * wobble;
    const out = t - BURP;
    let front = '';
    if (out > 0 && out < 0.45)
      front = [-34, -12, 10, 30]
        .map((deg) => {
          const a = (deg * Math.PI) / 180;
          const d = 14 + 26 * (out / 0.45);
          return line(
            `M${mouth.x + 6 + Math.cos(a) * d} ${mouth.y + Math.sin(a) * d} L${mouth.x + 6 + Math.cos(a) * (d + 7)} ${mouth.y + Math.sin(a) * (d + 7)}`,
            ORANGE,
            1.8,
            `opacity="${1 - out / 0.45}"`,
          );
        })
        .join('');
    let ball = HIDDEN;
    if (g.running && out > 0.3) {
      const v = (out - 0.3) / 0.6;
      ball =
        v < 1
          ? { x: mix(mouth.x, g.word.right + 9, v), y: mix(mouth.y, g.spot.y, v * v) - hop(v, 15), opacity: 1 }
          : rollIn(t, BURP + 0.9, g);
    }
    return {
      ball,
      kong: {
        ...lookAt(t, 0.18, 4.1, {
          grin:
            t < 1.75
              ? clamp((t - 0.35) / 0.12) * (0.55 + 0.45 * Math.abs(Math.cos(t * 13)))
              : t < BURP
                ? 0
                : clamp(out / 0.05),
          dip: 1.5 * gulp + queasy,
        }),
        move: { x: 5 * full + queasy * 0.6, y: 0, s: 1, flip: wide, sy: 1 + 0.06 * full - 0.12 * wobble },
        sleep: t > 1.95 && t < BURP,
        ...winkAt(t, 3.45),
      },
      chars: (i) => {
        if (t < BURP) {
          const v = clamp((t - eat(i)) / 0.38) ** 2;
          const tremble = t > 0.35 ? Math.sin(t * 40 + i * 2) * 0.6 : 0;
          return {
            move: move(
              (mouth.x - g.chars[i]) * v + tremble,
              (mouth.y - 23) * v - hop(v, 5),
              -200 * v,
              1 - 0.75 * v,
              1 - 0.75 * v,
            ),
            opacity: v >= 0.98 ? 0 : 1,
          };
        }
        // Die letzten kommen zuerst heraus
        const v = clamp((out - (9 - i) * 0.03) / 0.34);
        const e = 1 - (1 - v) ** 2;
        const settle = spring(t, BURP + (9 - i) * 0.03 + 0.34, 26, 8);
        return {
          opacity: v > 0 ? 1 : 0,
          move: move(
            (mouth.x - g.chars[i]) * (1 - e) - 3 * settle,
            (mouth.y - 23) * (1 - e) - hop(v, 7),
            360 * (1 - e) + 8 * settle,
            mix(0.25, 1, e),
            mix(0.25, 1, e),
          ),
        };
      },
      art: { front },
    };
  },
};

// --- 30 Verstecken

const PEEKS = [
  { at: 0.8, gap: 2 },
  { at: 1.35, gap: 7 },
  { at: 1.9, gap: 4.5, long: true },
];
const versteck = {
  length: 4.2,
  frame: (t, g) => {
    const kong = runAway(t, 0.2, 2.85);
    const where = (gap) => mix(g.chars[Math.floor(gap)], g.chars[Math.ceil(gap)], gap % 1);
    const seen = PEEKS.map(({ at, gap, long }) => {
      const end = at + (long ? 0.85 : 0.42);
      return { gap, long, at, up: Math.min(between(t, at, at + 0.12), 1 - between(t, end - 0.12, end)) };
    });
    const back = seen
      .filter((p) => p.up > 0)
      .map((p) =>
        head(where(p.gap), mix(27, 9.4, p.up), 0.4, {
          eyes: p.long ? 0 : p.gap < 4 ? 2.5 : -2.5,
          grin: p.long ? 1 : 0,
          wink: p.long && t > p.at + 0.3 && t < p.at + 0.65,
        }),
      )
      .join('');
    return {
      ball: rollIn(t, 3.15, g),
      kong,
      kongDim: kong.hidden ? 0 : clamp((58 + (kong.move?.x ?? 0)) / 18),
      // Die Nachbarn drehen sich um, wo er auftaucht
      chars: (i) => {
        let turn = 0;
        let jump = 0;
        seen.forEach((p) => {
          const d = i - p.gap;
          turn += p.up * Math.max(0, 1 - Math.abs(d) / 5) * Math.sign(d) * 13;
          jump += hop((t - p.at) / 0.24, Math.max(0, 4 - Math.abs(d) * 1.3));
        });
        return { move: move(0, jump * 0.5, turn) };
      },
      art: back
        ? {
            back: `<clipPath id="wort-${g.id}"><rect x="0" y="-20" width="900" height="${TOP + 19.2}"/></clipPath><g clip-path="url(#wort-${g.id})">${back}</g>`,
          }
        : null,
    };
  },
};

export { head, line, star, runAway };
export const MORE = { angeln, zauber, boxen, welle, gross, korb, seil, maler, vielfrass, versteck };
