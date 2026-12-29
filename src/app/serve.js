// Booty-Aufschlag im Header: Kong wackelt, der Ball fällt ihm auf den Hintern und fliegt mit einem Hüftschwung über
// KONGLEAGUE. Rechts davon springt er auf und rollt zurück zum Monat. Danach schaut Kong nach vorne, grinst und
// zwinkert. Von der Seite hat er kein Gesicht, am Anfang und am Schluss ist er das normale Logo.
// Der Ort des Balls ist in Pixeln gemessen vom Platz neben dem Monat (0, 0), y nach unten.
// Alles zu Kong gilt in den Einheiten des Logos (100 × 102).

export const SERVE_S = 3;

const DROP = 0.7; // Ball fällt von oben
const HIT = 1.05; // trifft auf den Hintern
const LANDED = 1.9; // erster Aufsprung rechts vom Schriftzug
const RESTED = 2.8; // Ball liegt beim Monat
const TURN = 1.38; // Kopf dreht nach vorne
const FRONT = 1.48;
const GRIN = 1.62;
const WINK = 2.05;
const WINK_END = 2.5;
const TURN_BACK = 2.72;
const SIDE = 2.84;

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (u) => (1 - Math.cos(Math.PI * clamp(u))) / 2;
const between = (t, from, to) => ease((t - from) / (to - from));
const hopAt = (u, height) => 4 * height * u * (1 - u);

/** Ort des Balls nach `t` Sekunden. `hip`: über dem Hintern, `bounceX`: Aufsprung rechts vom Schriftzug. */
export function ballAt(t, { hip, bounceX }) {
  if (t < DROP) return { x: hip.x, y: hip.y - 25, visible: false };
  if (t < HIT) return { x: hip.x, y: hip.y - 25 * (1 - ((t - DROP) / (HIT - DROP)) ** 2), visible: true };
  if (t < LANDED) {
    const u = (t - HIT) / (LANDED - HIT);
    const curve = (a, b, c, d) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
    return {
      x: curve(hip.x, hip.x + 2, bounceX + 25, bounceX),
      y: curve(hip.y, hip.y - 28, hip.y - 32, 0),
      visible: true,
    };
  }
  const s = t - LANDED;
  const back = clamp(s / (RESTED - LANDED));
  const hop = s < 0.35 ? hopAt(s / 0.35, 7) : s < 0.55 ? hopAt((s - 0.35) / 0.2, 2.5) : 0;
  return { x: bounceX * (1 - back) ** 2, y: 0 - hop, visible: true };
}

// Zeit, Hinterteil: Drehung, x, y, Vorderteil: Drehung
const MOVES = [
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

function bodyAt(t) {
  const next = MOVES.findIndex((m) => t < m[0]);
  if (next <= 0) return [0, 0, 0, 0];
  const a = MOVES[next - 1];
  const b = MOVES[next];
  const u = between(t, a[0], b[0]);
  return a.slice(1).map((v, i) => v + (b[i + 1] - v) * u);
}

/** Haltung und Gesicht von Kong nach `t` Sekunden. */
export function kongAt(t) {
  const [hipTurn, hipX, hipY, frontTurn] = bodyAt(t);
  const front = t > FRONT && t <= SIDE;
  const closing = between(t, TURN_BACK, SIDE);
  const grin = clamp((t - GRIN) / 0.16);
  return {
    hipTurn,
    hipX,
    hipY,
    frontTurn,
    front, // Kopf von vorne statt von der Seite
    sideWidth: t > SIDE ? 0.25 + 0.75 * between(t, SIDE, SIDE + 0.1) : 1 - 0.75 * between(t, TURN, FRONT),
    frontWidth: (0.25 + 0.75 * between(t, FRONT, FRONT + 0.14)) * (1 - 0.75 * closing),
    size: 1 + 0.22 * between(t, FRONT, FRONT + 0.2) * (1 - closing),
    grin: grin * (1.4 - 0.4 * grin),
    wink: front && t > WINK && t < WINK_END,
    sparkle: t > WINK && t < WINK_END + 0.1 ? Math.sin(((t - WINK) / (WINK_END + 0.1 - WINK)) * Math.PI) : 0,
  };
}

const STORE_KEY = 'kongleague_kong_serve';
let servedOn = null; // falls sich nichts speichern lässt

const dayOf = (now) => `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

/** Kong schlägt nur beim ersten Öffnen am Tag auf. */
export function servedToday(now = new Date()) {
  if (servedOn === dayOf(now)) return true;
  try {
    return window.localStorage.getItem(STORE_KEY) === dayOf(now);
  } catch {
    return false;
  }
}

export function rememberServe(now = new Date()) {
  servedOn = dayOf(now);
  try {
    window.localStorage.setItem(STORE_KEY, servedOn);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}
