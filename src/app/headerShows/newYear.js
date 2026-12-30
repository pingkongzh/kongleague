// Silvester auf dem ganzen Bildschirm: Bei den letzten drei Zahlen bebt die App und ein riesiger Kong taucht auf, bei
// null springt er hoch und trommelt, dazu Feuerwerk, Goldregen und das neue Jahr aus Funken.
// Liegt über der App, ohne Berührungen abzufangen. HeaderBrand.jsx räumt es am Ende weg.
import { poseKong } from '../HeaderKong';
import { CREAM, ORANGE, clamp, between, hop, mix } from './basics';
import { upright } from './upright';

const COUNT_FROM = 10;
const COUNT_START = 0.25;
const BIG_FROM = 3; // ab dieser Zahl zählt der ganze Bildschirm, etwas langsamer
const SMALL_STEP = 0.5;
const BIG_STEP = 0.7;
const BIG_AT = COUNT_START + (COUNT_FROM - BIG_FROM) * SMALL_STEP;
export const ZERO = BIG_AT + BIG_FROM * BIG_STEP;
/** Dauer des Feuerwerks ab null. */
export const AFTER = 6;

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
  { at: 3.3, x: 0.15, y: 0.2, size: 0.45, colors: [ORANGE, GOLD] },
  { at: 3.36, x: 0.85, y: 0.2, size: 0.45, colors: [CREAM, WHITE] },
  { at: 3.45, x: 0.5, y: 0.15, size: 0.6, colors: [GOLD, CREAM] },
  { at: 3.52, x: 0.1, y: 0.55, size: 0.4, colors: [CREAM, ORANGE] },
  { at: 3.58, x: 0.9, y: 0.55, size: 0.4, colors: [ORANGE, GOLD] },
  { at: 3.7, x: 0.5, y: 0.42, size: 0.75, colors: [ORANGE, CREAM] },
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
    const f = clamp((s - 4.2 - r * 0.5) / 1.1);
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

function drawBigCount(c, { value, u }, w, h) {
  const size = Math.min(w * 0.75, h * 0.4, 420);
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
  c.globalAlpha = clamp(u / 0.12) * (1 - clamp((u - 0.82) / 0.18));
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

/** Goldregen: Schnipsel, die sich im Fallen drehen. */
function drawConfetti(c, s, w, h) {
  if (s <= 0.2) return;
  const count = Math.min(150, Math.round(w / 3));
  for (let i = 0; i < count; i += 1) {
    const [a, b, d] = [random(i + 500), random(i + 900), random(i + 1300)];
    const v = (s - 0.2 - a * 2.6) / (2 + b);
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
  const cheer = [40 + 3 * Math.sin(s * 22), -6 + 3 * Math.cos(s * 22)];
  if (s < 0.95 || s > 3.3)
    return { left: cheer, right: cheer, sway: 4 * Math.sin(s * 9), wink: { wink: s > 4 && s < 4.6 } };
  // Er trommelt sich auf die Brust
  const beat = (off) => {
    const v = Math.abs(Math.sin(s * 13 + off));
    return [mix(9, 42, v), mix(56, 46, v)];
  };
  return { left: beat(0), right: beat(Math.PI / 2), sway: 3 * Math.sin(s * 13), look: { dip: -1 } };
}

/** Beben in Pixeln: Jede grosse Zahl schlägt stärker ein als die letzte, am stärksten die Null. */
function quakeAt(t) {
  const hits = [0, 1, 2, 3].map((n) => ({ at: BIG_AT + n * BIG_STEP, force: [4, 7, 10, 16][n] }));
  const hit = hits.filter((x) => t >= x.at).pop();
  if (!hit) return null;
  const u = (t - hit.at) / 0.45;
  if (u >= 1) return null;
  const force = hit.force * (1 - u) ** 2;
  return [Math.sin(u * 31) * force * 0.5, Math.cos(u * 26) * force];
}

/** Legt die Bühne über die App. Eine Berührung blendet sie aus, damit man sofort weitermachen kann. */
export function openStage(year, headerBottom, logo) {
  const [w, h] = [window.innerWidth, window.innerHeight];
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  if (!c) return null;
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * sharp;
  canvas.height = h * sharp;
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

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.dataset.stage = '';
  stage.style.cssText = `position:fixed;top:0;left:0;width:${w}px;height:${h}px;overflow:hidden;z-index:90;pointer-events:none;transition:opacity .25s`;
  stage.append(canvas, giant);
  const app = document.getElementById('root');
  let skipped = false;
  const skip = () => {
    skipped = true;
    stage.style.opacity = '0';
    if (app) app.style.transform = '';
  };
  window.addEventListener('pointerdown', skip);
  document.body.append(stage);
  const yearText = yearDots(String(year), w, h, Math.min(w * 0.35, h * 0.4, 260));

  return {
    draw(t) {
      if (skipped) return;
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
      if (count?.big) drawBigCount(c, count, w, h);
      c.globalCompositeOperation = 'lighter';
      ROCKETS.forEach((rocket, i) => drawRocket(c, s, rocket, i, w, h));
      c.globalCompositeOperation = 'source-over';
      drawConfetti(c, s, w, h);
      drawYear(c, s, yearText, w, h);
      if (s > 0 && s < 0.3) {
        c.globalAlpha = 0.5 * (1 - s / 0.3);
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
