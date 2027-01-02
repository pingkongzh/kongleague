// Animationen 31 bis 36: Kong treibt Sport.
import { CREAM, DARK, HIDDEN, ORANGE, TOP, U, between, clamp, ease, hop, mix, pulse, rollIn, spring } from './basics';
import { bang, dizzy, laughing, toMonth } from './act';
import { line } from './more';
import { DOWN, act, homeOf, puppet } from './puppet';
import { GREY, dot, move } from './upright';

const CHEER = [44, 2];
const RACKET = `<path d="M0 4 L0 -10" stroke="${GREY}" stroke-width="6" stroke-linecap="round"/><circle cy="-23" r="15" fill="${ORANGE}" stroke="${DARK}" stroke-width="3"/>`;

// --- 31 Golf: Das O ist das Loch

const golf = {
  length: 5,
  frame: (t, g) => {
    const home = homeOf(g);
    const hole = { x: Math.min(g.word.right + 20, g.end - 14), y: 45 };
    const out = clamp((t - 0.35) / 0.5);
    const back = clamp((t - 3.55) / 0.45);
    const at = back > 0 ? 1 - ease(back) : ease(out);
    const HIT = 1.5;
    const IN = 3.05;
    const from = { x: home.x + 25, y: 44 };
    let ball = HIDDEN;
    if (t > 0.35 && t < HIT) ball = { ...from, opacity: clamp((t - 0.35) / 0.15) };
    else if (t >= HIT && t < 2.5)
      ball = { x: mix(from.x, hole.x - 9, 1 - (1 - (t - HIT)) ** 2.4), y: from.y, opacity: 1 };
    // Bleibt am Rand liegen und wackelt, bevor er hineinfällt
    else if (t >= 2.5 && t < 2.9) ball = { x: hole.x - 9 + Math.sin(t * 30) * 0.7, y: from.y, opacity: 1 };
    else if (t >= 2.9 && t < IN) {
      const v = (t - 2.9) / 0.15;
      ball = { x: mix(hole.x - 9, hole.x, v), y: from.y - hop(v, 3) + 2 * v, opacity: 1 - 0.9 * v };
    } else if (t >= 3.6) ball = toMonth(t, 3.6, 0.4, { x: hole.x, y: hole.y - 4 }, 10, g);
    const swing = t < HIT ? 75 * between(t, 0.95, 1.3) : 75 - 165 * ease((t - HIT + 0.07) / 0.14);
    const putt = t < HIT - 0.07 ? swing : 75 - 165 * ease((t - HIT + 0.07) / 0.16);
    const wait = t > 1.7 && t < IN;
    const joy = t > IN + 0.05 && t < 3.9;
    const beg = between(t, 2.45, 2.6) * (1 - between(t, IN - 0.05, IN + 0.05));
    const flag = at > 0.9 ? 1 : 0;
    const flagArt = flag
      ? `${line(`M${hole.x} ${hole.y} L${hole.x} ${hole.y - 27}`, GREY, 1.4)}<path d="M${hole.x + 0.7} ${hole.y - 27} L${hole.x + 12 + Math.sin(t * 9)} ${hole.y - 23} L${hole.x + 0.7} ${hole.y - 19}Z" fill="${ORANGE}"/>`
      : '';
    const scene = act(t, g, 4.1, () => ({
      back: '',
      front:
        flagArt +
        puppet({
          ...home,
          y: home.y - (joy ? hop(((t - IN) % 0.34) / 0.34, 5) : 0),
          left: joy ? CHEER : beg ? [mix(36, 8, beg), mix(72, 52, beg)] : t < 1.9 ? [10, 60] : DOWN,
          right: joy ? CHEER : beg ? [mix(36, 8, beg), mix(72, 52, beg)] : t < 1.9 ? [26, 62] : DOWN,
          hold:
            t < 1.9
              ? `<g transform="rotate(${putt})"><path d="M0 -8 L0 34" stroke="${DARK}" stroke-width="8"/><path d="M0 -8 L0 34 L10 34" fill="none" stroke="${ORANGE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`
              : '',
          look: {
            grin: joy ? 1 : 0,
            eyes: wait || t < HIT ? 3 : 0,
            turn: wait ? 7 * between(t, 2.45, 2.7) : 0,
            wink: t > 3.55 && t < 3.95,
          },
        }),
    }));
    return {
      ball,
      ...scene,
      monthDim: 1 - 0.75 * between(t, 0.4, 0.7) * (1 - between(t, 3.5, 3.8)),
      chars: (i) => {
        if (i === 1) {
          const dx = hole.x - g.chars[1];
          return {
            move: move(
              dx * at,
              (hole.y - 26) * at - hop(out, 16) - hop(back, 20),
              360 * (out < 1 ? ease(out) : 1 - ease(back)),
              1 + 0.45 * at,
              1 - 0.55 * at,
            ),
            color: at > 0.9 ? ORANGE : '',
          };
        }
        // Alle schauen dem Ball nach und jubeln
        return {
          move: move(
            0,
            -hop((t - IN - 0.05 - i * 0.03) / 0.28, 6),
            t > HIT && t < IN ? 7 * between(t, HIT, HIT + 0.3) : 0,
          ),
        };
      },
    };
  },
};

// --- 32 Bowling: Strike

const ROLL = 0.95;
const bowling = {
  length: 4.4,
  frame: (t, g) => {
    const home = homeOf(g);
    const start = home.x + 22;
    const far = g.end + 30;
    const X = (v) => mix(start, far, v);
    const hit = (i) => ROLL + (0.95 * (g.chars[i] - 8 - start)) / (far - start);
    const swing = t < ROLL ? between(t, 0.35, 0.65) - 2 * between(t, 0.72, ROLL) : -1 + between(t, 1.15, 1.35);
    const bowl = (x, y, r, a) =>
      `<g transform="translate(${x} ${y}) rotate(${a}) scale(${r})"><circle r="1" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.140"/><g fill="${DARK}"><circle cx="-0.200" cy="-0.450" r="0.150"/><circle cx="0.250" cy="-0.500" r="0.150"/><circle cx="0.080" cy="-0.120" r="0.150"/></g></g>`;
    const v = (t - ROLL) / 0.95;
    const x = X(v);
    const joy = t > 1.75 && t < 3.3;
    const scene = act(t, g, 3.6, () => ({
      front:
        puppet({
          ...home,
          x: home.x + 5 * between(t, 0.7, ROLL) * (1 - between(t, 1.4, 1.7)),
          y: home.y - (joy ? hop(((t - 1.75) % 0.34) / 0.34, 6) : 0),
          rot: 9 * between(t, 0.75, ROLL) * (1 - between(t, 1.3, 1.6)),
          left: joy ? CHEER : DOWN,
          right: joy ? CHEER : t < 1.35 ? [30 - 14 * Math.max(0, swing) + 14 * Math.max(0, -swing), 62] : DOWN,
          hold:
            t < ROLL
              ? `<circle cy="12" r="19" fill="${ORANGE}" stroke="${DARK}" stroke-width="3"/><g fill="${DARK}"><circle cx="-4" cy="4" r="3"/><circle cx="5" cy="3" r="3"/><circle cx="2" cy="11" r="3"/></g>`
              : '',
          look: {
            eyes: t < 1.75 ? 3 : 0,
            grin: joy || t < 0.9 ? 1 : 0,
            dy: laughing(t, 1.75, 3.2),
            wink: t > 2.7 && t < 3.1,
          },
        }) +
        (v > 0 && v < 1 ? `<g opacity="${clamp((g.end - 2 - x) / 12)}">${bowl(x, 22.5, 7, v * 900)}</g>` : '') +
        (t > 1.55 && t < 2.5
          ? `<g transform="translate(${(g.word.left + g.word.right) / 2} 27) rotate(-4) scale(${Math.min(1, (t - 1.55) / 0.12) * (1 + 0.1 * spring(t, 1.67, 30, 8))})"><text text-anchor="middle" font-size="18" font-weight="900" fill="${ORANGE}" opacity="${clamp((2.5 - t) / 0.15)}">STRIKE!</text></g>`
          : ''),
    }));
    return {
      ball: rollIn(t, 3.4, g),
      ...scene,
      chars: (i) => {
        const u = (t - hit(i)) / 0.5;
        const land = 2.75 + ((i * 7) % 10) * 0.05;
        if (u <= 0) return { move: '' };
        if (t < land - 0.3)
          return { move: move(22 * u, -62 * ease(u), (i % 2 ? 1 : -1) * 380 * u), opacity: u < 1 ? 1 : 0 };
        // Neu aufgestellt: Sie fallen von oben an ihren Platz
        const d = clamp((t - land + 0.3) / 0.3);
        const squash = pulse(t, land, 0.14);
        return {
          move: move(
            0,
            -45 * (1 - d * d) - hop((t - land) / 0.2, 3),
            6 * spring(t, land, 24, 7),
            1 + 0.12 * squash,
            1 - 0.2 * squash,
          ),
        };
      },
    };
  },
};

// --- 33 Bumerang: Der Schläger kommt von hinten zurück

const bumerang = {
  length: 4.5,
  frame: (t, g) => {
    const home = homeOf(g);
    const THROW = 0.8;
    const WHACK = 2.45;
    const wind = between(t, 0.35, 0.65) * (1 - between(t, 0.7, THROW));
    let flying = '';
    const racket = (x, y, a, o = 1) =>
      `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${a}) scale(${U * 0.95}) translate(0 12)">${RACKET}</g>`;
    if (t >= THROW && t < 1.65) {
      const v = (t - THROW) / 0.85;
      const x = mix(home.x + 18, g.end + 14, v);
      flying = racket(x, 16 - 5 * Math.sin(v * Math.PI), t * 900, clamp((g.end - 2 - x) / 12));
    } else if (t > 2.15 && t < WHACK) {
      const v = (t - 2.15) / (WHACK - 2.15);
      flying = racket(mix(-18, home.x - 9, v), 14 + 3 * v, t * 900);
    } else if (t >= WHACK && t < 3.1) {
      const v = (t - WHACK) / 0.65;
      flying = racket(home.x - 9 - 14 * v, 17 - hop(v, 16) + 46 * v * v, -t * 500);
    }
    const knock = spring(t, WHACK, 16, 3.4);
    const wait = t > 1 && t < WHACK;
    const scene = act(t, g, 3.75, () => ({
      front:
        puppet({
          ...home,
          rot: -7 * wind + 24 * knock,
          right: t < THROW ? [mix(38, 30, wind), mix(40, 6, wind)] : t < 1.1 ? [50, 30] : wait ? [19, 9] : DOWN,
          left: wait ? [30, 62] : DOWN,
          hold: t < THROW ? `<g transform="rotate(${mix(20, -35, wind)})">${RACKET}</g>` : '',
          look: {
            grin: t < 1.1 || t > 3.1 ? 1 : 0,
            eyes: wait ? 3.5 : 0,
            turn: 14 * knock + (wait ? 5 * Math.sin((t - 1) * 3) : 0),
            closed: t > WHACK && t < 2.95,
            dy: laughing(t, 3.1, 3.6),
          },
        }) +
        flying +
        bang(home.x - 8, 17, (t - WHACK) / 0.3, 1.4) +
        (t > WHACK && t < 3.4 ? dizzy(t, home.x + 10 * knock, g.logo.y, 3.4) : ''),
    }));
    return {
      ball: rollIn(t, 3.45, g),
      ...scene,
      chars: (i) => {
        // Erst ducken, nachher kichern
        const x = home.x + 18 + ((t - THROW) / 0.85) * (g.end - home.x - 4);
        const near = t > THROW && t < 1.65 ? Math.max(0, 1 - Math.abs(x - g.chars[i]) / 16) : 0;
        const giggle = laughing(t, 2.65 + i * 0.01, 3.4) * clamp((3.4 - t) / 0.2);
        return { move: move(0, -giggle, giggle ? Math.sin(t * 18 + i) * 5 : 0, 1 + 0.15 * near, 1 - 0.4 * near) };
      },
    };
  },
};

// --- 34 Trampolin: bis er oben weg ist

const JUMPS = [
  [0.45, 0.42, 9],
  [0.87, 0.55, 20],
  [1.42, 1.5, 130],
];
const DROP = 2.92;
const trampolin = {
  length: 4.6,
  frame: (t, g) => {
    const home = homeOf(g);
    const s = 0.72;
    const show = between(t, 0.27, 0.42) * (1 - between(t, 3.5, 3.7));
    const deck = home.y - 1;
    const y = JUMPS.reduce((a, [at, len, h]) => a + hop((t - at) / len, h), 0) + hop((t - DROP - 0.3) / 0.35, 9);
    const push =
      JUMPS.reduce((a, [at], i) => a + pulse(t, at - 0.1, 0.16) * (2 + 1.5 * i), 0) + 8 * pulse(t, DROP - 0.03, 0.3);
    const air = y > 1;
    const flap = Math.sin(t * 28) * 12;
    const wide = 19;
    const mat = `<g opacity="${show}">${line(`M${home.x - wide + 3} ${deck} L${home.x - wide + 1} ${deck + 9} M${home.x + wide - 3} ${deck} L${home.x + wide - 1} ${deck + 9}`, GREY, 2)}${line(`M${home.x - wide} ${deck} Q${home.x} ${deck + 2 * push} ${home.x + wide} ${deck}`, DARK, 5)}${line(`M${home.x - wide} ${deck} Q${home.x} ${deck + 2 * push} ${home.x + wide} ${deck}`, ORANGE, 2.8)}</g>`;
    const gone = t > 1.7 && t < 2.65;
    const scene = act(t, g, 3.75, () => ({
      front:
        mat +
        puppet({
          x: home.x,
          y: deck - y + push * 0.9,
          s: mix(1, s, show),
          sy: 1 - 0.03 * push + (air ? 0.05 : 0),
          left: air ? [46, 22 + flap] : [40, 58],
          right: air ? [46, 22 - flap] : [40, 58],
          look: {
            grin: t > 2.3 && t < DROP ? 0 : 1,
            dy: laughing(t, 3.15, 3.6),
            wink: t > 3.3 && t < 3.65,
          },
        }),
    }));
    return {
      ball: rollIn(t, 3.55, g),
      ...scene,
      chars: (i) => {
        // Sie legen sich zurück und schauen ihm nach, bis es kracht
        const stare = between(t, 1.6, 1.8) * (1 - between(t, 2.7, DROP));
        const bump = hop((t - DROP - i * 0.035) / 0.3, 10);
        const small = JUMPS.reduce((a, [at]) => a + hop((t - at - i * 0.015) / 0.2, 2), 0);
        return {
          move: move(
            0,
            -bump - small,
            -16 * stare + (gone ? Math.sin(t * 5 + i) * 2 : 0) + 12 * (bump / 10) * (i % 2 ? 1 : -1),
          ),
        };
      },
    };
  },
};

// --- 35 Skateboard: cool bis zum letzten E

const GLASSES = `<path d="M-13 -5 L13 -5 L12 2.500 Q7 6 2 1 L-2 1 Q-7 6 -12 2.500Z" fill="${DARK}"/><path d="M-10 -3 L-5 -3" stroke="${CREAM}" stroke-width="1.600" stroke-linecap="round"/>`;
const skateboard = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const s = 0.47;
    const first = g.chars[0];
    const last = g.chars[9];
    const floor = { x: Math.min(last + 26, g.end - 16), y: 53 };
    const board = (x, y, r, o = 1) =>
      `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${r})">${dot(-5.5, -1.3, 1.7, CREAM)}${dot(5.5, -1.3, 1.7, CREAM)}${line('M-10.500 -4.800 Q-9 -3.200 -7 -3.200 L7 -3.200 Q9 -3.200 10.500 -4.800', DARK, 4)}${line('M-10.500 -4.800 Q-9 -3.200 -7 -3.200 L7 -3.200 Q9 -3.200 10.500 -4.800', ORANGE, 2.4)}</g>`;
    const sink = 9 * between(t, 0.5, 0.75) * (1 - between(t, 2.15, 2.4)); // der Schriftzug macht ihm Platz
    const top = TOP + 0.5 + sink;
    const up = clamp((t - 0.35) / 0.4);
    const ride = clamp((t - 0.75) / 0.95);
    const fall = clamp((t - 1.7) / 0.42);
    const back = clamp((t - 2.95) / 0.85);
    const lying = t >= 2.12 && t < 2.95;
    const scene = act(t, g, 4.1, () => {
      let p;
      let b = '';
      const cool = { extra: GLASSES, grin: 1 };
      if (t < 0.75) {
        p = { x: mix(home.x, first, up), y: mix(home.y, top - 4, up) - hop(up, 8), s: mix(1, s, up), look: cool };
        b = board(p.x, p.y + 4, -20 * up * (1 - up), up);
      } else if (t < 1.7) {
        const x = mix(first, last + 4, ride);
        const roll = Math.abs(Math.sin(t * 22)) * 0.6;
        p = { x, y: top - 4 - roll, s, rot: -5 + 4 * Math.sin(t * 7), left: [46, 40], right: [46, 30], look: cool };
        b = board(x, top - roll, 0);
      } else if (fall < 1) {
        p = {
          x: mix(last + 4, floor.x, fall),
          y: mix(top - 4, floor.y - 4, fall * fall) - hop(fall, 5),
          s: mix(s, 0.6, fall),
          spin: 450 * fall,
          left: [46, 12],
          right: [46, 12],
          look: { grin: 0 },
        };
        const x = mix(last + 4, g.end + 20, fall);
        b = board(x, top + 24 * fall * fall, 70 * fall, clamp((g.end - 2 - x) / 10));
      } else if (lying) {
        p = {
          x: floor.x,
          y: floor.y - 4,
          s: 0.6,
          spin: 90,
          left: [44, 40],
          right: [44, 30],
          look: { closed: true, grin: 0 },
        };
      } else {
        // Das Brett holt ihn ab
        const e = ease(back);
        p = {
          x: mix(floor.x, home.x, e),
          y: mix(floor.y - 4, home.y, clamp((e - 0.8) / 0.2)) - hop((e - 0.8) / 0.2, 8),
          s: mix(0.6, 1, clamp((e - 0.8) / 0.2)),
          rot: 6 * Math.sin(back * Math.PI),
          left: [46, 40],
          right: [46, 40],
          look: { ...cool, turn: 4 * Math.sin(t * 8), extra: t < 3.95 ? GLASSES : '' },
        };
        b = board(p.x, floor.y, 0, e < 0.8 ? 1 : 1 - (e - 0.8) / 0.2);
      }
      return {
        front:
          b + puppet(p) + bang(floor.x, 48, (t - 2.12) / 0.3, 1.5) + (lying ? dizzy(t, floor.x + 9, 41, 2.95) : ''),
      };
    });
    return {
      ball: rollIn(t, 3.85, g),
      ...scene,
      monthDim: 1 - 0.8 * between(t, 0.45, 0.7) * (1 - between(t, 3.6, 3.9)),
      chars: (i) => {
        const x = mix(first, last + 4, ride);
        const press = t > 0.75 && t < 1.75 ? Math.max(0, 1 - Math.abs(x - g.chars[i]) / 11) : 0;
        const shock = hop((t - 2.12 - (9 - i) * 0.03) / 0.26, 5);
        return {
          move: move(0, sink - shock, i === 9 ? 14 * spring(t, 1.72, 20, 5) : 0, 1 + 0.1 * press, 1 - 0.2 * press),
        };
      },
    };
  },
};

// --- 36 Yoga: ganz ruhig, bis das Bein nachgibt

const TREE = 'M28 41 L68 41 L80 54 L64 78 L60 97 L40 97 L44 86 L29 78 L16 54Z';
const yoga = {
  length: 4.7,
  frame: (t, g) => {
    const home = homeOf(g);
    const FALL = 2.3;
    const pose = between(t, 0.35, 0.75);
    const wobble = t > 1.25 && t < FALL ? Math.sin((t - 1.25) * 13) * 11 * clamp((t - 1.25) / 1) ** 1.3 : 0;
    const down = clamp((t - FALL) / 0.28) ** 2;
    const up = between(t, 3.25, 3.55);
    const lie = down * (1 - up);
    const arms = [
      mix(mix(36, 4, pose), 46, clamp(down * 2) * (1 - up)),
      mix(mix(72, -18, pose), 30, clamp(down * 2) * (1 - up)),
    ];
    const end = up > 0 ? [mix(46, 36, up), mix(30, 72, up)] : arms;
    const scene = act(t, g, 3.85, () => ({
      front:
        puppet({
          ...home,
          x: home.x + 7 * lie,
          rot: wobble + 78 * lie,
          body: t > 0.5 && t < FALL + 0.1 ? TREE : undefined,
          left: end,
          right: end,
          look: {
            closed: t > 0.6 && t < 1.55,
            grin: t > 3.1 ? 1 : 0,
            eyes: t > 1.55 && t < FALL ? 3 * Math.sign(wobble) : 0,
            turn: -wobble * 0.6,
            dy: laughing(t, 3.2, 3.8),
          },
        }) +
        (t > 0.5 && t < FALL
          ? `<g transform="translate(${home.x} ${home.y}) rotate(${wobble}) scale(${U}) translate(-48 -95)">${line('M34 74 L16 84 L42 84', DARK, 15)}${line('M34 74 L16 84 L42 84', CREAM, 10)}</g>`
          : '') +
        bang(home.x + 26, 40, (t - FALL - 0.25) / 0.3, 1.3) +
        (t > FALL + 0.3 && t < 3.25 ? dizzy(t, home.x + 34, 30, 3.25) : ''),
    }));
    return {
      ball: rollIn(t, 3.65, g),
      ...scene,
      chars: (i) => {
        // Sie machen die Übung mit und kippen dann wie Kong
        const breathe = pose * (1 - between(t, 1.9, FALL)) * Math.sin(t * 5 + i * 0.15);
        const at = FALL + 0.2 + i * 0.045;
        const stand = 3.15 + (9 - i) * 0.04;
        const flat = clamp((t - at) / 0.2) ** 2 * (1 - ease((t - stand) / 0.25));
        return {
          move: move(
            3 * flat,
            1.5 * flat,
            62 * flat + 7 * spring(t, stand + 0.25, 24, 8),
            1 - 0.05 * breathe,
            1 + 0.14 * breathe,
          ),
        };
      },
    };
  },
};

export const SPORT = { golf, bowling, bumerang, trampolin, skateboard, yoga };
export { CHEER };
