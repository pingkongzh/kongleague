// Animationen 37 bis 45: Kong passiert ein Missgeschick.
import { CREAM, DARK, ORANGE, between, clamp, ease, hop, mix, pulse, rollIn, spring } from './basics';
import { bang, dizzy, laughing } from './act';
import { line } from './more';
import { DOWN, act, fistAt, homeOf, puffs, puppet, shout } from './puppet';
import { GREY, dot, move, noise } from './upright';

// --- 37 Kanone: Kong schiesst sich selbst ab

const BOOM = 1.45;
const kanone = {
  length: 4.8,
  frame: (t, g) => {
    const home = homeOf(g);
    const goal = { x: Math.min(g.word.right + 22, g.end - 16), y: 54 };
    const show = between(t, 0.27, 0.45) * (1 - between(t, 2.1, 2.3));
    const climb = clamp((t - 0.5) / 0.4);
    const fly = clamp((t - BOOM) / 0.75);
    const back = clamp((t - 3.35) / 0.65);
    const kick = spring(t, BOOM, 24, 7);
    const shake = t > 1.1 && t < BOOM ? Math.sin(t * 70) * 0.7 : 0;
    const tip = { x: home.x + 10, y: 20 };
    const barrel = (inner) =>
      `<g opacity="${show}" transform="translate(${home.x - 7 * Math.max(0, kick) + shake} ${home.y - 9}) rotate(48)">${inner}</g>`;
    const gun = barrel(
      `<path d="M-9 8 L-7.500 -18 L7.500 -18 L9 8 Q0 16 -9 8Z" fill="#3B404A" stroke="${DARK}" stroke-width="1.200"/><rect x="-9" y="-19.500" width="18" height="4.500" rx="1.500" fill="${ORANGE}"/>`,
    );
    const wheel = `<g opacity="${show}" transform="translate(${home.x - 7 * Math.max(0, kick)} ${home.y - 5.5})">${dot(0, 0, 7, DARK)}${dot(0, 0, 5.8, ORANGE)}${dot(0, 0, 2, DARK)}</g>`;
    const burn = clamp((t - 0.85) / 0.55);
    const fuse =
      t > 0.7 && t < BOOM
        ? `${line(`M${home.x - 9} 41 Q${home.x - 13} 36 ${home.x - 16 + 5 * burn} ${31 + 7 * burn}`, GREY, 1.3)}${bang(home.x - 16 + 5 * burn, 31 + 7 * burn, (t * 7) % 1, 0.45)}`
        : '';
    const scene = act(t, g, 4.2, () => {
      if (t < 0.9)
        return {
          front:
            puppet({
              x: home.x + 7 * climb,
              y: home.y - 15 * climb - hop(climb, 8),
              s: mix(1, 0.7, climb),
              rot: 48 * climb,
              left: [mix(44, 12, climb), mix(12, 60, climb)],
              right: [mix(44, 12, climb), mix(12, 60, climb)],
            }) +
            gun +
            wheel,
        };
      if (t < BOOM)
        return {
          // Nur der Kopf schaut heraus
          front:
            puppet({
              x: home.x + 7 + shake,
              y: home.y - 15,
              s: 0.7,
              rot: 48,
              left: [12, 60],
              right: [12, 60],
              look: { grin: t < 1.15 ? 1 : 0, eyes: t < 1.15 ? 0 : -3.5, turn: -42 },
            }) +
            gun +
            wheel +
            fuse,
        };
      const smoke = puffs(tip.x + 8, tip.y - 2, (t - BOOM) / 0.6, 1.5);
      const stuck = t > 2.2 && t < 3.35;
      const u = ease(back);
      let p;
      if (fly < 1)
        p = {
          x: mix(tip.x, goal.x, fly),
          y: mix(tip.y + 12, goal.y - 8, fly * fly) - hop(fly, 12),
          s: 0.7,
          spin: 60 + 480 * fly,
          left: [46, 4],
          right: [46, 4],
          look: { grin: 0 },
        };
      else if (stuck)
        // Kopfüber im Boden, die Beine strampeln
        p = {
          x: goal.x,
          y: goal.y - 22,
          s: 0.62,
          sy: 1,
          rot: 180 + 9 * Math.sin(t * 19),
          left: [44, 34],
          right: [44, 34],
        };
      else
        p = {
          x: mix(goal.x, home.x, u),
          y: mix(goal.y - 4, home.y, u) - hop(back, 15),
          s: mix(0.62, 1, u),
          spin: -360 * (1 - u),
          left: [46, 12],
          right: [46, 12],
          look: { wink: t > 3.95 },
        };
      const hole = `<ellipse cx="${goal.x}" cy="${goal.y - 1.5}" rx="12" ry="3" fill="${GREY}" opacity="${stuck ? 1 : 0}"/>`;
      return {
        front:
          gun +
          wheel +
          (stuck
            ? `<clipPath id="loch-${g.id}"><rect x="-40" y="-60" width="900" height="${60 + goal.y - 1.5}"/></clipPath><g clip-path="url(#loch-${g.id})">${puppet(p)}</g>${hole}`
            : puppet(p)) +
          smoke +
          bang(goal.x, goal.y - 4, (t - 2.2) / 0.3, 1.6) +
          shout('BUMM!', home.x + 20, 14, (t - BOOM) / 0.6, 13),
      };
    });
    return {
      ball: rollIn(t, 3.8, g),
      ...scene,
      chars: (i) => {
        const wind = Math.exp(-((t - BOOM - 0.1 - i * 0.05) ** 2) / 0.012);
        const land = hop((t - 2.2 - (9 - i) * 0.03) / 0.28, 6);
        return { move: move(0, -land, 22 * wind) };
      },
    };
  },
};

// --- 38 Wippe: K plumpst, Kong fliegt

const wippe = {
  length: 4.6,
  frame: (t, g) => {
    const home = homeOf(g);
    const s = 0.78;
    const show = between(t, 0.27, 0.45) * (1 - between(t, 3.45, 3.65));
    const pivot = { x: (home.x + g.chars[0] + 4) / 2, y: 46 };
    const arm = g.chars[0] + 4 - pivot.x;
    const PLOP = 1.25;
    const LAND = 2.55;
    const first = clamp((t - PLOP) / 0.08);
    const second = clamp((t - LAND) / 0.08);
    const tilt = mix(mix(-13, 13, first), -13, second) * show + 3 * (spring(t, PLOP, 30, 8) - spring(t, LAND, 30, 8));
    const end = (side) => pivot.y - 4 + side * Math.sin((tilt * Math.PI) / 180) * arm;
    const plank = `<g opacity="${show}"><path d="M${pivot.x} ${pivot.y - 4} L${pivot.x - 6} ${pivot.y + 6} L${pivot.x + 6} ${pivot.y + 6}Z" fill="${GREY}"/><g transform="translate(${pivot.x} ${pivot.y - 4}) rotate(${tilt})">${line(`M${-arm - 8} 0 L${arm + 6} 0`, DARK, 5.4)}${line(`M${-arm - 8} 0 L${arm + 6} 0`, ORANGE, 3.4)}</g></g>`;
    const up = (t - PLOP) / (LAND - PLOP);
    const height = hop(up, 105);
    const scene = act(t, g, 3.75, () => ({
      front:
        plank +
        puppet({
          x: home.x,
          y: mix(home.y, end(-1) - 1, show) - height,
          s: mix(1, s, show),
          spin: up > 0 && up < 1 ? 720 * up : 0,
          sy: 1 - 0.25 * pulse(t, LAND, 0.16),
          left: height ? [46, 8] : DOWN,
          right: height ? [46, 8] : DOWN,
          look: {
            eyes: t < PLOP ? 3 : 0,
            grin: t < PLOP - 0.25 || t > LAND + 0.35 ? 1 : 0,
            dy: laughing(t, 2.95, 3.6),
            wink: t > 3.2 && t < 3.6,
          },
        }) +
        bang(g.chars[0] + 4, 40, (t - PLOP) / 0.25, 1.1) +
        bang(home.x, 42, (t - LAND) / 0.25, 1.3),
    }));
    return {
      ball: rollIn(t, 3.55, g),
      ...scene,
      chars: (i) => {
        if (i === 0) {
          // Hochspringen, draufplumpsen, am Schluss zurück an den Platz fliegen
          const seat = { x: 4, y: end(1) - 30 };
          const jump = clamp((t - 0.7) / (PLOP - 0.7));
          const crouch = pulse(t, 0.52, 0.2);
          if (t < 0.7) return { move: move(0, 0, 0, 1 + 0.15 * crouch, 1 - 0.3 * crouch) };
          if (t < PLOP) return { move: move(seat.x * jump, seat.y * jump ** 3 - hop(jump, 20), 0) };
          if (t < LAND + 0.05) return { move: move(seat.x, seat.y, tilt, 1.05, 0.95) };
          const v = clamp((t - LAND - 0.05) / 0.6);
          return {
            move: move(seat.x * (1 - v), seat.y * (1 - v) - hop(v, 34), 720 * v + 12 * spring(t, LAND + 0.65, 24, 7)),
          };
        }
        const stare = between(t, PLOP, PLOP + 0.2) * (1 - between(t, LAND - 0.15, LAND));
        return { move: move(0, -hop((t - LAND - i * 0.03) / 0.26, 6), -12 * stare) };
      },
    };
  },
};

// --- 39 Niesen: Eine Feder kitzelt

const SNEEZE = 1.75;
const niesen = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const nose = { x: home.x, y: g.logo.y + 9 };
    const fall = clamp((t - 0.25) / 0.7);
    const feather = {
      x: nose.x + 2 + 13 * Math.sin(fall * 7) * (1 - fall),
      y: mix(-8, nose.y, fall),
      r: 50 * Math.cos(fall * 7) * (1 - fall) + 20,
    };
    // Ha … ha … hatschi
    const inhale =
      0.45 * between(t, 1, 1.15) * (1 - between(t, 1.2, 1.28)) + between(t, 1.35, 1.65) * (1 - between(t, 1.7, SNEEZE));
    const blast = t > SNEEZE ? Math.exp(-5 * (t - SNEEZE)) : 0;
    const shy = t > 2.35 && t < 4;
    const u = (t - SNEEZE) / 0.5;
    const spray =
      u > 0 && u < 1
        ? Array.from({ length: 16 }, (_, i) => {
            const a = (noise(i, 3.3) - 0.5) * 0.7;
            const d = 12 + (60 + 90 * noise(i, 9.1)) * ease(u);
            return line(
              `M${home.x + Math.cos(a) * d} ${20 + Math.sin(a) * d} l${7 * (1 - u) + 1} ${Math.sin(a) * 6}`,
              i % 3 ? CREAM : ORANGE,
              1.7,
              `opacity="${1 - u}"`,
            );
          }).join('')
        : '';
    const quill = (x, y, r, o = 1) =>
      `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -7 Q5 -2 1 5 Q-4 0 0 -7Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.700"/><path d="M0 -5 L1 8" stroke="${CREAM}" stroke-width="0.800"/></g>`;
    const scene = act(t, g, 4.1, () => ({
      front:
        puppet({
          ...home,
          x: home.x - 5 * inhale - 3 * blast,
          rot: -13 * inhale + 20 * blast,
          sy: 1 + 0.06 * inhale - 0.1 * blast,
          left: shy ? [14, 44] : [mix(36, 46, inhale), mix(72, 46, inhale)],
          right: shy ? [14, 44] : [mix(36, 46, inhale), mix(72, 46, inhale)],
          look: {
            closed: inhale > 0.3 || (t > SNEEZE - 0.06 && t < 2.15),
            grin: t > 3.6 ? 1 : 0,
            eyes: t < 1 ? -3.5 * Math.cos(fall * 7) * (1 - fall) : shy && t < 3.4 ? (t < 2.9 ? -3.5 : 3.5) : 0,
            turn: -10 * inhale,
            extra:
              inhale > 0.1 || blast > 0.25
                ? `<ellipse cy="12.500" rx="${4 + 4 * inhale + 3 * blast}" ry="${2 + 7 * inhale + 3 * blast}" fill="${DARK}"/>`
                : '',
          },
        }) +
        (t < SNEEZE
          ? quill(
              feather.x,
              feather.y - 4 * inhale,
              feather.r + 6 * Math.sin(t * 30) * (fall === 1 ? 1 : 0),
              clamp(fall / 0.1),
            )
          : quill(nose.x + 150 * u, nose.y - 30 * u, 700 * u, clamp(1 - u))) +
        spray +
        shout('HATSCHI!', home.x + 24, 24, (t - SNEEZE) / 0.75, 15),
    }));
    return {
      ball: rollIn(t, 3.85, g),
      ...scene,
      monthDim: 1 - 0.9 * between(t, SNEEZE, SNEEZE + 0.2) * (1 - between(t, 3.2, 3.5)),
      chars: (i) => {
        const go = (t - SNEEZE - 0.04 - i * 0.02) / 0.5;
        if (go <= 0) return { move: move(-2 * inhale, 0, -7 * inhale) };
        // Einer nach dem anderen kommt zurückgeschlichen
        const home2 = clamp((t - 2.6 - i * 0.075) / 0.5);
        const far = g.end + 20 - g.chars[i];
        if (home2 <= 0)
          return {
            move: move(far * Math.min(1, go), -18 * Math.sin(Math.min(1, go) * 2.6 + i), 640 * go * (i % 2 ? 1 : -1)),
            opacity: clamp((0.85 - go) / 0.3),
          };
        const e = ease(home2);
        return {
          move: move(
            (g.word.right + 26 - g.chars[i]) * (1 - e),
            -Math.abs(Math.sin(home2 * 12)) * 2.5 * (1 - e),
            12 * (1 - e),
          ),
          opacity: clamp(home2 / 0.25),
        };
      },
    };
  },
};

// --- 40 Schluckauf: Am Schluss hat ihn das O

const HICKS = [0.6, 1.15, 1.62, 2.02];
const schluckauf = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const LAST = 3.45;
    const jolt = HICKS.reduce((a, at, n) => a + hop((t - at) / 0.26, 5 + 3.5 * n), 0);
    const held = between(t, 2.45, 2.65) * (1 - between(t, 3.05, 3.15));
    const n = HICKS.findLastIndex((at) => t >= at);
    const scene = act(t, g, 4.2, () => ({
      front:
        puppet({
          ...home,
          y: home.y - jolt,
          sy: 1 + 0.02 * jolt,
          left: held ? [13, 36] : jolt > 1 ? [46, 40] : DOWN,
          right: held ? [13, 36] : jolt > 1 ? [46, 40] : t > 3.15 && t < LAST ? [16, 20] : DOWN,
          look: {
            closed: held > 0.5,
            size: 1 + 0.16 * held + 0.03 * held * Math.sin(t * 40),
            grin: t > 3.1 ? 1 : 0,
            eyes: t > LAST && t < 4 ? 3.5 : 0,
            dy: laughing(t, LAST + 0.25, 4.1),
            extra:
              jolt > 1
                ? `<ellipse cy="12" rx="5" ry="6" fill="${DARK}"/>`
                : held > 0.4
                  ? `${dot(-12, 9, 6, CREAM)}${dot(12, 9, 6, CREAM)}${dot(-13, 8, 3, ORANGE, 0.7)}${dot(13, 8, 3, ORANGE, 0.7)}`
                  : '',
          },
        }) +
        (n >= 0 ? shout('Hicks!', home.x + 19, 13, (t - HICKS[n]) / 0.42, 9 + 1.6 * n) : '') +
        shout('Hicks!', g.chars[1] + 7, 11, (t - LAST) / 0.6, 10),
    }));
    return {
      ball: rollIn(t, 3.9, g),
      ...scene,
      chars: (i) => {
        const hit = HICKS.reduce((a, at, k) => a + hop((t - at - 0.04 - i * 0.014) / 0.26, 3 + 2.6 * k), 0);
        const turn = hit * (noise(i, 6.3) - 0.5) * 5;
        if (i === 1) {
          const own = hop((t - LAST) / 0.3, 13);
          return { move: move(0, -hit - own, turn, 1 + 0.02 * own, 1 + 0.025 * own), color: own > 0.5 ? ORANGE : '' };
        }
        // Alle drehen sich zum O
        const look = (i < 1 ? 1 : -1) * 15 * between(t, LAST + 0.1, LAST + 0.25) * (1 - between(t, 4.15, 4.35));
        return { move: move(0, -hit - hop((t - LAST - 0.05) / 0.2, 3), turn + look) };
      },
    };
  },
};

// --- 41 Luftballon: Er hebt ab, und es knallt

const ballon = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const puff = [0.45, 0.75, 1.05];
    const fill = puff.reduce((a, at) => a + between(t, at, at + 0.2), 0) / 3;
    const POP = 2.75;
    const s = mix(1, 0.54, between(t, 1.35, 1.75));
    const goal = mix(g.chars[7], g.chars[8], 0.5);
    const glide = clamp((t - 1.6) / (POP - 1.6));
    const x = mix(home.x, goal, ease(glide));
    const lift = between(t, 1.35, 1.9);
    const y = mix(home.y, 52, lift) + Math.sin(t * 4) * 1.4 * lift;
    const fall = clamp((t - POP - 0.15) / 0.22);
    const back = clamp((t - 3.25) / 0.6);
    const r = 2 + 8 * fill;
    const knot = { x: x + 1 + Math.sin(t * 4 + 1) * 2, y: y - 33 * s };
    const blowing = t < 1.35;
    const at = blowing ? { x: home.x + 2, y: g.logo.y + 12 } : { x: knot.x, y: mix(18, r + 2, lift) };
    const bubble = `<g transform="translate(${at.x + (blowing ? r * 0.8 : 0)} ${at.y + (blowing ? r * 0.5 : 0)}) scale(${r / 10})"><path d="M0 9 L-2 12 L2 12Z" fill="${ORANGE}"/><ellipse rx="9" ry="10" fill="${ORANGE}" stroke="${DARK}" stroke-width="1"/><path d="M-5 -2 Q-4.500 -6 -1.500 -7" fill="none" stroke="${CREAM}" stroke-width="1.500" stroke-linecap="round"/></g>`;
    const scene = act(t, g, 4.05, () => {
      const hang = [6, -14];
      let p;
      if (t < POP)
        p = {
          x,
          y,
          s,
          rot: blowing ? 0 : 9 * Math.sin(t * 4) * lift,
          left: blowing ? [10, 34] : DOWN,
          right: blowing ? [10, 34] : hang,
          look: {
            closed: blowing && puff.some((a) => t > a && t < a + 0.2),
            size: 1 + 0.1 * puff.reduce((a, b) => a + pulse(t, b - 0.05, 0.3), 0),
            grin: t > 1.5 && t < 2.55 ? 1 : 0,
          },
        };
      else if (t < 3.25)
        p = {
          x: goal,
          y: mix(52, 55, fall) - hop(fall, 5),
          s: 0.54,
          sy: 1 - 0.35 * pulse(t, POP + 0.35, 0.16),
          left: [44, fall < 1 ? 4 : 60],
          right: fall < 1 ? [6, -14] : [44, 60],
          look: { grin: 0, eyes: fall < 1 ? 0 : 3 * Math.sin(t * 9) },
        };
      else {
        const e = ease(back);
        p = {
          x: mix(goal, home.x, e),
          y: mix(55, home.y, e) - Math.abs(Math.sin(back * 13)) * 2.5,
          s: mix(0.54, 1, e),
          rot: 4 * Math.sin(back * 13),
          look: { dy: 0, wink: t > 3.75 },
        };
      }
      const string = blowing || t > POP ? '' : line(`M${at.x} ${at.y + r} L${x + 1.5} ${y - 39 * s}`, CREAM, 0.9);
      const scraps =
        t > POP && t < POP + 0.5
          ? Array.from({ length: 9 }, (_, i) => {
              const v = (t - POP) / 0.5;
              const a = (i / 9) * 2 * Math.PI;
              return `<path transform="translate(${knot.x + Math.cos(a) * 24 * ease(v)} ${at.y + Math.sin(a) * 15 * ease(v) + 14 * v * v}) rotate(${v * 400 + i * 50})" d="M-2.500 -1 L2 -2 L1 2Z" fill="${ORANGE}" opacity="${1 - v}"/>`;
            }).join('')
          : '';
      return {
        front:
          string +
          puppet(p) +
          (t < POP && fill > 0 ? bubble : '') +
          scraps +
          bang(knot.x, at.y, (t - POP) / 0.25, 1.5) +
          shout('PENG!', goal - 20, 15, (t - POP) / 0.6, 13),
      };
    });
    return {
      ball: rollIn(t, 3.85, g),
      ...scene,
      monthDim: 1 - 0.8 * between(t, 1.6, 1.9) * (1 - between(t, 3.7, 3.9)),
      chars: (i) => {
        // Sie weichen ihm aus, beim Knall erschrecken sie
        const near = lift * (t < POP + 0.4 ? Math.max(0, 1 - Math.abs(x - g.chars[i]) / 20) : 0);
        const side = g.chars[i] < x ? -1 : 1;
        const shock = hop((t - POP - Math.abs(i - 7.5) * 0.025) / 0.28, 9);
        return { move: move(side * 5 * near, -shock, side * 14 * near + (shock ? (i % 2 ? 9 : -9) * (shock / 9) : 0)) };
      },
    };
  },
};

// --- 42 Seifenblase: Das G schwebt davon

const seifenblase = {
  length: 4.8,
  frame: (t, g) => {
    const home = homeOf(g);
    const G = 3;
    const POP = 2.95;
    const blow = between(t, 0.5, 0.6) * (1 - between(t, 1.15, 1.3));
    const wand = { x: home.x + 15, y: 24 };
    const grow = between(t, 0.55, 1.1);
    const way = clamp((t - 1.1) / 0.45);
    const rise = ease((t - 1.6) / 1.2);
    const r = mix(1, 11.5, grow);
    const wob = Math.sin(t * 8) * 0.06;
    const c =
      t < 1.1
        ? { x: wand.x + r, y: wand.y }
        : {
            x: mix(wand.x + r, g.chars[G], ease(way)) + 34 * rise + Math.sin(t * 5) * 2 * rise,
            y: mix(wand.y, 23, ease(way)) - 11 * rise - hop(way, 7),
          };
    const film = (x, y, q, k = 0) =>
      `<g transform="translate(${x} ${y}) scale(${1 + k} ${1 - k})"><circle r="${q}" fill="${CREAM}" fill-opacity="0.100" stroke="${CREAM}" stroke-width="1.100"/><path d="M${-q * 0.62} ${-q * 0.25} Q${-q * 0.5} ${-q * 0.62} ${-q * 0.1} ${-q * 0.68}" fill="none" stroke="#FFFFFF" stroke-width="${Math.max(0.6, q * 0.15)}" stroke-linecap="round"/></g>`;
    const small = Array.from({ length: 7 }, (_, i) => {
      const v = (t - 0.7 - i * 0.17) / 1.7;
      if (v <= 0 || v >= 1) return '';
      return film(
        wand.x + 8 + v * (50 + 90 * noise(i, 2.9)),
        30 - 30 * v + 7 * Math.sin(v * 8 + i),
        1.6 + 2.2 * noise(i, 7.1),
      );
    }).join('');
    const off = t > 1.55 && t < POP;
    const scene = act(t, g, 4.05, () => ({
      front:
        puppet({
          ...home,
          left: DOWN,
          right: t < 1.5 ? [23, 32] : off ? [44, 8] : t < 3.3 ? [18, 8] : DOWN,
          hold:
            t < 1.5
              ? `<path d="M0 6 L9 -6" stroke="${ORANGE}" stroke-width="4"/><circle cx="13" cy="-12" r="8" fill="none" stroke="${ORANGE}" stroke-width="3.500"/>`
              : '',
          look: {
            size: 1 + 0.05 * blow,
            eyes: t > 0.5 && t < 3.3 ? 3.5 : 0,
            grin: off || t > 3.45 ? 1 : 0,
            turn: 6 * rise * (t < POP ? 1 : 0),
            wink: t > 3.6 && t < 3.95,
            extra: blow > 0.3 ? dot(3, 12, 4, DARK) : '',
          },
        }) +
        small +
        (t > 0.55 && t < POP ? film(c.x, c.y, r, wob) : '') +
        bang(g.chars[G] + 34, 12, (t - POP) / 0.25, 1.1, CREAM),
    }));
    return {
      ball: rollIn(t, 3.8, g),
      ...scene,
      chars: (i) => {
        if (i === G) {
          if (t < 1.55) return { move: move(0, 0, 0) };
          if (t < POP) return { move: move(c.x - g.chars[G], c.y - 23, 18 * Math.sin(t * 3)) };
          // Platsch, und mit einem Salto zurück in die Lücke
          const d = clamp((t - POP) / 0.3);
          const b = clamp((t - POP - 0.35) / 0.4);
          const x0 = c.x - g.chars[G];
          const top = -9;
          return {
            move: move(
              x0 * (1 - b),
              mix(top, -11, d * d) * (1 - b) - hop(b, 9),
              360 * b,
              1,
              1 - 0.3 * pulse(t, POP + 0.28, 0.14),
            ),
          };
        }
        // Nachbarn rücken zusammen, wer darunter steht, duckt sich
        const gap = (t > 1.7 ? between(t, 1.7, 1.95) : 0) * (1 - between(t, POP + 0.3, POP + 0.5));
        const under = t > POP && t < POP + 0.45 ? Math.max(0, 1 - Math.abs(g.chars[i] - g.chars[G] - 34) / 14) : 0;
        const lean = i === 2 ? 2.5 : i === 4 ? -2.5 : 0;
        return {
          move: move(
            lean * gap,
            -hop((t - POP - 0.7 - Math.abs(i - 3) * 0.03) / 0.25, 4),
            lean * 3 * gap,
            1 + 0.15 * under,
            1 - 0.35 * under,
          ),
        };
      },
    };
  },
};

// --- 43 Regenwolke: Sie verfolgt nur ihn

const regen = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const s = 0.66;
    const far = g.chars[6];
    const path = (v) => home.x + (far - home.x) * (between(v, 1.25, 1.75) - between(v, 2.25, 2.75));
    const x = path(t);
    const small = between(t, 0.35, 0.6) * (1 - between(t, 3.75, 3.95));
    const out = ease((t - 3.45) / 0.55);
    const cloudX =
      (t < 0.9 ? mix(g.end + 20, home.x, ease((t - 0.1) / 0.75)) : path(t - 0.22)) + (g.end + 30 - home.x) * out;
    const BOLT = 3.05;
    const rain = between(t, 0.8, 0.95) * (1 - between(t, 3.3, 3.45));
    const runs = (t > 1.25 && t < 1.8) || (t > 2.25 && t < 2.8);
    const feet = mix(home.y, 53, small);
    const flash = t > BOLT && t < BOLT + 0.4 ? (Math.sin(t * 60) > 0 ? 1 : 0.35) : 0;
    const fade = clamp((g.end - 2 - cloudX) / 16);
    const cloud = `<g opacity="${fade}" transform="translate(${cloudX} ${10 + Math.sin(t * 5)})"><path d="M-15 6 Q-21 6 -20 0 Q-19 -5 -13 -4 Q-11 -11 -3 -10 Q4 -13 9 -6 Q17 -8 18 -1 Q20 6 14 6Z" fill="${GREY}" stroke="${DARK}" stroke-width="1.200"/>${dot(-4, -1, 1.1, DARK)}${dot(4, -1, 1.1, DARK)}${t < 3.3 ? line('M-3.500 -4 L-5.500 -5 M3.500 -4 L5.500 -5 M-2.500 3 Q0 1 2.500 3', DARK, 1) : line('M-3 2 Q0 4.500 3 2', DARK, 1)}</g>`;
    const drops = Array.from({ length: 11 }, (_, i) => {
      const v = (t * 2.3 + noise(i, 5.7)) % 1;
      const dx = (noise(i, 8.3) - 0.5) * 28;
      return line(
        `M${cloudX + dx} ${18 + 34 * v} l-0.700 4`,
        '#9DB4D3',
        1.3,
        `opacity="${rain * (1 - v * 0.5) * fade}"`,
      );
    }).join('');
    const bolt =
      t > BOLT && t < BOLT + 0.22
        ? `<path d="M${cloudX - 2} 15 L${cloudX - 6} 25 L${cloudX - 1} 24 L${cloudX - 5} 35 L${cloudX + 6} 21 L${cloudX + 1} 22 L${cloudX + 4} 15Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="1"/>`
        : '';
    const fried = t > BOLT && t < 3.75;
    const scene = act(t, g, 4.1, () => ({
      front:
        puppet({
          x: x + (flash ? Math.sin(t * 90) * 1.2 : 0),
          y: feet - (runs ? Math.abs(Math.sin(t * 20)) * 2.5 : 0) - 5 * pulse(t, BOLT, 0.25),
          s: mix(1, s, small),
          rot: runs ? (t < 2 ? 9 : -9) : 0,
          left: flash ? [46, 20] : rain > 0.5 ? [22, -6] : DOWN,
          right: flash ? [46, 20] : rain > 0.5 ? [22, -6] : DOWN,
          look: {
            eyes: t < 0.8 ? 3 : runs ? (t < 2 ? 3 : -3) : 0,
            grin: t < 0.7 || (t > 1.8 && t < 2.05) || t > 3.8 ? 1 : 0,
            extra: fried
              ? [-40, -20, 0, 20, 40]
                  .map(
                    (a) =>
                      `<path transform="rotate(${a})" d="M-3 -19 L0 ${-31 + 2 * Math.sin(t * 20 + a)} L3 -19Z" fill="${CREAM}" stroke="${DARK}" stroke-width="1.500"/>`,
                  )
                  .join('')
              : '',
          },
        }) +
        (fried
          ? [0, 1]
              .map((n) => {
                const v = (t - BOLT - 0.2 - n * 0.2) / 0.5;
                return v > 0 && v < 1
                  ? dot(home.x - 4 + 8 * n + 3 * Math.sin(v * 6), 24 - 15 * v, 2 + 2 * v, '#C6CAD1', 0.7 * (1 - v))
                  : '';
              })
              .join('')
          : '') +
        drops +
        bolt +
        cloud,
    }));
    return {
      ball: rollIn(t, 3.85, g),
      ...scene,
      monthDim: 1 - 0.8 * between(t, 1.2, 1.4) * (1 - between(t, 2.65, 2.9)),
      chars: (i) => {
        const wet = rain * Math.max(0, 1 - Math.abs(cloudX - g.chars[i]) / 22);
        const giggle = laughing(t, 3.3, 3.95) * clamp((3.95 - t) / 0.2);
        return { move: move(0, -giggle, Math.sin(t * 30 + i) * 3.5 * wet, 1, 1 - 0.14 * wet) };
      },
    };
  },
};

// --- 44 Biene

const beeArt = (x, y, flip, t) =>
  `<g transform="translate(${x} ${y}) scale(${flip} 1)"><ellipse cx="-0.500" cy="${-4}" rx="2" ry="${3.4 * (0.5 + 0.5 * Math.abs(Math.sin(t * 60)))}" fill="${CREAM}" opacity="0.800"/><ellipse rx="5" ry="3.500" fill="${ORANGE}" stroke="${DARK}" stroke-width="0.800"/><path d="M-1.500 -3.200 L-1.500 3.200 M1.300 -3.200 L1.300 3.200" stroke="${DARK}" stroke-width="1.500"/><path d="M5 0 L7.500 0" stroke="${CREAM}" stroke-width="1"/>${dot(-3.3, -0.6, 0.8, DARK)}</g>`;
const biene = {
  length: 4.7,
  frame: (t, g) => {
    const home = homeOf(g);
    const nose = { x: home.x, y: g.logo.y + 9.5 };
    const SIT = 2.1;
    const SLAP = 2.65;
    const at = (v) => {
      if (v < 1.05) {
        const u = clamp((v - 0.1) / 0.95);
        return { x: mix(g.end + 10, home.x + 22, u) + 8 * Math.sin(u * 15), y: 12 + 7 * Math.sin(u * 13) };
      }
      if (v < 1.95) {
        const a = (v - 1.05) * 9;
        return { x: home.x + 22 * Math.cos(a), y: 20 - 13 * Math.sin(a) };
      }
      if (v < SLAP) {
        const u = ease((v - 1.95) / 0.15);
        const a = 0.9 * 9;
        return { x: mix(home.x + 22 * Math.cos(a), nose.x, u), y: mix(20 - 13 * Math.sin(a), nose.y + 3, u) };
      }
      const u = (v - SLAP + 0.06) / 0.95;
      return { x: mix(nose.x, g.end + 24, u) + 7 * Math.sin(u * 14), y: mix(6, 14, u) + 6 * Math.cos(u * 12) };
    };
    const bee = at(t);
    const before = at(t - 0.03);
    const flail = t > 1.05 && t < 1.95;
    const sits = t > SIT && t < SLAP - 0.05;
    const slap = between(t, SLAP - 0.1, SLAP) * (1 - between(t, SLAP + 0.25, SLAP + 0.45));
    const wind = between(t, SLAP - 0.35, SLAP - 0.15) * (1 - between(t, SLAP - 0.1, SLAP));
    const arms = (m) =>
      flail
        ? [38 + 8 * Math.sin(t * 24 + m), 20 + 24 * Math.sin(t * 21 + 2 * m)]
        : slap || wind
          ? [mix(mix(36, 48, wind), 12, slap), mix(mix(60, 16, wind), 22, slap)]
          : DOWN;
    const ouch = t > SLAP && t < 3.9;
    const scene = act(t, g, 4.05, () => ({
      front:
        puppet({
          ...home,
          x: home.x + (flail ? 2.5 * Math.sin(t * 17) : 0),
          rot: (flail ? 7 * Math.sin(t * 17) : 0) + 12 * spring(t, SLAP, 18, 4),
          left: arms(0),
          right: arms(1),
          look: {
            eyes: t < 1.05 ? 3.5 : flail ? 3.5 * Math.sign(bee.x - home.x) : 0,
            grin: t < 0.9 || t > 3.6 ? 1 : 0,
            closed: t > SLAP && t < 3.1,
            // Schielt auf die Biene, nachher hat er eine dicke Nase
            extra: sits
              ? `<g fill="${CREAM}">${dot(-6, -0.4, 4, CREAM)}${dot(6, -0.4, 4, CREAM)}</g>${dot(-3, 1, 2.9, DARK)}${dot(3, 1, 2.9, DARK)}`
              : ouch
                ? dot(
                    0,
                    5.5,
                    5.2 * clamp((t - SLAP) / 0.2) * clamp((3.9 - t) / 0.3) * (1 + 0.1 * Math.sin(t * 14)),
                    ORANGE,
                  )
                : '',
          },
        }) +
        bang(nose.x, nose.y, (t - SLAP) / 0.3, 1.7) +
        (t > SLAP && t < 3.3 ? dizzy(t, home.x, g.logo.y, 3.3) : '') +
        `<g opacity="${clamp((g.end + 2 - bee.x) / 10)}">${beeArt(bee.x, bee.y, bee.x > before.x ? 1 : -1, t)}</g>`,
    }));
    return {
      ball: rollIn(t, 3.8, g),
      ...scene,
      chars: (i) => {
        const near = Math.max(0, 1 - Math.abs(bee.x - g.chars[i]) / 17) * (t > 0.1 && (t < 1.05 || t > SLAP) ? 1 : 0);
        const giggle = laughing(t, 3.15, 3.9) * clamp((3.9 - t) / 0.2);
        return { move: move(0, 1.5 * near - giggle, (g.chars[i] < bee.x ? -1 : 1) * 15 * near, 1, 1 - 0.3 * near) };
      },
    };
  },
};

// --- 45 Staubsauger: Oje, der Schriftzug

const staubsauger = {
  length: 5,
  frame: (t, g) => {
    const home = homeOf(g);
    const x = home.x - 1;
    const suck = (i) => 0.8 + i * 0.13;
    const OOPS = 2.35;
    const BLOW = 3.15;
    const eaten =
      Array.from({ length: 10 }, (_, i) => clamp((t - suck(i) - 0.3) / 0.08)).reduce((a, b) => a + b, 0) / 10;
    const full = t < BLOW ? eaten : 1 - clamp((t - BLOW) / 0.45);
    const on = t > 0.6 && t < OOPS;
    const rumble = on || (t > BLOW - 0.3 && t < BLOW + 0.5) ? Math.sin(t * 70) * 0.5 : 0;
    const gulp = Array.from({ length: 10 }, (_, i) => pulse(t, suck(i) + 0.3, 0.16)).reduce((a, b) => a + b, 0);
    const show = between(t, 0.27, 0.45) * (1 - between(t, 3.95, 4.15));
    const fist = [40, 46];
    const hand = fistAt({ x, y: home.y }, fist);
    const mouth = { x: hand.x + 12, y: 25 };
    const bag = { x: x - 8, y: 41 };
    const r = 6.5 + 4.5 * full + 0.8 * gulp;
    const hose =
      line(
        `M${bag.x + 4} ${bag.y - 2} C${bag.x + 14} ${bag.y + 9} ${hand.x - 3} ${hand.y + 15} ${hand.x} ${hand.y}`,
        DARK,
        5.5 + gulp,
      ) +
      line(
        `M${bag.x + 4} ${bag.y - 2} C${bag.x + 14} ${bag.y + 9} ${hand.x - 3} ${hand.y + 15} ${hand.x} ${hand.y}`,
        GREY,
        3.2 + gulp,
      );
    const nozzle =
      line(`M${hand.x - 3} ${hand.y + 3} L${mouth.x - 3} ${mouth.y}`, DARK, 5) +
      line(`M${hand.x - 3} ${hand.y + 3} L${mouth.x - 3} ${mouth.y}`, GREY, 2.8) +
      `<path transform="translate(${mouth.x} ${mouth.y})" d="M-5 -2.500 L1 -7 L1 7 L-5 2.500Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="1"/>`;
    const tank = `<g transform="translate(${bag.x + rumble} ${bag.y})"><circle r="${r}" cy="${6.5 - r}" fill="${ORANGE}" stroke="${DARK}" stroke-width="1.200"/><path d="M-3.500 ${8 - 2 * r + 2.5} Q0 ${8 - 2 * r - 0.5} 3.500 ${8 - 2 * r + 2.5}" fill="none" stroke="${CREAM}" stroke-width="1.600"/>${dot(-4, 8, 2.2, GREY)}${dot(4, 8, 2.2, GREY)}</g>`;
    const air = on
      ? [0, 1, 2, 3]
          .map((i) => {
            const v = 1 - ((t * 2.6 + i / 4) % 1);
            return line(
              `M${mouth.x + 6 + 22 * v} ${mouth.y + (i - 1.5) * 6 * v} l5 ${(i - 1.5) * 1.2}`,
              CREAM,
              1,
              `opacity="${0.55 * (1 - v)}"`,
            );
          })
          .join('')
      : '';
    const scene = act(t, g, 4.3, () => ({
      front:
        `<g opacity="${show}">${tank}</g>` +
        puppet({
          x: home.x + rumble,
          y: home.y,
          rot: t > BLOW ? -9 * Math.exp(-3 * (t - BLOW)) : 0,
          left: t > OOPS && t < BLOW - 0.25 ? [20, 8] : t > BLOW - 0.25 && t < BLOW + 0.1 ? [16, 84] : DOWN,
          right: show > 0.3 ? fist : DOWN,
          look: {
            grin: t < 1.95 || t > BLOW + 0.35 ? 1 : 0,
            closed: t > 0.75 && t < 1.85,
            turn: on ? 5 * Math.sin(t * 9) : 0,
            eyes: t > 1.9 && t < BLOW - 0.3 ? 3.5 : t < BLOW ? -3 : 0,
            extra:
              t > OOPS - 0.1 && t < BLOW - 0.3 ? `<ellipse cy="12.500" rx="3.500" ry="4.500" fill="${DARK}"/>` : '',
          },
        }) +
        `<g opacity="${show}">${hose}${nozzle}</g>` +
        air +
        puffs(mouth.x + 10, mouth.y, (t - BLOW) / 0.5, 1.2),
    }));
    return {
      ball: rollIn(t, 4.05, g),
      ...scene,
      chars: (i) => {
        if (t < BLOW) {
          const v = clamp((t - suck(i)) / 0.34) ** 2;
          const pull = on ? clamp((t - suck(i) + 0.45) / 0.45) : 0;
          return {
            move: move(
              (mouth.x - g.chars[i]) * v + (pull ? Math.sin(t * 45 + i) * 0.7 : 0),
              (mouth.y - 23) * v,
              -16 * pull * (1 - v),
              1 - 0.55 * v + 0.25 * pull * (1 - v),
              1 - 0.85 * v,
            ),
            opacity: v >= 0.97 ? 0 : 1,
          };
        }
        // Verkehrt herum geschaltet: Alle fliegen wieder heraus
        const start = BLOW + (9 - i) * 0.035;
        const v = clamp((t - start) / 0.38);
        const e = 1 - (1 - v) ** 2;
        return {
          opacity: v > 0 ? 1 : 0,
          move: move(
            (mouth.x - g.chars[i]) * (1 - e),
            -hop(v, 11),
            540 * (1 - e) + 12 * spring(t, start + 0.38, 24, 7),
            mix(0.3, 1, e),
            mix(0.3, 1, e),
          ),
        };
      },
    };
  },
};

export const MISHAPS = { kanone, wippe, niesen, schluckauf, ballon, seifenblase, regen, biene, staubsauger };
