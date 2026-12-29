// Animationen im Header: jeden Tag eine andere, nach fünf Tagen von vorne. Am 1. des Monats klappt der alte Monat auf
// den neuen um. Am Schluss liegt der Ball immer neben dem laufenden Monat.
//
// Jede Animation ist eine Funktion von der Zeit (Sekunden) auf ein Bild:
//   ball     Ort und Deckkraft in Pixeln, gemessen von links oben im Schriftzug-Bereich
//   kong     Haltung und Gesicht in den Einheiten des Logos (100 × 102), siehe HeaderKong.jsx
//   letters  Bewegung der Buchstaben K, O und E
//   month    Umklappen der Monatszeile
// `g` sind die gemessenen Orte: logo { x, y }, word { left, right, top }, spot { x, y } (Platz des Balls), end (rechts frei bis).

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (u) => (1 - Math.cos(Math.PI * clamp(u))) / 2;
const between = (t, from, to) => ease((t - from) / (to - from));
const hopAt = (u, height) => (u > 0 && u < 1 ? 4 * height * u * (1 - u) : 0);
const curve = (u, a, b, c, d) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;

const HIDDEN = { x: 0, y: 0, opacity: 0 };
const ROLL_S = 0.9;

/** Wo der Ball rechts vom Schriftzug aufspringt. */
const bounceX = (g) => Math.max(g.spot.x, g.word.right + 9);

/** Aufspringen und zurück zum Monat rollen, `s` Sekunden nach dem ersten Aufprall. */
function rollBack(s, g) {
  const back = clamp(s / ROLL_S);
  const hop = hopAt(s / 0.35, 7) + hopAt((s - 0.35) / 0.2, 2.5);
  return { x: g.spot.x + (bounceX(g) - g.spot.x) * (1 - back) ** 2, y: g.spot.y - hop, opacity: 1 };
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

export const STILL = {
  hipTurn: 0,
  hipX: 0,
  hipY: 0,
  frontTurn: 0,
  tilt: 0,
  face: 0, // Deckkraft von Auge und Mund von der Seite
  wink: false,
  sparkle: 0,
  look: null, // Kopf von vorne: { width, size, dip, grin }
  sideWidth: 1,
};

const sparkleAt = (t, from, to) => (t > from && t < to ? Math.sin(((t - from) / (to - from)) * Math.PI) : 0);

// --- Tag 1: Booty-Aufschlag ---------------------------------------------------------------------------------------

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

// --- Tag 2: Das O springt -----------------------------------------------------------------------------------------

function jumpingO(t) {
  const y = hopAt((t - 0.4) / 0.6, 9) + hopAt((t - 1) / 0.42, 6) + hopAt((t - 1.42) / 0.26, 2.5);
  let [wide, high] = [1, 1];
  if (t > 0.22 && t < 0.4) [wide, high] = [1.12, 0.8];
  if (Math.abs(t - 1) < 0.05 || Math.abs(t - 1.42) < 0.05) [wide, high] = [1.08, 0.86];
  return `translateY(${-y}px) scale(${wide}, ${high})`;
}

const letterO = {
  length: 2.7,
  frame: (t, g) => ({
    ball: t < 0.7 ? HIDDEN : flyOver(t, 0.7, 1, { x: g.word.left + 20.5, y: g.word.top - 8 }, 6, g),
    letters: { O: jumpingO(t) },
  }),
};

// --- Tag 3: Normaler Aufschlag ------------------------------------------------------------------------------------

function swing(t) {
  const u = (t - 0.15) / 0.75;
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.35) return -9 * Math.sin(((u / 0.35) * Math.PI) / 2);
  if (u < 0.6) return -9 + (23 * (u - 0.35)) / 0.25;
  return 14 * (1 - (u - 0.6) / 0.4);
}

const serve = {
  length: 2.4,
  frame: (t, g) => {
    const hand = { x: g.logo.x + 27, y: g.logo.y + 2 };
    return {
      ball: t < 0.4 ? { ...hand, opacity: clamp((t - 0.1) / 0.15) } : flyOver(t, 0.4, 0.95, hand, 14, g),
      kong: { ...STILL, tilt: swing(t) },
    };
  },
};

// --- Tag 4: Ballwechsel -------------------------------------------------------------------------------------------

const RALLY = 0.35; // erster Schlag von K
const FLIGHT = 0.5; // von K zu E und zurück
const LAST = RALLY + 2 * FLIGHT; // K schlägt über E hinaus

function rallyBall(t, g) {
  const left = g.word.left + 5;
  const right = g.word.right - 4;
  const y = g.word.top - 0.5;
  if (t < RALLY) return { x: left, y: y - 14 * (1 - clamp((t - 0.05) / 0.3) ** 2), opacity: t > 0.05 ? 1 : 0 };
  if (t < LAST) {
    const k = (t - RALLY) / FLIGHT;
    const u = k % 1;
    return { x: left + (right - left) * (k < 1 ? u : 1 - u), y: y - hopAt(u, 8), opacity: 1 };
  }
  const u = (t - LAST) / 0.72;
  if (u >= 1) return rollBack(t - LAST - 0.72, g);
  return {
    x: curve(u, left, left + 50, g.word.right + 26, bounceX(g)),
    y: curve(u, y, y - 20, -6, g.spot.y),
    opacity: 1,
  };
}

const rally = {
  length: 3.1,
  frame: (t, g) => {
    const nod = (hit) => Math.sin(clamp((t - RALLY - hit * FLIGHT + 0.1) / 0.3) * Math.PI);
    return {
      ball: rallyBall(t, g),
      letters: { K: `rotate(${14 * Math.max(nod(0), nod(2))}deg)`, E: `rotate(${-14 * nod(1)}deg)` },
    };
  },
};

// --- Tag 5: Kopfball ----------------------------------------------------------------------------------------------

const TURNED = 0.2; // Kong schaut nach vorne
const TURN_BACK = 2.8;
const SIDE = 2.92;

function headerKong(t) {
  const closing = between(t, TURN_BACK, SIDE);
  const dip = (hit) => (t < hit ? between(t, hit - 0.1, hit) : 1 - between(t, hit, hit + 0.2));
  const front = t > TURNED && t < SIDE;
  return {
    ...STILL,
    sideWidth: t <= TURNED ? 1 - 0.75 * between(t, 0.08, TURNED) : 0.25 + 0.75 * between(t, SIDE, SIDE + 0.1),
    look: front && {
      width: (0.25 + 0.75 * between(t, TURNED, TURNED + 0.14)) * (1 - 0.75 * closing),
      size: 1 + 0.22 * between(t, 1.4, 1.6) * (1 - closing),
      dip: 3 * dip(0.85) + 4 * dip(1.2),
      grin: clamp((t - 1.45) / 0.14),
    },
    wink: front && t > 2 && t < 2.45,
    sparkle: sparkleAt(t, 2, 2.55),
  };
}

const headBall = {
  length: 3.1,
  frame: (t, g) => {
    const x = g.logo.x + 8.3;
    const y = g.logo.y - 4.2;
    let ball = HIDDEN;
    if (t >= 1.2) ball = flyOver(t, 1.2, 0.85, { x, y }, 10, g);
    else if (t >= 0.85) ball = { x, y: y - hopAt((t - 0.85) / 0.35, 6), opacity: 1 };
    else if (t >= 0.55) ball = { x, y: -5 + (y + 5) * ((t - 0.55) / 0.3) ** 2, opacity: 1 };
    return { ball, kong: headerKong(t) };
  },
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

// --- Auswahl ------------------------------------------------------------------------------------------------------

export const SHOWS = {
  booty,
  o: letterO,
  aufschlag: serve,
  ballwechsel: rally,
  kopfball: headBall,
  tafel: board,
};
const DAILY = ['booty', 'o', 'aufschlag', 'ballwechsel', 'kopfball'];
const FIRST_DAY = Date.UTC(2027, 0, 2); // Tag 1

/**
 * Animation für heute, oder null. `month`: laufender Monat ('2027-01-01') oder null vor dem Start.
 * Am 1. zeigt der Header den neuen Monat erst nach dem Monatswechsel, so lange wartet die Anzeigetafel.
 */
export function showFor(now, month) {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const isCurrent = month === `${y}-${String(m + 1).padStart(2, '0')}-01`;
  if (!month) return null;
  if (d === 1) return isCurrent ? 'tafel' : null;
  const day = Math.round((Date.UTC(y, m, d) - FIRST_DAY) / 864e5);
  return DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length];
}

const STORE_KEY = 'kongleague_kong_serve';
let shownOn = null; // falls sich nichts speichern lässt

const dayOf = (now) => `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

/** Einmal pro Tag und Gerät. */
export function shownToday(now = new Date()) {
  if (shownOn === dayOf(now)) return true;
  try {
    return window.localStorage.getItem(STORE_KEY) === dayOf(now);
  } catch {
    return false;
  }
}

export function rememberShow(now = new Date()) {
  shownOn = dayOf(now);
  try {
    window.localStorage.setItem(STORE_KEY, shownOn);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}
