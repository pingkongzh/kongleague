// Kong jongliert, der Ball fällt ihm herunter, er springt hinterher, und bei beiden geht der Fallschirm auf. Der
// Schläger trudelt hinterher, auch er bekommt einen Schirm. Der leere Flieger zieht später klein in der Ferne vorbei. Dann
// sinken alle drei hinter die Bordkarte, Kong fliegt von links wieder herein, und die Geschichte beginnt von vorne.
// Hier steht nur, wer wann wo ist (gezeichnet wird in `startScene.js`). Masse in Pixeln der Vorlage, Zeiten in Sekunden.

/** So lange jongliert Kong, bevor ihm der Ball herunterfällt: eine Jonglier-Runde, das sind vier Schläge. */
export const STORY_START = 3;

const CYCLE = 3;
/** Drei kleine und ein hoher Ball pro Runde. */
const THROWS = [
  { at: 0, length: 0.65, x: 0 },
  { at: 0.65, length: 0.65, x: 4 },
  { at: 1.3, length: 0.65, x: -3 },
  { at: 1.95, length: 1.05, x: 2 },
];
/** Beim Öffnen der Seite beginnt die Geschichte beim dritten Schlag: Der Ball fällt schon nach zwei Schlägen. */
export const FIRST_MOMENT = THROWS[2].at;
const GRAVITY = 1150;
const BLADE = { x: 525, y: 551 };
/** So weit liegt die Ballmitte beim Treffer über der Mitte des Schlägerblatts. */
const ON_BLADE = 14.5;

const JUMP = 1.7;
const PLANE_LEAVES = 1.9;
/** So lange dauert es, bis auch die Fäden aus dem Bild sind. */
const PLANE_GONE = 1.2;
/** Danach zieht der Flieger einmal ohne Pilot in der Ferne vorbei. */
const FAR_PLANE = { from: 10, length: 7, size: 0.28 };
/** Höchster Punkt des Sprungs, danach kippt Kong kopfüber in den Sturzflug. */
const PEAK = 2.2;
/** Ab hier kommt der Ball im Fallen wieder ins Bild, neben Kong. */
const BALL_BESIDE = 3.1;
const KONG_CHUTE = 5.6;
const BALL_CHUTE = 5.95;
const BESIDE = { x: 668, y: 735 };
/** Kongs Höhe am Fallschirm gegenüber seinem Platz im Cockpit. */
const FLOAT_HEIGHT = -60;
/** Im Sturzflug bleibt Kong im Bild stehen, das Tempo zeigen Fahrtlinien und Wolken. */
const DIVE_HEIGHT = -125;

const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => u * u * (3 - 2 * u);
const ramp = (t, from, to) => smooth(clamp((t - from) / (to - from)));
const mix = (a, b, u) => a + (b - a) * u;
const wrap = (t) => ((t % CYCLE) + CYCLE) % CYCLE;

/** Ausschlag des Schlägers: kurz vor dem Treffer tiefer, dann ein Stups nach oben. */
function push(t) {
  const c = wrap(t);
  let y = 0;
  for (const { at, length } of THROWS) {
    for (const turn of [-CYCLE, 0, CYCLE]) {
      const d = c - at - turn;
      y +=
        (length > 1 ? 1.7 : 1) *
        (-7 * Math.exp(-(((d - 0.05) / 0.085) ** 2)) + 4 * Math.exp(-(((d + 0.13) / 0.09) ** 2)));
    }
  }
  return y;
}

/** Hand, Schläger und Ball beim Jonglieren. */
export function juggle(t) {
  const c = wrap(t);
  let i = THROWS.length - 1;
  while (THROWS[i].at > c) i--;
  const now = THROWS[i];
  const next = THROWS[(i + 1) % THROWS.length];
  const since = c - now.at;
  const u = since / now.length;
  const lift = (GRAVITY / 2) * since * (now.length - since);
  return {
    hand: push(t),
    bladeX: BLADE.x + mix(now.x, next.x, smooth(u)),
    bladeY: BLADE.y + push(t),
    ball: {
      x: BLADE.x + mix(now.x, next.x, u),
      y: BLADE.y - ON_BLADE + mix(push(now.at), push(next.at), u) - lift,
    },
  };
}

const START = { x: BLADE.x, y: BLADE.y - ON_BLADE + push(0) };

function ballInStory(s) {
  if (s < BALL_BESIDE) {
    // Abgerutscht: kleiner Hüpfer nach vorne, dann am Flieger vorbei in die Tiefe
    return { x: START.x + 105 * s, y: START.y - 430 * s + (GRAVITY / 2) * s * s, chute: 0 };
  }
  // Kong holt ihn im Sturzflug ein. Geht Kongs Schirm auf, fällt der Ball noch kurz weiter, dann öffnet sich auch seiner.
  const caughtUp = BESIDE.y + 1400 * Math.exp(-3.5 * (s - BALL_BESIDE)) + 7 * Math.sin(s * 9);
  if (s < KONG_CHUTE) return { x: BESIDE.x + 6 * Math.sin(s * 7), y: caughtUp, chute: 0 };
  const x = mix(BESIDE.x, 725 + 16 * Math.sin((s - BALL_CHUTE) * 0.9), ramp(s, KONG_CHUTE, BALL_CHUTE + 1));
  if (s < BALL_CHUTE) return { x, y: caughtUp + 900 * (s - KONG_CHUTE) ** 2, chute: 0 };
  const u = s - BALL_CHUTE;
  const from = BESIDE.y + 7 * Math.sin(BALL_CHUTE * 9) + 900 * (BALL_CHUTE - KONG_CHUTE) ** 2;
  return { x, y: 615 + (from - 615) * Math.exp(-4.2 * u) + 14 * Math.sin(u * 1.3) + sunk(s), chute: clamp(u / 0.2) };
}

// Der Schläger rutscht Kong beim Sprung aus der Hand und bleibt über ihm zurück. Hängen Kong und der Ball an ihren
// Schirmen, kommt er von oben hinterhergetrudelt, und auch bei ihm geht ein Schirm auf.
const PADDLE = { lost: 1.95, back: 7, chute: 7.85, x: 930, y: 630 };
function paddleInStory(s) {
  const { lost, back, chute, x, y } = PADDLE;
  if (s < lost) return null;
  if (s < back) {
    const v = s - lost;
    if (v > 1.2) return null;
    return {
      x: 532 + 190 * v,
      y: 418 - 480 * v - 500 * v * v,
      turn: Math.PI / 2 - 0.1 + 9 * v,
      flat: mix(0.37, 1, ramp(v, 0, 0.25)),
      chute: 0,
    };
  }
  const fall = Math.min(s, chute) - back;
  const before = -250 + 700 * fall + 500 * fall * fall;
  const px = mix(790, x, ramp(s, back + 0.3, chute + 1.3));
  if (s < chute) return { x: px, y: before, turn: -10 * (chute - s), flat: 1, chute: 0 };
  const u = s - chute;
  const gap = before - y;
  const jerk = Math.exp(-5 * u) * (gap * Math.cos(6 * u) + ((700 + 1000 * fall + 5 * gap) / 6) * Math.sin(6 * u));
  return {
    x: px + 12 * Math.sin(u * 0.8),
    y: y + jerk + 12 * clamp(u / 2) * Math.sin(u * 1.2) + sunk(s),
    turn: Math.exp(-2.6 * u) * 0.9 * Math.sin(5 * u) + 0.07 * clamp(u) * Math.sin(u * 1.7),
    flat: 1,
    chute: clamp(u / 0.2),
  };
}

const diveHeight = (s) => mix(-181, DIVE_HEIGHT, ramp(s, PEAK, 3)) + 5 * Math.sin((s - PEAK) * 8) * ramp(s, 3, 3.5);

// --- Endlosschlaufe: Kong, Ball und Schläger sinken hinter die Bordkarte, dann fliegt Kong von links wieder herein.
export const LOOP = 25.8;
const SINK = { from: 16.3, to: 18.6, slow: 8, fast: 330 };
/** So weit sind alle drei am Schirm schon gesunken: erst fast gar nicht, am Schluss zügig. */
function sunk(s) {
  const u = clamp((s - SINK.from) / (SINK.to - SINK.from));
  const length = SINK.to - SINK.from;
  const gained = length * (u ** 3 - u ** 4 / 2) + Math.max(0, s - SINK.to);
  return SINK.slow * Math.max(0, s - 7.5) + SINK.fast * gained;
}
/**
 * Der Anflug reicht über das Ende der Schlaufe hinaus: Mit der neuen Runde kommt Kong ins Bild, nach seinen vier Schlägen
 * ist der Flieger an seinem Platz. Beim Öffnen der Seite ist er schon da.
 */
const RETURN = { from: 24.6, length: 4.2 };

/** Abstand von Kong zu seinem Platz im Cockpit, nach unten positiv. */
function kongHeight(s) {
  if (s < JUMP) return 9 * ramp(s, JUMP - 0.25, JUMP);
  if (s < PEAK) return 9 - 755 * (s - JUMP) + 750 * (s - JUMP) ** 2;
  if (s < KONG_CHUTE) return diveHeight(s);
  // Der Schirm geht auf und reisst ihn nach oben, danach schwebt er
  const u = s - KONG_CHUTE;
  const swing = Math.exp(-4 * u) * ((diveHeight(KONG_CHUTE) - FLOAT_HEIGHT) * Math.cos(5 * u) - 330 * Math.sin(5 * u));
  return FLOAT_HEIGHT + swing + 12 * clamp(u / 2) * Math.sin(u * 1.1) + sunk(s);
}

function planeInStory(s) {
  const away = Math.max(0, s - PLANE_LEAVES);
  if (away < PLANE_GONE) return { x: 1300 * away ** 2, y: -60 * away ** 2, size: 1 };
  const u = (s - FAR_PLANE.from) / FAR_PLANE.length;
  if (u < 0 || u > 1) return null;
  return { x: mix(-800, 830, u), y: mix(60, 0, u), size: FAR_PLANE.size };
}

/**
 * Stand zur Zeit t. `plane` ist der Abstand zur Ausgangslage, oder null, wenn der Flieger nicht im Bild ist. `look` heisst,
 * wie sehr Kong dem Flieger statt dem Ball nachschaut. `air` ist 0 im Cockpit und 1 in der Luft, `inside`
 * heisst, dass der Rand des Cockpits Kong verdeckt, `chute` geht von 0 (zu) bis 1 (offen). `turn` ist Kongs Drehung, `sway` die des Schirms.
 */
export function storyAt(time) {
  const round = Math.floor(time / LOOP);
  const t = time - round * LOOP;
  const back = t >= RETURN.from;
  if (t < STORY_START || back) {
    const flown = t - RETURN.from + (back ? 0 : LOOP);
    const left = back || round > 0 ? 1 - clamp(flown / RETURN.length) : 0;
    const { ball, ...paddle } = juggle(back ? t - LOOP : t);
    return {
      // Kommt schnell herein und bremst sanft auf seinen Platz ab, am Anfang etwas tiefer
      enter: { x: -1300 * left ** 3, y: 110 * left ** 2 * (3 - 2 * left) },
      plane: { x: 0, y: 0, size: 1 },
      kong: { x: 0, y: 0, turn: 0, sway: 0, air: 0, inside: true, chute: 0, falling: 0, look: 0 },
      paddle,
      ball: { ...ball, air: 0, chute: 0 },
    };
  }

  const s = t - STORY_START;
  // Die Hand schwingt nach dem letzten Treffer aus
  const hand = push(s) * (1 - ramp(s, 0.15, 0.4));
  const u = Math.max(0, s - KONG_CHUTE);
  const { from, length } = FAR_PLANE;
  const hanging = clamp(u / 0.3);
  const sway = hanging * (0.05 * Math.cos(u * 1.5) + 0.2 * Math.exp(-1.6 * u) * Math.cos(u * 3.1));
  const dive = ramp(s, 1.95, 2.8) * (1 - ramp(u, 0.05, 0.5));
  const free = paddleInStory(s);
  return {
    free,
    watch: ramp(s, 7.1, 7.4) * (1 - ramp(s, 9.2, 9.8)),
    plane: planeInStory(s),
    kong: {
      // Ohne Flieger rückt Kong etwas zur Mitte
      x: 60 * ramp(s, JUMP, 4) + 14 * Math.sin(u * 0.9) * hanging,
      y: kongHeight(s),
      // Kopfüber, bis ihn der Schirm wieder aufrichtet
      turn: dive * (Math.PI - 0.12 + 0.09 * Math.sin(s * 5)) + sway,
      sway,
      air: ramp(s, JUMP, JUMP + 0.2),
      inside: s < 2.2,
      chute: clamp(u / 0.22),
      falling: ramp(s, PEAK, 2.9) * (1 - ramp(s, KONG_CHUTE, KONG_CHUTE + 0.25)),
      look: ramp(s, from + 1, from + 1.4) * (1 - ramp(s, from + length - 1, from + length - 0.6)),
    },
    paddle: { hand, bladeX: BLADE.x, bladeY: BLADE.y + hand, lost: s >= PADDLE.lost },
    ball: { ...ballInStory(s), air: ramp(s, 0, 0.6) },
  };
}
