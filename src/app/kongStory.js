// Kong jongliert, der Ball fällt ihm herunter, er springt hinterher, und bei beiden geht der Fallschirm auf. Der Flieger
// fliegt allein weiter und zieht später klein in der Ferne vorbei, Kong und der Ball schweben ruhig am Himmel. Das läuft einmal pro Öffnen der Seite.
// Hier steht nur, wer wann wo ist (gezeichnet wird in `startScene.js`). Masse in Pixeln der Vorlage, Zeiten in Sekunden.

/** So lange jongliert Kong, bevor ihm der Ball herunterfällt: zwei ganze Jonglier-Runden. */
export const STORY_START = 6;

const CYCLE = 3;
/** Drei kleine und ein hoher Ball pro Runde. */
const THROWS = [
  { at: 0, length: 0.65, x: 0 },
  { at: 0.65, length: 0.65, x: 4 },
  { at: 1.3, length: 0.65, x: -3 },
  { at: 1.95, length: 1.05, x: 2 },
];
const GRAVITY = 1150;
const BLADE = { x: 525, y: 551 };
/** So weit liegt die Ballmitte beim Treffer über der Mitte des Schlägerblatts. */
const ON_BLADE = 14.5;

const JUMP = 1.7;
const PLANE_LEAVES = 1.9;
/** So lange dauert es, bis auch die Fäden aus dem Bild sind. */
const PLANE_GONE = 1.2;
/** Danach zieht der Flieger einmal ohne Pilot in der Ferne vorbei. */
const FAR_PLANE = { from: 7.5, length: 7, size: 0.28 };
const KONG_CHUTE = 2.85;
const BALL_CHUTE = 3.3;
/** Kongs Höhe am Fallschirm gegenüber seinem Platz im Cockpit. */
const FLOAT_HEIGHT = -60;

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
  if (s < BALL_CHUTE) {
    // Abgerutscht: kleiner Hüpfer nach vorne, dann am Flieger vorbei in die Tiefe
    return { x: START.x + 105 * s, y: START.y - 430 * s + (GRAVITY / 2) * s * s, chute: 0 };
  }
  const u = s - BALL_CHUTE;
  return { x: 725 + 16 * Math.sin(u * 0.9), y: 615 + 1105 * Math.exp(-4.2 * u) + 14 * Math.sin(u * 1.3), chute: 1 };
}

/** Abstand von Kong zu seinem Platz im Cockpit, nach unten positiv. */
function kongHeight(s) {
  if (s < JUMP) return 9 * ramp(s, JUMP - 0.25, JUMP);
  if (s < KONG_CHUTE) return 9 - 755 * (s - JUMP) + 750 * (s - JUMP) ** 2;
  // Der Schirm geht auf: noch ein Stück tiefer, dann reisst es ihn nach oben, danach schwebt er
  const u = s - KONG_CHUTE;
  const swing = Math.exp(-4 * u) * (193 * Math.cos(5 * u) + 350 * Math.sin(5 * u));
  return FLOAT_HEIGHT + swing + 12 * clamp(u / 2) * Math.sin(u * 1.1);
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
 * heisst, dass der Rand des Cockpits Kong verdeckt, `chute` geht von 0 (zu) bis 1 (offen).
 */
export function storyAt(t) {
  if (t < STORY_START) {
    const { ball, ...paddle } = juggle(t);
    return {
      plane: { x: 0, y: 0, size: 1 },
      kong: { x: 0, y: 0, turn: 0, air: 0, inside: true, chute: 0, falling: 0, look: 0 },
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
  return {
    plane: planeInStory(s),
    kong: {
      // Ohne Flieger rückt Kong etwas zur Mitte
      x: 60 * ramp(s, JUMP, KONG_CHUTE + 1) + 14 * Math.sin(u * 0.9) * hanging,
      y: kongHeight(s),
      turn:
        0.2 * ramp(s, 2.1, KONG_CHUTE) * (1 - hanging) +
        hanging * (0.05 * Math.cos(u * 1.5) + 0.2 * Math.exp(-1.6 * u) * Math.cos(u * 3.1)),
      air: ramp(s, JUMP, JUMP + 0.2),
      inside: s < 2.2,
      chute: clamp(u / 0.22),
      falling: ramp(s, JUMP, 2.3) * (1 - ramp(s, KONG_CHUTE, KONG_CHUTE + 0.25)),
      look: ramp(s, from + 1, from + 1.4) * (1 - ramp(s, from + length - 1, from + length - 0.6)),
    },
    paddle: { hand, bladeX: BLADE.x, bladeY: BLADE.y + hand },
    ball: { ...ballInStory(s), air: ramp(s, 0, 0.6) },
  };
}
