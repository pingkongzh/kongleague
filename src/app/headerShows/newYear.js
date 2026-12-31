// Silvester auf dem ganzen Bildschirm: Bei den letzten drei Zahlen bebt die App und ein riesiger Kong taucht auf, bei
// null springt er hoch und trommelt, dazu Feuerwerk, Goldregen und das neue Jahr aus Funken. Zum Schluss schmettert er
// einen Ball in den Bildschirm, bis das Glas springt.
// Liegt über der App, ohne Berührungen abzufangen. HeaderBrand.jsx räumt es am Ende weg.
import { poseKong } from '../HeaderKong';
import { CREAM, ORANGE, clamp, between, hop, mix } from './basics';
import { upright } from './upright';

const COUNT_FROM = 10;
const COUNT_START = 0.25;
const BIG_FROM = 3; // ab dieser Zahl zählt der ganze Bildschirm, etwas langsamer
const SMALL_STEP = 0.5;
const BIG_STEP = 0.85;
const BIG_AT = COUNT_START + (COUNT_FROM - BIG_FROM) * SMALL_STEP;
export const ZERO = BIG_AT + BIG_FROM * BIG_STEP;
/** Dauer des Feuerwerks ab null. */
export const AFTER = 7.6;
const SMASH = 3.75; // Schläger trifft den Ball
const CRASH = SMASH + 0.38; // Ball trifft das Glas

export const popIn = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);

/** Zahl zur Zeit `t`: `u` läuft pro Zahl von 0 bis 1, `big` heisst über den ganzen Bildschirm. */
export function countAt(t) {
  if (t <= COUNT_START || t >= ZERO) return null;
  const big = t >= BIG_AT;
  const steps = big ? (t - BIG_AT) / BIG_STEP : (t - COUNT_START) / SMALL_STEP;
  const n = Math.floor(steps);
  return { value: (big ? BIG_FROM : COUNT_FROM) - n, u: steps - n, big };
}

const WHITE = '#FFFFFF';
const GOLD = '#F2B36B';
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** Fester Zufall, damit jedes Bild gleich ausfällt. */
const random = (i) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

// Wann (ab null) und wo eine Rakete platzt, in Anteilen des Bildschirms. `size`: Anteil der Breite
const ROCKETS = [
  { at: 0.3, x: 0.2, y: 0.24, size: 0.34, colors: [ORANGE, GOLD] },
  { at: 0.5, x: 0.82, y: 0.2, size: 0.38, colors: [CREAM, WHITE] },
  { at: 0.85, x: 0.5, y: 0.7, size: 0.4, colors: [ORANGE, CREAM] },
  { at: 1.15, x: 0.13, y: 0.62, size: 0.3, colors: [CREAM, GOLD] },
  { at: 1.35, x: 0.88, y: 0.64, size: 0.34, colors: [ORANGE, GOLD] },
  { at: 1.7, x: 0.45, y: 0.19, size: 0.42, colors: [CREAM, ORANGE] },
  { at: 2.05, x: 0.76, y: 0.78, size: 0.34, colors: [GOLD, WHITE] },
  { at: 2.2, x: 0.2, y: 0.8, size: 0.36, colors: [ORANGE, CREAM] },
  { at: 2.5, x: 0.3, y: 0.3, size: 0.44, colors: [ORANGE, GOLD] },
  { at: 2.65, x: 0.74, y: 0.28, size: 0.48, colors: [CREAM, ORANGE] },
  // Schlussbouquet
  { at: 4.2, x: 0.15, y: 0.2, size: 0.45, colors: [ORANGE, GOLD] },
  { at: 4.28, x: 0.85, y: 0.2, size: 0.45, colors: [CREAM, WHITE] },
  { at: 4.4, x: 0.5, y: 0.15, size: 0.6, colors: [GOLD, CREAM] },
  { at: 4.5, x: 0.1, y: 0.55, size: 0.4, colors: [CREAM, ORANGE] },
  { at: 4.6, x: 0.9, y: 0.55, size: 0.4, colors: [ORANGE, GOLD] },
  { at: 4.8, x: 0.5, y: 0.42, size: 0.75, colors: [ORANGE, CREAM] },
];
const YEAR_Y = 0.35; // Höhe der Jahreszahl und der grossen Zahlen
const RISE = 0.75; // so lange steigt eine Rakete
const GLOW = 1.6; // so lange leuchtet sie nach

function strokeLine(c, x1, y1, x2, y2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

function drawRocket(c, s, rocket, index, w, h) {
  const reach = Math.min(rocket.size * w, 260);
  const [x, y] = [rocket.x * w, rocket.y * h];
  const up = (s - rocket.at + RISE) / RISE;
  if (up > 0 && up < 1) {
    const at = (v) => h + 10 + (y - h - 10) * (1 - (1 - v) ** 2);
    c.globalAlpha = 0.9;
    c.strokeStyle = CREAM;
    c.lineWidth = 2.5;
    strokeLine(c, x, at(Math.max(0, up - 0.09)), x, at(up));
    return;
  }
  const u = (s - rocket.at) / GLOW;
  if (u <= 0 || u >= 1) return;
  const count = 96;
  const place = (i, v) => {
    const angle = ((i + random(i + index * 90)) / count) * 2 * Math.PI;
    const far = reach * (0.25 + 0.75 * Math.sqrt(random(i * 3 + index))) * (1 - (1 - v) ** 4);
    return [x + Math.cos(angle) * far, y + Math.sin(angle) * far + 90 * v * v];
  };
  for (let i = 0; i < count; i += 1) {
    const flicker = u > 0.5 ? 0.55 + 0.45 * Math.sin(s * 40 + i * 2.4) : 1;
    c.globalAlpha = (1 - clamp((u - 0.35) / 0.65)) * flicker;
    c.strokeStyle = rocket.colors[i % 2];
    c.lineWidth = i % 3 === 0 ? 1.6 : 2.4;
    strokeLine(c, ...place(i, Math.max(0, u - 0.07)), ...place(i, u));
  }
  // Heller Blitz in der Mitte
  if (u < 0.12) {
    c.globalAlpha = 1 - u / 0.12;
    c.fillStyle = WHITE;
    c.beginPath();
    c.arc(x, y, 5 + reach * u, 0, 7);
    c.fill();
  }
}

/** Punkte, aus denen die Jahreszahl besteht. */
function yearDots(year, w, h, fontSize) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(fontSize * 1.2);
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.font = `900 ${fontSize}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(year, w / 2, canvas.height / 2);
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height);
  const step = fontSize / 24;
  const dots = [];
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      if (data[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3] > 128) {
        dots.push({ x, y: h * YEAR_Y - canvas.height / 2 + y });
      }
    }
  }
  return { dots, size: step * 0.36 };
}

function drawYear(c, s, { dots, size }, w, h) {
  if (s <= 0) return;
  dots.forEach((dot, i) => {
    const r = random(i);
    const v = clamp((s - r * 0.12) / 0.55);
    const near = 1 - (1 - v) ** 4;
    // Nach dem Leuchten rieselt die Zahl herunter
    const f = clamp((s - 5.6 - r * 0.5) / 1.1);
    const swing = (1 - v) * 90 * (r - 0.5);
    const x = w / 2 + (dot.x - w / 2) * near + swing + (r - 0.5) * 50 * f;
    const y = h * YEAR_Y + (dot.y - h * YEAR_Y) * near - swing + 260 * f * f;
    c.globalAlpha = (1 - f) * (0.75 + 0.25 * Math.sin(s * 11 + r * 40));
    c.fillStyle = i % 7 === 0 ? WHITE : i % 3 === 0 ? ORANGE : CREAM;
    c.beginPath();
    c.arc(x, y, size * (1 + 0.5 * (1 - v)), 0, 7);
    c.fill();
  });
}

const bigSize = (w, h) => Math.min(w * 0.75, h * 0.4, 420);
const BURST = 0.8; // dann zerspringt die Zahl in Funken

/** Die Zahl `n` (0 = drei) fliegt in Funken auseinander. */
function drawShatter(c, t, n, { dots, size }, w, h) {
  const v = (t - BIG_AT - (n + BURST) * BIG_STEP) / 0.7;
  if (v <= 0 || v >= 1) return;
  const far = 1 + 1.9 * (1 - (1 - v) ** 3);
  c.globalAlpha = 1 - v ** 2;
  dots.forEach((dot, i) => {
    const r = random(i + n * 300);
    const push = 1 + (far - 1) * (0.4 + r);
    c.fillStyle = i % 5 === 0 ? WHITE : i % 3 === 0 ? GOLD : ORANGE;
    c.beginPath();
    c.arc(
      w / 2 + (dot.x - w / 2) * push,
      h * YEAR_Y + (dot.y - h * YEAR_Y) * push + 130 * v * v,
      size * (1.3 - v),
      0,
      7,
    );
    c.fill();
  });
}

/** Bei jeder grossen Zahl schiessen aus beiden Ecken Funkenfontänen hoch, jedes Mal höher. */
function drawFountains(c, t, w, h) {
  for (let n = 0; n < BIG_FROM; n += 1) {
    const since = t - BIG_AT - n * BIG_STEP;
    if (since <= 0 || since >= 1.3) continue;
    for (let i = 0; i < 60; i += 1) {
      const [a, b] = [random(i + n * 60 + 4000), random(i + n * 60 + 4400)];
      const v = (since - 0.35 * b) / 0.9;
      if (v <= 0 || v >= 1) continue;
      const side = i % 2 ? 1 : -1;
      const top = h * (0.34 + 0.13 * n) * (0.6 + 0.4 * a);
      const at = (k) => [
        (side > 0 ? 0 : w) + side * w * (0.05 + 0.34 * b * a) * k,
        h - top * (1 - (1 - 1.55 * k) ** 2),
      ];
      c.globalAlpha = 1 - v ** 2;
      c.strokeStyle = [ORANGE, GOLD, CREAM][i % 3];
      c.lineWidth = 2.4;
      strokeLine(c, ...at(Math.max(0, v - 0.05)), ...at(v));
    }
  }
}

function drawBigCount(c, { value, u }, w, h) {
  const size = bigSize(w, h);
  const [x, y] = [w / 2, h * YEAR_Y];
  const ring = clamp(u / 0.8);
  c.globalAlpha = (1 - ring) * 0.8;
  c.strokeStyle = CREAM;
  c.lineWidth = 6 * (1 - ring) + 1;
  c.beginPath();
  c.arc(x, y, size * (0.35 + 0.55 * ring), 0, 7);
  c.stroke();
  // Schlägt gross ein und wird zum Schluss kleiner
  const scale = 1 + 1.4 * (1 - clamp(u / 0.22)) ** 2 - 0.12 * clamp((u - 0.75) / 0.25);
  c.globalAlpha = u > BURST ? 0 : clamp(u / 0.12);
  c.fillStyle = ORANGE;
  c.font = `900 ${size * scale}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(String(value), x, y + size * scale * 0.36);
}

/** Strahlen hinter Kong, sie drehen sich langsam. */
function drawRays(c, s, x, y, w, h) {
  const shine = between(s, 0.05, 0.4) * (1 - between(s, AFTER - 1.6, AFTER - 1));
  if (shine <= 0) return;
  const far = Math.hypot(w, h);
  c.globalAlpha = 0.17 * shine;
  c.fillStyle = ORANGE;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * 2 * Math.PI + s * 0.25;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a - 0.13) * far, y + Math.sin(a - 0.13) * far);
    c.lineTo(x + Math.cos(a + 0.13) * far, y + Math.sin(a + 0.13) * far);
    c.fill();
  }
}

/** Glut, die bis null immer dichter vom unteren Rand aufsteigt. */
function drawEmbers(c, t, w, h) {
  if (t < 0.8 || t > ZERO + 0.6) return;
  const count = Math.round(46 * between(t, 0.8, ZERO - 0.5));
  for (let i = 0; i < count; i += 1) {
    const [a, b] = [random(i + 2000), random(i + 2400)];
    const v = (t * (0.35 + 0.35 * a) + b) % 1;
    c.globalAlpha = (1 - v) * (0.6 + 0.4 * Math.sin(t * 13 + i * 2)) * (1 - between(t, ZERO, ZERO + 0.6));
    c.fillStyle = i % 3 === 0 ? GOLD : ORANGE;
    const size = 2 + 2.5 * a;
    c.fillRect(random(i + 2800) * w + Math.sin(t * 2 + i) * 14, h - v * h * 0.6, size, size);
  }
}

/** Pingpong-Bälle, die durchs Bild hüpfen. */
function drawBalls(c, s, w, h) {
  for (let i = 0; i < 14; i += 1) {
    const [a, b] = [random(i + 3000), random(i + 3300)];
    const v = s - 0.35 - a * 2.4;
    if (v <= 0 || v > 3.2) continue;
    const side = i % 2 ? 1 : -1;
    const x = side > 0 ? -12 + v * w * (0.3 + 0.15 * b) : w + 12 - v * w * (0.3 + 0.15 * b);
    const beat = 0.62 + 0.2 * b;
    const jump = (v / beat) % 1;
    const y = h - 8 - 4 * jump * (1 - jump) * h * (0.42 + 0.2 * b) * 0.84 ** Math.floor(v / beat);
    c.globalAlpha = 1 - between(s, AFTER - 1.2, AFTER - 0.6);
    c.fillStyle = i % 4 === 0 ? ORANGE : CREAM;
    c.beginPath();
    c.arc(x, y, 6.5 + 2 * a, 0, 7);
    c.fill();
  }
}

/** Goldregen: Schnipsel, die sich im Fallen drehen. */
function drawConfetti(c, s, w, h, thin) {
  if (s <= 0.2) return;
  const count = Math.min(150, Math.round(w / 3)) * (thin ? 0.5 : 1);
  for (let i = 0; i < count; i += 1) {
    const [a, b, d] = [random(i + 500), random(i + 900), random(i + 1300)];
    const v = (s - 0.2 - a * 4) / (2 + b);
    if (v <= 0 || v >= 1) continue;
    const turn = Math.cos(s * (5 + 6 * b) + i);
    c.globalAlpha = 1 - between(s, AFTER - 0.8, AFTER - 0.1);
    c.fillStyle = [ORANGE, CREAM, GOLD][i % 3];
    const x = d * w + Math.sin(s * 2 + i) * 18;
    c.fillRect(x - 3.5 * Math.abs(turn), -12 + (h + 24) * v, 7 * Math.abs(turn) + 0.6, 10);
  }
}

/** Wie weit der riesige Kong heraussen ist: Mit jeder Zahl ein Stück, bei null springt er ganz hoch. */
function giantAt(t) {
  const s = t - ZERO;
  const step = (n) => popIn((t - BIG_AT - n * BIG_STEP) / 0.3);
  if (s < 0) return 0.27 * step(0) + 0.17 * step(1) + 0.12 * step(2);
  const out = clamp((s - (AFTER - 1)) / 0.45) ** 2;
  return mix(0.56, 1, popIn(s / 0.35)) + hop(s / 0.6, 0.35) - 1.4 * out + hop((s - (AFTER - 1.25)) / 0.25, 0.1);
}

function giantPose(t) {
  const s = t - ZERO;
  if (s < 0) {
    // Er schaut hinauf zur Zahl, die Fäuste kommen erst bei eins
    const fists = [44, mix(66, 20, popIn((t - BIG_AT - 2 * BIG_STEP) / 0.3))];
    return { left: fists, right: fists, look: { grin: 0, up: -1.5 } };
  }
  // Er wirft den Ball hoch und schmettert ihn nach vorn
  if (s > 2.95 && s < CRASH) {
    const wind = between(s, 2.95, 3.3);
    const hit = between(s, SMASH - 0.13, SMASH);
    const after = between(s, SMASH, SMASH + 0.16);
    const hand = [mix(mix(36, 41, wind), 32, hit) - 26 * after, mix(mix(44, 14, wind), 8, hit) + 34 * after];
    const turn = 28 * wind * (1 - hit) - 140 * after;
    return {
      left: s < SMASH ? [34, 34 - 22 * hop((s - 3.1) / 0.5, 1)] : [40, 50],
      right: hand,
      sway: 7 * wind - 7 * hit - 7 * after,
      look: { grin: 1, up: s < SMASH ? -1.6 : 0 },
      over: `<g transform="translate(${48 + hand[0]} ${hand[1]}) rotate(${turn})"><path d="M0 4 L0 -12" stroke="${CREAM}" stroke-width="6"/><circle cy="-25" r="${16 + 5 * after}" fill="${ORANGE}" stroke="#060708" stroke-width="2.5"/></g>`,
    };
  }
  // Ups: Hände an den Kopf
  if (s >= CRASH && s < CRASH + 0.95) return { left: [25, 12], right: [25, 12], look: { grin: 0, size: 1.06 } };
  const cheer = [40 + 3 * Math.sin(s * 22), -6 + 3 * Math.cos(s * 22)];
  if (s < 0.95 || s > 2.95)
    return { left: cheer, right: cheer, sway: 4 * Math.sin(s * 9), wink: { wink: s > CRASH + 1.3 && s < CRASH + 1.9 } };
  // Er trommelt sich auf die Brust
  const beat = (off) => {
    const v = Math.abs(Math.sin(s * 13 + off));
    return [mix(9, 42, v), mix(56, 46, v)];
  };
  return { left: beat(0), right: beat(Math.PI / 2), sway: 3 * Math.sin(s * 13), look: { dip: -1 } };
}

/** Beben in Pixeln: Jede grosse Zahl schlägt stärker ein als die letzte, am stärksten die Null. */
function quakeAt(t) {
  const hits = [4, 7, 10, 16].map((force, n) => ({ at: BIG_AT + n * BIG_STEP, force }));
  hits.push({ at: ZERO + CRASH, force: 20 });
  const hit = hits.filter((x) => t >= x.at).pop();
  if (!hit) return null;
  const u = (t - hit.at) / 0.45;
  if (u >= 1) return null;
  const force = hit.force * (1 - u) ** 2;
  return [Math.sin(u * 31) * force * 0.5, Math.cos(u * 26) * force];
}

/** Sprünge im Glas rund um den Einschlag, als SVG-Pfad. */
function crackPath(x, y, w, h) {
  const far = Math.hypot(w, h);
  const rays = Array.from({ length: 15 }, (_, i) => {
    const angle = ((i + 0.7 * random(i + 60)) / 15) * 2 * Math.PI;
    return Array.from({ length: 8 }, (__, k) => {
      const a = angle + (random(i * 8 + k + 70) - 0.5) * 0.36;
      const r = 14 + far * 0.75 * (k / 7) ** 1.7;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    });
  });
  const line = (points) => `M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
  const rings = [1, 2, 3].flatMap((k) =>
    rays.flatMap((ray, i) =>
      random(i * 5 + k + 40) > 0.2 + 0.2 * k ? [line([ray[k], rays[(i + 1) % 15][k + (i % 2)]])] : [],
    ),
  );
  return [...rays.map(line), ...rings].join('');
}

/** Legt die Bühne über die App. Eine Berührung blendet sie aus (`onSkip`), damit man sofort weitermachen kann. */
export function openStage(year, headerBottom, logo, onSkip) {
  const [w, h] = [window.innerWidth, window.innerHeight];
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  if (!c) return null;
  let sharp = 0;
  const setSharp = (value) => {
    sharp = value;
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
  };
  setSharp(Math.min(window.devicePixelRatio || 1, 2));
  // Kommt ein Handy nicht nach, zeichnet es gröber und mit weniger Konfetti weiter
  let slow = 0;
  let last = 0;
  const watchSpeed = () => {
    const time = performance.now();
    const took = time - last;
    if (last && took < 400) slow = Math.max(0, slow + (took > 27 ? 1 : -0.5));
    last = time;
    if (slow < 10 || sharp <= 1) return;
    slow = 0;
    setSharp(sharp > 1.5 ? 1.5 : 1);
  };
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';

  // Der riesige Kong: gleicher Kopf wie im Header, der Körper kommt aus upright.js
  const size = Math.min(w * 0.64, h * 0.38, 340);
  const layer = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 36 36');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    return svg;
  };
  const [body, arms, head] = [layer(), layer(), logo.cloneNode(true)];
  head.removeAttribute('aria-label');
  head.setAttribute('class', '');
  head.style.cssText = `position:absolute;top:0;left:0;width:${size}px;height:${size}px;overflow:visible;color:${CREAM}`;
  const giant = document.createElement('div');
  giant.style.cssText = `position:absolute;left:${w / 2 - size * 0.48}px;top:${h - size * 0.97}px;width:${size}px;height:${size}px`;
  giant.append(body, head, arms);

  // Ball und gesprungenes Glas vor allem anderen
  const crash = { x: w * 0.54, y: h * 0.45, r: Math.min(w * 0.19, 120) };
  const front = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  front.setAttribute('viewBox', `0 0 ${w} ${h}`);
  front.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
  const cracks = crackPath(crash.x, crash.y, w, h);
  front.innerHTML = `<g fill="none" stroke-linejoin="round"><path d="${cracks}" stroke="#060708" stroke-width="3.5" opacity=".6" transform="translate(1.5 2)"/><path d="${cracks}" stroke="${WHITE}" stroke-width="1.5"/></g><g><circle r="1" fill="${CREAM}" stroke="#060708" stroke-width=".07"/><path d="M-.72 -.1 A.73 .73 0 0 1 -.1 -.72" fill="none" stroke="${WHITE}" stroke-width=".12" stroke-linecap="round"/></g>`;
  const [glass, ball] = front.children;
  // Ort in Kongs Einheiten (100 = seine Breite) auf dem Bildschirm
  const spot = (x, y) => [w / 2 + (x - 48) * (size / 100), h + (y - 97) * (size / 100)];
  const drawFront = (s) => {
    front.style.display = s < 3.1 || s > CRASH + 2 ? 'none' : '';
    if (s < 3.1 || s > CRASH + 2) return;
    const small = size * 0.045;
    const top = spot(80, -17);
    let [x, y, rx, ry] = [0, 0, small, small];
    if (s < SMASH) {
      const v = (s - 3.1) / (SMASH - 3.1);
      const from = spot(14, 22);
      x = mix(from[0], top[0], v);
      y = mix(from[1], top[1], v) - 4 * v * (1 - v) * size * 0.4;
    } else if (s < CRASH) {
      const v = ((s - SMASH) / (CRASH - SMASH)) ** 2;
      [x, y] = [mix(top[0], crash.x, v), mix(top[1], crash.y, v)];
      rx = mix(small, crash.r, v);
      ry = rx;
    } else {
      // Platt am Glas, dann rutscht er hinunter
      const flat = 0.16 * Math.exp(-(s - CRASH) * 4) * Math.cos((s - CRASH) * 24);
      rx = crash.r * (1.06 + flat);
      ry = crash.r * (0.94 - flat);
      x = crash.x + Math.sin((s - CRASH) * 5) * 3;
      y = crash.y + 12 * (s - CRASH) + (h * 0.9 + crash.r) * clamp((s - CRASH - 0.5) / 0.9) ** 2.6;
    }
    ball.setAttribute('transform', `translate(${x} ${y}) scale(${rx} ${ry})`);
    const fall = clamp((s - CRASH - 1.35) / 0.6);
    glass.setAttribute('opacity', s < CRASH ? 0 : 0.95 * (1 - fall));
    glass.setAttribute('transform', `translate(0 ${h * 0.35 * fall * fall})`);
  };

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.dataset.stage = '';
  stage.style.cssText = `position:fixed;top:0;left:0;width:${w}px;height:${h}px;overflow:hidden;z-index:90;pointer-events:none;transition:opacity .25s`;
  stage.append(canvas, giant, front);
  const app = document.getElementById('root');
  let skipped = false;
  const skip = () => {
    skipped = true;
    stage.style.opacity = '0';
    if (app) app.style.transform = '';
    onSkip?.();
  };
  window.addEventListener('pointerdown', skip);
  document.body.append(stage);
  const digits = [3, 2, 1].map((n) => yearDots(String(n), w, h, bigSize(w, h)));
  const yearText = yearDots(String(year), w, h, Math.min(w * 0.35, h * 0.4, 260));

  return {
    draw(t) {
      if (skipped) return;
      watchSpeed();
      const s = t - ZERO;
      const count = countAt(t);
      c.setTransform(sharp, 0, 0, sharp, 0, 0);
      c.clearRect(0, 0, w, h);
      // Unter dem Header wird es langsam Nacht
      const night = s < 0 ? 0.55 * between(t, 1.5, BIG_AT) + 0.35 * between(t, BIG_AT, BIG_AT + 0.3) : 0.9;
      c.globalAlpha = night * (1 - between(s, AFTER - 1, AFTER - 0.1));
      c.fillStyle = '#050608';
      c.fillRect(0, headerBottom, w, h);
      c.lineCap = 'round';
      drawRays(c, s, w / 2, h - size * 0.8, w, h);
      drawEmbers(c, t, w, h);
      drawFountains(c, t, w, h);
      digits.forEach((digit, n) => drawShatter(c, t, n, digit, w, h));
      if (count?.big) drawBigCount(c, count, w, h);
      c.globalCompositeOperation = 'lighter';
      ROCKETS.forEach((rocket, i) => drawRocket(c, s, rocket, i, w, h));
      c.globalCompositeOperation = 'source-over';
      drawConfetti(c, s, w, h, sharp < 2 && sharp < (window.devicePixelRatio || 1));
      drawBalls(c, s, w, h);
      drawYear(c, s, yearText, w, h);
      const flash = s > CRASH ? 0.6 * (1 - (s - CRASH) / 0.2) : s > 0 ? 1 - s / 0.3 : 0;
      if (flash > 0) {
        c.globalAlpha = 0.5 * flash;
        c.fillStyle = CREAM;
        c.fillRect(0, 0, w, h);
      }
      c.globalAlpha = 1;

      giant.style.display = t < BIG_AT ? 'none' : '';
      if (t >= BIG_AT) {
        const pose = upright({ logo: { x: 0, y: 0 } }, giantPose(t));
        body.innerHTML = pose.back;
        arms.innerHTML = pose.front;
        poseKong(head, { ...pose.kong, hat: 1 });
        giant.style.transform = `translateY(${size * 1.3 * (1 - giantAt(t))}px)`;
      }
      drawFront(s);
      // Nur ganz oben auf der Seite, weiter unten würden angeheftete Teile springen
      const quake = window.scrollY <= 0 && quakeAt(t);
      if (app) app.style.transform = quake ? `translate(${quake[0]}px, ${quake[1]}px)` : '';
    },
    close() {
      window.removeEventListener('pointerdown', skip);
      stage.remove();
      if (app) app.style.transform = '';
    },
  };
}
