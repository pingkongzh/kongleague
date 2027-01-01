// Kong jongliert, der Ball fällt ihm herunter, er springt hinterher, und bei beiden geht der Fallschirm auf.
// Hier steht nur, wer wann wo ist (gezeichnet wird in `startScene.js`). Masse in Pixeln der Vorlage, Zeiten in Sekunden.

/** Erste Geschichte nach 6 s, danach jongliert Kong jeweils 27 s lang in Ruhe. Beides geht in der Jonglier-Runde auf. */
export const FIRST_STORY = 6;
export const STORY_LENGTH = 9;
export const REST = 27;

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
const KONG_CHUTE = 2.85;
const BALL_CHUTE = 3.3;
const PLANE_RETURNS = 5;
const PLANE_BACK = 6.9;
const KONG_DROPS = 7;
const KONG_SEATED = 7.4;
const BALL_DROPS = 8.66;
const FLOAT_HEIGHT = -120;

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
  const hover = { x: 655 + 12 * Math.sin(u * 1.7), y: 555 + 1165 * Math.exp(-4.2 * u) + 9 * Math.sin(u * 2.3) };
  const home = ramp(s, KONG_SEATED - 0.2, BALL_DROPS);
  const height = (GRAVITY / 2) * (STORY_LENGTH - BALL_DROPS) ** 2;
  if (s < BALL_DROPS) {
    return { x: mix(hover.x, START.x, home), y: mix(hover.y, START.y - height, home), chute: 1 };
  }
  return { x: START.x, y: START.y - height + (GRAVITY / 2) * (s - BALL_DROPS) ** 2, chute: 0 };
}

/** Abstand von Kong zu seinem Platz im Cockpit, nach unten positiv. */
function kongHeight(s) {
  if (s < JUMP) return 9 * ramp(s, JUMP - 0.25, JUMP);
  if (s < KONG_CHUTE) return 9 - 755 * (s - JUMP) + 750 * (s - JUMP) ** 2;
  if (s < KONG_DROPS) {
    // Der Schirm geht auf: noch ein Stück tiefer, dann reisst es ihn nach oben
    const u = s - KONG_CHUTE;
    return FLOAT_HEIGHT + Math.exp(-4 * u) * (253 * Math.cos(5 * u) + 396 * Math.sin(5 * u));
  }
  if (s < KONG_SEATED) return FLOAT_HEIGHT * (1 - ((s - KONG_DROPS) / (KONG_SEATED - KONG_DROPS)) ** 2);
  return planeDip(s);
}

/** Der Flieger federt nach, wenn Kong wieder im Cockpit landet. */
function planeDip(s) {
  const u = s - KONG_SEATED;
  return u > 0 ? 22 * Math.exp(-5 * u) * Math.sin(9 * u) : 0;
}

function planeInStory(s) {
  if (s < PLANE_LEAVES) return { x: 0, y: 0 };
  if (s < PLANE_RETURNS) return { x: 1300 * (s - PLANE_LEAVES) ** 2, y: -60 * (s - PLANE_LEAVES) ** 2 };
  const left = 1 - clamp((s - PLANE_RETURNS) / (PLANE_BACK - PLANE_RETURNS));
  return { x: -1900 * left ** 2.4, y: 110 * left ** 2 + planeDip(s) };
}

/**
 * Stand zur Zeit t. `air` ist 0 im Cockpit und 1 in der Luft, `inside` heisst, dass der Rand des Cockpits Kong verdeckt.
 * `chute` geht von 0 (zu) bis 1 (offen), `chuteGone` zählt die Sekunden, seit der Schirm losgelassen ist.
 */
export function storyAt(t) {
  const since = (t - FIRST_STORY) % (STORY_LENGTH + REST);
  if (t < FIRST_STORY || since >= STORY_LENGTH) {
    const { ball, ...paddle } = juggle(t < FIRST_STORY ? t : since - STORY_LENGTH);
    return {
      plane: { x: 0, y: 0 },
      kong: { x: 0, y: 0, turn: 0, air: 0, inside: true, chute: 0, chuteGone: null, falling: 0 },
      paddle,
      ball: { ...ball, air: 0, chute: 0, chuteGone: null },
    };
  }

  const s = since;
  // Die Hand schwingt nach dem letzten Treffer aus und holt erst vor dem nächsten wieder Schwung
  const hand =
    push(s) * (1 - ramp(s, 0.15, 0.4)) + push(s - STORY_LENGTH) * ramp(s, STORY_LENGTH - 0.45, STORY_LENGTH - 0.3);
  const open = clamp((s - KONG_CHUTE) / 0.22);
  const hanging = clamp((s - KONG_CHUTE) / 0.3) * (1 - ramp(s, KONG_DROPS - 0.5, KONG_DROPS));
  const u = s - KONG_CHUTE;
  return {
    plane: planeInStory(s),
    kong: {
      x: 14 * Math.sin(u * 1.5) * hanging,
      y: kongHeight(s),
      turn:
        0.2 * ramp(s, 2.1, KONG_CHUTE) * (1 - hanging) * (u < 0.3) +
        hanging * (0.05 + 0.2 * Math.exp(-1.6 * u)) * Math.cos(u * 3.1),
      air: ramp(s, JUMP, JUMP + 0.2) * (1 - ramp(s, KONG_SEATED - 0.12, KONG_SEATED + 0.05)),
      inside: s < 2.2 || s >= PLANE_BACK,
      chute: s < KONG_DROPS ? open : 0,
      chuteGone: s >= KONG_DROPS ? s - KONG_DROPS : null,
      falling: ramp(s, JUMP, 2.3) * (1 - ramp(s, KONG_CHUTE, KONG_CHUTE + 0.25)),
    },
    paddle: { hand, bladeX: BLADE.x, bladeY: BLADE.y + hand },
    ball: {
      ...ballInStory(s),
      air: ramp(s, 0, 0.6) * (1 - ramp(s, BALL_DROPS - 0.5, STORY_LENGTH)),
      chuteGone: s >= BALL_DROPS ? s - BALL_DROPS : null,
    },
  };
}
