// Alle Animationen im Header. Diese Datei lädt HeaderBrand.jsx erst nach dem Start der App.
//
// Jede Animation ist eine Funktion von der Zeit (Sekunden) auf ein Bild:
//   ball      Ort und Deckkraft in Pixeln, gemessen von links oben in der Kopfzeile
//   kong      Haltung und Gesicht in den Einheiten des Logos (100 × 102), siehe HeaderKong.jsx;
//             kong.move: Kong als Ganzes, kong.upright: aufrecht, der Körper kommt aus `art`
//   chars(i)  Bewegung, Farbe und Deckkraft von Buchstabe i (0–9)
//   art       gezeichnete Requisiten hinter (back) und vor (front) Kong, als SVG
//   dim       Helligkeit von Kong und Monat
//   month(i)  Umklappen der Monatszeile
//   sparks    Funken, count: grosse Zahl beim Countdown
// `g` sind die gemessenen Orte: logo { x, y }, word { left, right, top }, chars (Mitten der Buchstaben),
// spot { x, y } (Platz des Balls), end (rechts frei bis), running (der Monat läuft).
//
// SKETCHES: Fassungen aus den anderen Dateien, die hier mit mehr Witz weitergeführt werden oder unverändert gelten.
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
  planeArt,
  NEW,
} from './basics';
import { UPRIGHT, GREY, BASE, move, noise, dot, upright } from './upright';
import { FIRST } from './first';
import { MORE, head, line, star, runAway } from './more';

const SKETCHES = { ...FIRST, ...NEW, ...UPRIGHT, ...MORE };
const WHITE = '#FFFFFF';
const REST = [36, 72];
const sum = (list, f) => list.reduce((a, v, i) => a + f(v, i), 0);
const midOf = (g) => g.logo.x + 17.3;
/** Kopf wackelt beim Lachen. */
const laughing = (t, a, b) => (t > a && t < b ? Math.abs(Math.sin((t - a) * 17)) * 3 : 0);

/** Kong steht von kurz nach dem Anfang bis `end` aufrecht, davor und danach auf allen vieren. */
function stand(t, g, end, pose) {
  if (t < 0.27 || t > end) return { kong: lookAt(t, 0.15, end + 0.45, { grin: 1 }), back: '', front: '' };
  const p = upright(g, { left: REST, right: REST, ...pose });
  if (!pose.above) return p;
  return { kong: { ...p.kong, above: true }, back: '', front: p.back + p.front };
}

/** Ball fliegt im Bogen nach rechts und rollt zum Monat. */
function toMonth(t, at, len, from, up, g) {
  const v = (t - at) / len;
  if (v >= 1) return rollIn(t, at + len, g);
  return {
    x: mix(from.x, g.word.right + 9, v),
    y: mix(from.y, g.spot.y, v * v) - hop(v, up),
    opacity: g.running ? 1 : 1 - v,
  };
}

const bang = (x, y, s, size = 1, color = ORANGE) =>
  s <= 0 || s >= 1
    ? ''
    : [0, 60, 120, 180, 240, 300]
        .map((deg) => {
          const a = ((deg + 20) * Math.PI) / 180;
          const at = (d) => `${x + Math.cos(a) * d} ${y + Math.sin(a) * d}`;
          return line(`M${at((5 + 5 * s) * size)} L${at((9 + 6 * s) * size)}`, color, 1.8, `opacity="${1 - s}"`);
        })
        .join('');

const dizzy = (t, x, y, until) =>
  [0, 1, 2, 3]
    .map((i) => {
      const a = t * 6 + (i * Math.PI) / 2;
      return star(
        x + Math.cos(a) * 11,
        y + Math.sin(a) * 3,
        3.2,
        Math.sin(a) > 0 ? ORANGE : CREAM,
        clamp((until - t) / 0.25),
      );
    })
    .join('');

// --- 1 Booty-Aufschlag: von der Seite wie gewünscht, neu mit Wucht

const booty = {
  length: SKETCHES.booty.length,
  frame: (t, g) => ({
    ...SKETCHES.booty.frame(t, g),
    // Er schüttelt sich vor Lachen, der Kopf bleibt zur Seite
    kong: {
      ...SKETCHES.booty.frame(t, g).kong,
      lift: t > 1.45 && t < 2.75 ? Math.abs(Math.sin((t - 1.45) * 14)) * 2.4 * clamp((2.75 - t) / 0.2) : 0,
    },
    // Die Buchstaben fliegen vom Schlag fast um und lachen mit
    chars: (i) => {
      const hit = 1.08 + i * 0.03;
      const giggle =
        t > 1.75 && t < 2.6 ? -Math.abs(Math.sin((t - 1.75) * 15 + i * 0.6)) * 2.2 * clamp((2.6 - t) / 0.2) : 0;
      return { move: move(0, giggle - hop((t - hit) / 0.24, 3.5), 26 * spring(t, hit, 20, 7)) };
    },
    art: { front: bang(g.logo.x + 35, g.logo.y + 9, (t - 1.05) / 0.3, 1.1) },
  }),
};

// --- 2 Hula-Hoop mit dem O

const hula = {
  length: 4.2,
  frame: (t, g) => {
    const cx = midOf(g);
    const waist = g.logo.y + 24;
    const go = clamp((t - 0.45) / 0.45);
    const spin = t > 0.9 && t < 2.75;
    const back = clamp((t - 2.75) / 0.45);
    const a = (t - 0.9) * 10;
    const hip = spin ? Math.sin(a) : 0;
    const k = stand(t, g, 3.6, {
      left: spin ? [40, 26 + 5 * hip] : REST,
      right: spin ? [40, 26 - 5 * hip] : back > 0 && back < 1 ? [46, 30] : REST,
      at: { x: hip * 2.6, y: 0 },
      sway: hip * -5,
      look: { dip: laughing(t, 1.2, 2.7) * 0.6 },
      wink: winkAt(t, 3.05),
    });
    const [rx, ry] = [15.5, 4.6];
    const ring = (upper) =>
      spin
        ? `<g transform="translate(${cx - hip * 3} ${waist + Math.sin(a * 0.5) * 2.2}) rotate(${Math.cos(a) * 10})">${line(`M${-rx} 0 A${rx} ${ry} 0 0 ${upper ? 1 : 0} ${rx} 0`, DARK, 5.4)}${line(`M${-rx} 0 A${rx} ${ry} 0 0 ${upper ? 1 : 0} ${rx} 0`, ORANGE, 3.2)}</g>`
        : '';
    return {
      ball: rollIn(t, 3.2, g),
      kong: k.kong,
      chars: (i) => {
        if (i !== 1) {
          const beat = spin ? Math.max(0, Math.sin(a + i * 0.7)) * 2.4 : 0;
          return { move: move(0, -beat - hop((t - 3.2 - i * 0.03) / 0.24, 3), spin ? hip * 5 : 0) };
        }
        const dx = cx - g.chars[1];
        if (spin) return { opacity: 0 };
        if (back > 0)
          return {
            move: move(
              dx * (1 - back),
              12 * (1 - back) - hop(back, 20),
              -360 * (1 - back),
              1 + 0.8 * (1 - back),
              1 + 0.2 * (1 - back),
            ),
            color: back < 1 ? ORANGE : '',
          };
        const crouch = pulse(t, 0.22, 0.24);
        return {
          move: move(
            dx * go,
            12 * go - hop(go, 20),
            -360 * go,
            1 + 0.8 * go + 0.15 * crouch,
            1 + 0.2 * go - 0.25 * crouch,
          ),
          color: go > 0 ? ORANGE : '',
        };
      },
      art: { back: k.back + ring(true), front: k.front + ring(false) },
    };
  },
};

// --- 3 Aufschlag: der erste geht daneben

const aufschlag = {
  length: 4.4,
  frame: (t, g) => {
    const cx = midOf(g);
    const hand = { x: cx - 12.5, y: g.logo.y + 17 };
    const top = { x: cx, y: g.logo.y - 2.6 };
    const swing = (at) =>
      (t < at ? -between(t, at - 0.3, at - 0.12) : 0) +
      (t >= at - 0.12 ? between(t, at - 0.12, at + 0.06) * 2 * (1 - between(t, at + 0.2, at + 0.45)) : 0);
    const s1 = swing(0.98);
    const s2 = swing(2.4);
    const w = t < 1.6 ? s1 : s2;
    let ball;
    if (t < 0.6) ball = { ...hand, opacity: clamp((t - 0.35) / 0.12) };
    else if (t < 1.3) {
      const v = (t - 0.6) / 0.7;
      ball = { x: mix(hand.x, top.x, v), y: mix(hand.y, top.y, v) - hop(v, 14), opacity: 1 };
    } else if (t < 1.75) {
      const v = (t - 1.3) / 0.45;
      ball = { x: mix(top.x, hand.x, v), y: mix(top.y, hand.y, v) - hop(v, 7), opacity: 1 };
    } else if (t < 2) ball = { ...hand, opacity: 1 };
    else if (t < 2.4) {
      const v = (t - 2) / 0.4;
      ball = { x: mix(hand.x, cx + 17, v), y: mix(hand.y, g.logo.y + 8, v) - hop(v, 13), opacity: 1 };
    } else ball = toMonth(t, 2.4, 0.55, { x: cx + 17, y: g.logo.y + 8 }, 14, g);
    const bonk = t > 1.3 ? spring(t, 1.3, 26, 8) : 0;
    const joy = between(t, 2.75, 2.9) * (1 - between(t, 3.5, 3.7));
    const right = [mix(38, 47, Math.abs(w)) + 0, mix(w < 0 ? mix(56, 34, -w) : mix(56, 22, clamp(w)), 4, joy)];
    const left = joy ? [mix(36, 46, joy), mix(56, 4, joy)] : [34, 47 - 7 * (pulse(t, 0.5, 0.2) + pulse(t, 1.92, 0.2))];
    const paddle = `<g transform="translate(${48 + right[0]} ${right[1]}) rotate(${mix(20, w < 0 ? -40 : 75, Math.abs(clamp(w, -1, 1)))})"><path d="M0 -4 L0 -10" stroke="${GREY}" stroke-width="7" stroke-linecap="butt"/><circle cx="0" cy="-21" r="16" fill="${ORANGE}" stroke="${DARK}" stroke-width="3"/></g>`;
    const k = stand(t, g, 3.85, {
      left,
      right,
      over: paddle,
      sway: 6 * w - 5 * bonk,
      look: {
        grin: t < 1.3 || t > 2.35 ? 1 : 0,
        dip: 6 * Math.max(0, bonk) + laughing(t, 2.8, 3.6),
        eyes: t > 1.35 && t < 1.95 ? 3 : 0,
      },
      wink: winkAt(t, 3.25),
    });
    const wind = (at) =>
      t > at && t < at + 0.25
        ? line(
            `M${cx + 14} ${g.logo.y + 2} Q${cx + 26} ${g.logo.y + 9} ${cx + 18} ${g.logo.y + 20}`,
            CREAM,
            1.4,
            `opacity="${1 - (t - at) / 0.25}"`,
          )
        : '';
    return {
      ball,
      kong: k.kong,
      // Beim Fehlschlag lachen alle, beim Treffer jubeln sie
      chars: (i) => {
        const giggle = t > 1.4 && t < 2.1 ? Math.abs(Math.sin((t - 1.4) * 15 + i)) * 2.6 * clamp((2.1 - t) / 0.15) : 0;
        return {
          move: move(0, -giggle - hop((t - 2.45 - i * 0.045) / 0.26, 5), giggle ? Math.sin(t * 20 + i) * 5 : 0),
        };
      },
      art: {
        back: k.back,
        front:
          k.front + wind(0.95) + bang(top.x, top.y, (t - 1.3) / 0.28) + bang(cx + 17, g.logo.y + 8, (t - 2.4) / 0.28),
      },
    };
  },
};

// --- 4 Ballwechsel: K gegen E, bis Kong den Ball im Mund hat

const HITS = [0.45, 0.85, 1.2, 1.5, 1.76, 1.98];
const MOUTH = 2.28;
const SPIT = 3;
const ballwechsel = {
  length: 4.6,
  frame: (t, g) => {
    const y = g.word.top - 1;
    const ends = [g.chars[0], g.chars[9]];
    const mouth = { x: g.logo.x + 8.3, y: g.logo.y + 11.6 };
    let ball;
    const n = HITS.findLastIndex((h) => t >= h);
    if (n < 0) ball = { x: ends[0], y: y - 16 * (1 - clamp(t / 0.45) ** 2), opacity: clamp(t / 0.1) };
    else if (n < HITS.length - 1) {
      const v = (t - HITS[n]) / (HITS[n + 1] - HITS[n]);
      ball = { x: mix(ends[n % 2], ends[1 - (n % 2)], v), y: y - hop(v, 9 - n), opacity: 1 };
    } else if (t < MOUTH) {
      const v = (t - 1.98) / (MOUTH - 1.98);
      ball = { x: mix(ends[1], mouth.x, v), y: mix(y, mouth.y, v) - hop(v, 4), opacity: 1 };
    } else if (t < SPIT) ball = { ...mouth, opacity: 1 };
    else ball = toMonth(t, SPIT, 0.55, mouth, 16, g);
    const inMouth = t >= MOUTH && t < SPIT;
    const shock = spring(t, MOUTH, 24, 6);
    const puff = between(t, 2.7, 2.95) * (1 - between(t, SPIT, SPIT + 0.08));
    const follow = t < MOUTH && ball.opacity ? mix(-1, 4.5, clamp((ball.x - ends[0]) / (ends[1] - ends[0]))) : 0;
    if (inMouth) ball = { ...ball, y: ball.y + 1.5 * shock };
    return {
      ball,
      kong: {
        ...lookAt(t, 0.15, 4.3, {
          eyes: follow,
          grin: t < MOUTH ? 0.75 : t < SPIT ? 1 : clamp((t - SPIT - 0.25) / 0.12),
          size: 1.18 + 0.12 * puff,
          dip: 5 * shock + laughing(t, 3.4, 4),
        }),
        tilt: -9 * shock,
        ...winkAt(t, 3.75),
      },
      chars: (i) => {
        const nod = sum(HITS, (h, k) => (k % 2 === (i === 0 ? 0 : 1) ? pulse(t, h - 0.08, 0.24) : 0));
        if (i === 0) return { move: move(0, -3 * nod, 24 * nod) };
        if (i === 9) return { move: move(0, -3 * nod, -24 * nod) };
        // Die in der Mitte ducken sich unter dem Ball weg
        const near = t < 1.98 && t > 0.45 ? Math.max(0, 1 - Math.abs(ball.x - g.chars[i]) / 13) : 0;
        const oops = hop((t - MOUTH - i * 0.02) / 0.26, 4);
        return { move: move(0, -oops, 0, 1 + 0.14 * near, 1 - 0.3 * near) };
      },
      art: {
        front:
          (inMouth ? dot(mouth.x, mouth.y + 1.5 * shock, 4.7, DARK) : '') +
          bang(mouth.x, mouth.y, (t - MOUTH) / 0.3, 1.3),
      },
    };
  },
};

// --- 5 Kopfball: einer zu hoch

const kopfball = {
  length: 4.3,
  frame: (t, g) => {
    const s = 0.76;
    const cx = midOf(g);
    const small = mix(1, s, between(t, 0.27, 0.42) * (1 - between(t, 3.5, 3.7)));
    const topY = g.logo.y + BASE - 35 * s - 4;
    const hits = [0.75, 1.1, 1.5];
    const FALL = 2.5;
    let ball = HIDDEN;
    if (t > 0.45 && t < 0.75) ball = { x: cx, y: mix(-6, topY, ((t - 0.45) / 0.3) ** 2), opacity: 1 };
    else if (t >= 0.75 && t < 1.1) ball = { x: cx, y: topY - hop((t - 0.75) / 0.35, 7), opacity: 1 };
    else if (t >= 1.1 && t < 1.5) ball = { x: cx, y: topY - hop((t - 1.1) / 0.4, 11), opacity: 1 };
    else if (t >= 1.5 && t < FALL) {
      const v = (t - 1.5) / (FALL - 1.5);
      ball = { x: cx, y: topY - hop(v, 95), opacity: 1 };
    } else if (t >= FALL) ball = toMonth(t, FALL, 0.55, { x: cx, y: topY }, 12, g);
    const knock = sum(hits, (h) => pulse(t, h - 0.04, 0.2));
    const bonk = spring(t, FALL, 24, 6);
    const wait = t > 1.75 && t < FALL;
    const k = stand(t, g, 3.75, {
      s: small,
      left: wait ? [46, 34] : knock ? [40, 50] : [38, 62],
      right: wait ? [46, 34] : knock ? [40, 50] : [38, 62],
      sway: t > FALL ? 9 * bonk : Math.sin(t * 9) * 3,
      look: {
        grin: wait ? 0 : 1,
        eyes: wait ? (Math.sin((t - 1.75) * 9) > 0 ? 3 : -3) : 0,
        up: wait ? -1.5 : 0,
        dip: -4 * knock + 7 * Math.max(0, bonk) + laughing(t, 2.95, 3.6),
      },
      wink: winkAt(t, 3.15),
    });
    return {
      ball,
      kong: k.kong,
      chars: (i) => ({
        move: move(
          0,
          -sum([...hits, FALL], (h, n) => hop((t - h - i * 0.02) / 0.24, n === 3 ? 7 : 2.5)),
          t > FALL ? 14 * spring(t, FALL + 0.1, 26, 7) * (i % 2 ? 1 : -1) : 0,
        ),
      }),
      art: {
        back: k.back,
        front:
          k.front +
          bang(cx, topY + 2, (t - FALL) / 0.3, 1.3) +
          (t > FALL && t < 3.5 ? dizzy(t, cx, topY + 5, 3.5) : ''),
      },
    };
  },
};

// --- 6 Buchstaben-Hüpfer: von vorne, mit Freudentanz

const klettern = {
  length: 4.45,
  frame: (t, g) => {
    const base = SKETCHES.klettern.frame(t, g);
    const m = base.kong.move;
    const onTop = t > 0.3 && t < 3.02;
    const dance = t > 1.9 && t < 2.72;
    const flap = Math.sin(t * 26) * 12;
    const landed = t > 3.2;
    const fall = t >= 3 && t < 3.2;
    const p = {
      at: { x: m.x + (dance ? Math.sin(t * 15) * 2.4 : 0), y: m.y },
      s: m.s * (landed ? m.sy : 1),
      left: landed ? [44, 60] : [44, 18 + flap],
      right: landed ? [44, 60] : [44, 18 - flap],
      sway: dance ? Math.sin(t * 15) * 13 : fall ? 0 : Math.sin(t * 22) * 5,
      look: { grin: 1, dip: laughing(t, 3.35, 3.8) },
      wink: winkAt(t, 3.45),
      above: onTop,
    };
    const k = stand(t, g, 3.85, p);
    return {
      ...base,
      kong: k.kong,
      art: { back: k.back, front: k.front + (landed && t < 3.8 ? dizzy(t, midOf(g), g.logo.y - 1, 3.8) : '') },
    };
  },
};

// --- 7 Flieger: Kong fliegt selbst

const flieger = {
  length: 4.2,
  frame: (t, g) => {
    const base = SKETCHES.flieger.frame(t, g);
    const { x, y, tilt, from, to } = base.plane;
    const jump = 0.25 + ((from - g.logo.x - 24) / (from - to)) * 2.25;
    const land = jump + 0.38;
    const flying = t < jump;
    const visible = clamp((g.end - 4 - x) / 14);
    let front = '';
    if (t > 0.25 && t < 2.5) {
      const bob = Math.sin(t * 12) * 0.5;
      const pilot = flying ? head(-1, -8.5 + bob, 0.31, { grin: 1, wink: t > 1.2 && t < 1.6 }) : '';
      const scarf = flying
        ? line(`M5 -5 Q10 ${-7 + Math.sin(t * 22) * 2} 16 ${-6 + Math.sin(t * 22 + 1) * 3}`, ORANGE, 2)
        : '';
      front = `<g opacity="${visible}">${planeArt(x, y, tilt, t, x < g.chars[0] - 25)}<g transform="translate(${x} ${y}) rotate(${tilt})">${scarf}${pilot}</g></g>`;
    }
    const v = clamp((t - jump) / 0.38);
    let kong;
    if (flying) {
      kong = runAway(t, 0.02, 9);
    } else {
      kong = {
        ...lookAt(t, jump - 0.2, 4.05, { grin: 1, dip: laughing(t, land + 0.3, 3.6), size: 1.18 }),
        ...winkAt(t, 3.2),
      };
      kong.move = {
        x: (g.logo.x - g.logo.x + 6) * (1 - v),
        y: -34 * (1 - v * v),
        s: mix(0.6, 1, v),
        sy: t > land ? 1 - 0.3 * Math.max(0, 1 - (t - land) / 0.2) : 1,
      };
    }
    return {
      ...base,
      kong,
      kongDim: kong.hidden ? 0 : 1,
      chars: (i) => {
        const c = base.chars(i);
        return t > land ? { ...c, move: `${c.move} translateY(${-hop((t - land - i * 0.03) / 0.26, 5)}px)` } : c;
      },
      art: { front },
    };
  },
};

// --- 9 Bananenschale: mit Händen und Lachanfall

const banane = {
  length: 4.6,
  frame: (t, g) => {
    const base = SKETCHES.banane.frame(t, g);
    const bites = [0.75, 1.05, 1.35];
    const eaten = bites.filter((b) => t >= b).length;
    const lift = sum(bites, (b) => pulse(t, b - 0.13, 0.22));
    const holding = t < 1.65;
    const wind = between(t, 1.45, 1.6) * (1 - between(t, 1.6, 1.7));
    const roar = t > 2.55 && t < 3.75;
    const right = holding
      ? [mix(mix(34, 14, lift), 46, wind), mix(mix(50, 40, lift), 20, wind)]
      : roar
        ? [20, 66]
        : t < 1.95
          ? [48, 40]
          : REST;
    const len = 23 - eaten * 7;
    const fruit =
      holding && t > 0.3
        ? `<g transform="translate(${48 + right[0]} ${right[1]}) rotate(${mix(-18, -50, lift)}) "><path d="M-6 0 L-6 ${-len} Q0 ${-len - (eaten ? -4 : 7)} 6 ${-len} L6 0Z" fill="#FFF8DC" stroke="${DARK}" stroke-width="2.500"/><path d="M-7 14 Q0 21 7 14 L8 -3 L20 8 Q17 -9 6 -10 L0 -4 L-6 -10 Q-17 -9 -20 8 L-8 -3Z" fill="${ORANGE}" stroke="${DARK}" stroke-width="2.500"/></g>`
        : '';
    const chew = holding && eaten ? Math.abs(Math.sin(t * 16)) : 0;
    const k = stand(t, g, 3.95, {
      right,
      left: roar ? [18, 70] : REST,
      over: fruit,
      at: { x: 0, y: roar ? -Math.abs(Math.sin((t - 2.55) * 13)) * 3 : 0 },
      sway: roar ? Math.sin((t - 2.55) * 6.5) * 11 : 0,
      look: {
        grin: holding ? 0.45 + 0.55 * Math.max(lift, 1 - chew) : 1,
        dip: chew * 2 + laughing(t, 2.55, 3.75),
        eyes: !holding && t < 2.55 ? 3.5 : 0,
      },
      wink: winkAt(t, 3.45),
    });
    const peel = t >= 1.65 ? base.art.front : '';
    return { ...base, ball: rollIn(t, 3.65, g), kong: k.kong, art: { back: k.back, front: k.front + peel } };
  },
};

// --- 10 Licht aus: Kongs Grinsen leuchtet mit

const licht = {
  length: 4.3,
  frame: (t, g) => {
    const base = SKETCHES.licht.frame(t, g);
    const on = 2.98;
    const dark = t > 0.5 && t < 2.85;
    const grin = between(t, 0.95, 1.1);
    const mouth =
      dark && grin
        ? `<g transform="translate(${g.logo.x + 8.3} ${g.logo.y + 11.4}) scale(${0.46 * grin})"><path d="M-14 -5 Q0 1 14 -5 Q11 8 0 8 Q-11 8 -14 -5Z" fill="${ORANGE}"/><path d="M-6 -3 L-6 7 M0 -2 L0 8 M6 -3 L6 7" stroke="${DARK}" stroke-width="1.400"/></g>`
        : '';
    if (t < on || t > 3.8)
      return {
        ...base,
        kong: t > 3.8 ? { ...lookAt(t, 0.4, 4.2, { grin: 1 }) } : base.kong,
        art: { front: (base.art?.front || '') + mouth },
      };
    // Ertappt: Hände hoch, unschuldiges Lachen
    const shrug = 1 - between(t, 3.6, 3.75);
    const k = upright(g, {
      left: [mix(36, 46, shrug), mix(72, 30, shrug)],
      right: [mix(36, 46, shrug), mix(72, 30, shrug)],
      at: { x: 0, y: -hop((t - on) / 0.2, 4) },
      look: { grin: 1, eyes: t < 3.3 ? (t < 3.14 ? -3 : 3) : 0 },
      wink: winkAt(t, 3.32),
    });
    return { ...base, kong: k.kong, art: { back: k.back, front: k.front } };
  },
};

// --- 11 Domino: ein Stups und ganz unschuldig

const domino = {
  length: 4.3,
  frame: (t, g) => {
    const near = between(t, 0.27, 0.42) * (1 - between(t, 0.85, 1.1));
    const poke = between(t, 0.44, 0.54) * (1 - between(t, 0.62, 0.8));
    const innocent = t > 1 && t < 1.75;
    const roar = t > 1.8 && t < 3.2;
    const k = stand(t, g, 3.65, {
      at: { x: 9 * near, y: roar ? -Math.abs(Math.sin((t - 1.8) * 13)) * 2.6 : 0 },
      right: innocent ? [14, 80] : roar ? [20, 66] : [mix(36, 60, poke), mix(56, 38, poke)],
      left: innocent ? [14, 80] : roar ? [18, 70] : REST,
      sway: roar ? Math.sin((t - 1.8) * 6.5) * 9 : 6 * poke,
      look: { grin: innocent ? 0 : 1, eyes: innocent ? -4 : 0, up: innocent ? -1.5 : 0, dip: laughing(t, 1.8, 3.2) },
      wink: winkAt(t, 3.15),
    });
    // Er pfeift und schaut weg
    const notes = innocent
      ? [0, 1]
          .map((n) => {
            const s = (t - 1.05 - n * 0.28) / 0.6;
            return s > 0 && s < 1
              ? `<g transform="translate(${g.logo.x + 4 - 7 * s} ${g.logo.y + 6 - 12 * s})" opacity="${1 - s}">${dot(0, 0, 1.7, ORANGE)}${line('M1.400 0 L1.400 -6 L4 -5', ORANGE, 1.1)}</g>`
              : '';
          })
          .join('')
      : '';
    return {
      ...SKETCHES.domino.frame(t, g),
      kong: k.kong,
      art: { back: k.back, front: k.front + notes + bang(g.chars[0] - 5, 21, (t - 0.55) / 0.25, 0.8) },
    };
  },
};

// --- 12 Ufo: Kong zappelt im Strahl

const ufo = {
  length: 4.6,
  frame: (t, g) => {
    const base = SKETCHES.ufo.frame(t, g);
    const m = t < 3 ? base.kong.move : { x: 0, y: 0, s: 1, sy: 1 };
    const beam = (t > 0.85 && t < 1.45) || (t > 2.35 && t < 2.6);
    const proud = t > 2.75 && t < 3.7;
    const flap = Math.sin(t * 34) * 16;
    const k = stand(t, g, 4.05, {
      at: { x: 0, y: m.y - (proud ? hop(((t - 2.75) % 0.32) / 0.32, 4) : 0) },
      s: m.s * (m.sy || 1),
      left: beam ? [46, 34 + flap] : proud ? [46, 6] : t < 0.85 ? [36, 62] : REST,
      right: beam ? [46, 34 - flap] : proud ? [46, 6] : t < 0.85 ? [36, 62] : REST,
      sway: beam ? Math.sin(t * 20) * 12 : 0,
      look: {
        grin: beam && t < 2 ? 0 : 1,
        eyes: t < 0.85 ? 3 * (1 - between(t, 0.4, 0.75)) : 0,
        up: t < 0.85 ? -1.5 : 0,
        dip: laughing(t, 3, 3.7),
      },
      wink: winkAt(t, 3.5),
    });
    const gone = m.s < 0.2;
    return {
      ...base,
      kong: k.kong,
      kongDim: gone || base.kongDim === 0 ? 0 : 1,
      art: { back: gone ? '' : k.back, front: (gone ? '' : k.front) + base.art.front },
    };
  },
};

// --- 13 Kaugummi: am Schluss klebt er im Gesicht

const kaugummi = {
  length: 4.5,
  frame: (t, g) => {
    const POP = 2.35;
    const base = SKETCHES.kaugummi.frame(t, g);
    const size = t < POP ? 1.2 + 10 * between(t, 0.55, 1.6) + 0.5 * Math.sin(t * 9) * clamp(t - 1.2) : 0;
    const { y } = base.kong.move;
    const swing = y < -2 && t < POP ? Math.sin(t * 6) * 4 : 0;
    const c = { x: g.logo.x + 8.3 + swing * 0.5, y: g.logo.y + 11.5 + y + size * 0.72 };
    let front = '';
    if (t > 0.55 && t < POP)
      front =
        dot(c.x, c.y, size + 0.8, DARK) +
        dot(c.x, c.y, size, ORANGE) +
        line(
          `M${c.x - size * 0.55} ${c.y - size * 0.35} Q${c.x - size * 0.45} ${c.y - size * 0.65} ${c.x - size * 0.1} ${c.y - size * 0.72}`,
          CREAM,
          size * 0.14,
        );
    // Kleckse im Gesicht, bis Kong sie abschleckt
    const stuck = t >= POP ? 1 - between(t, 3.3, 3.5) : 0;
    const fx = g.logo.x + 8.3;
    const fy = g.logo.y + 7 + y;
    if (stuck > 0)
      front += [
        [-1, 4.5, 4.6],
        [-5.5, 1, 2.3],
        [5, 6.5, 2.6],
        [4.8, -1.5, 1.8],
        [-4.8, 8, 2],
      ]
        .map(([a, b, r]) => dot(fx + a * stuck, fy + b, r * stuck, ORANGE))
        .join('');
    const blink = t > POP + 0.5 && t < 3.2 && (t * 3) % 1 < 0.25;
    return {
      ...base,
      kong: {
        ...base.kong,
        ...lookAt(t, 0.15, 4.3, {
          dip: t < 0.6 ? Math.abs(Math.sin(t * 14)) * 2 : laughing(t, 3.5, 4.1),
          grin: t < 0.55 ? 1 : t > 3.35 ? 1 : 0,
          eyes: t > 0.8 && t < POP ? 1.5 * Math.sin(t * 5) : 0,
          size: 1.15,
        }),
        tilt: swing,
        hipTurn: base.kong.hipTurn,
        move: base.kong.move,
        sleep: blink,
        ...winkAt(t, 3.65),
      },
      art: { front },
    };
  },
};

// --- 14 Hütchenspiel: zuerst hebt sich der falsche Buchstabe

const SHUFFLED = 2.49;
const salat = {
  length: 4.7,
  frame: (t, g) => {
    const wrong = SHUFFLED + 0.12;
    const right = wrong + 0.62;
    // Bis zum Ende des Mischens wie bisher
    const base = SKETCHES.salat.frame(Math.min(t, SHUFFLED), g);
    const playing = t > 1 && t < SHUFFLED;
    const show = t > right && t < right + 0.7;
    const wave = Math.sin(t * 17) * 12;
    const roar = t > wrong + 0.2 && t < right;
    const k = stand(t, g, 4.15, {
      left: playing ? [42, 42 + wave] : roar ? [18, 70] : REST,
      right: playing ? [42, 42 - wave] : roar ? [20, 66] : show ? [50, 40] : t < 1 ? [46, 44] : REST,
      sway: playing ? Math.sin(t * 9) * 5 : roar ? Math.sin(t * 13) * 6 : 0,
      look: { grin: 1, eyes: playing ? Math.sin(t * 9) * 3.5 : 0, dip: laughing(t, wrong + 0.2, right) },
      wink: winkAt(t, 3.55),
    });
    const lift = (at) => hop((t - at) / 0.55, 10);
    let { ball } = base;
    if (t > SHUFFLED) {
      ball = HIDDEN;
      if (t > right + 0.1) {
        const v = clamp((t - right - 0.35) / 0.7);
        ball = {
          x: mix(g.chars[1], g.spot.x, ease(v)),
          y: mix(24.5, g.spot.y, ease(v)) - hop(v, 3),
          opacity: g.running || v < 1 ? 1 : 0,
        };
      }
    }
    return {
      ...base,
      ball,
      kong: k.kong,
      chars: (i) => {
        if (t < SHUFFLED) return base.chars(i);
        const giggle = roar ? Math.abs(Math.sin(t * 16 + i)) * 2 : 0;
        return { move: move(0, -(i === 7 ? lift(wrong) : giggle) - (i === 1 ? lift(right) * 1.1 : 0)) };
      },
      art: {
        back: k.back,
        front:
          k.front +
          (t > wrong + 0.12 && t < wrong + 0.42 ? line(`M${g.chars[7] - 3} 22 l6 6 m0 -6 l-6 6`, ORANGE, 1.8) : ''),
      },
    };
  },
};

// --- 15 Gewichtheben: am Schluss einhändig

const stemmen = {
  length: 4.5,
  frame: (t, g) => {
    const mid = (g.word.left + g.word.right) / 2 - (g.logo.x + 18);
    const run = between(t, 0.27, 0.75);
    const home = between(t, 3.3, 3.8);
    const x = mid * run * (1 - home);
    const hoist = between(t, 1.05, 1.5) * (1 - clamp((t - 2.85) / 0.16) ** 2);
    const one = between(t, 1.95, 2.1) * (1 - between(t, 2.6, 2.75));
    const strain = t > 1.05 && t < 2 ? Math.sin(t * 46) * 0.9 : one * Math.sin(t * 9) * 1.5;
    const fistY = mix(33, -9, hoist);
    const working = t > 0.75 && t < 3.3;
    const k = stand(t, g, 3.85, {
      left: working ? [mix(40, 46, one), mix(fistY, 50 + Math.sin(t * 22) * 10, one)] : REST,
      right: working ? [mix(40, 22, one), fistY] : REST,
      at: { x: x + strain * 0.5, y: 6.5 * run * (1 - home) - hop(run, 5) - hop(home, 8) },
      s: mix(1, 0.86, run * (1 - home)),
      look: { grin: t > 1.05 && t < 1.55 ? 0.55 : 1, dip: working ? 2 - 2 * hoist + laughing(t, 3, 3.3) : -1 },
      wink: winkAt(t, 2.15),
    });
    const sweat =
      t > 1.1 && t < 1.95
        ? [-1, 1]
            .map((m, i) => {
              const s = (t * 2.2 + i * 0.5) % 1;
              return dot(
                g.logo.x + 17.3 + x + m * (9 + 9 * s),
                g.logo.y + 12 - 7 * s + 14 * s * s,
                1.3,
                '#C6CAD1',
                1 - s,
              );
            })
            .join('')
        : '';
    return { ...SKETCHES.stemmen.frame(t, g), kong: k.kong, art: { back: k.back, front: k.front + sweat } };
  },
};

// --- 16 Schnee: Kong wird zum Schneemann

const FLAKES = Array.from({ length: 48 }, (_, i) => ({
  a: noise(i, 12.9898),
  b: noise(i, 78.233),
  c: noise(i, 37.719),
}));
const BURST = 3;
const schnee = {
  length: 4.7,
  frame: (t, g) => {
    const cx = midOf(g);
    const span = g.end - 10;
    const deep = between(t, 0.7, 2.4);
    const flakes = FLAKES.map(({ a, b, c }) => {
      const s = t - 0.1 - c * 2.1;
      const y = -4 + s * (24 + 16 * b);
      return s < 0 || y > 58
        ? ''
        : dot(6 + a * span + Math.sin(s * 3 + b * 6) * 3, y, b > 0.5 ? 1.3 : 0.9, WHITE, 0.9 * clamp((56 - y) / 8));
    }).join('');
    let snow = '';
    if (t < BURST) {
      if (deep > 0)
        g.chars.forEach((x) => {
          const h = 4.2 * deep;
          const y = TOP - 0.6;
          snow += `<path d="M${x - 5.6} ${y} Q${x - 5.6} ${y - h} ${x} ${y - h} Q${x + 5.6} ${y - h} ${x + 5.6} ${y}Z" fill="${WHITE}"/>`;
        });
      const ball = (y, r, at) => {
        const v = between(t, at, at + 0.55);
        return v ? dot(cx, y, r * v + 0.9, DARK, v) + dot(cx, y, r * v, WHITE) : '';
      };
      const wiggle = t > 2.75 ? Math.sin(t * 60) * 1.1 : 0;
      snow += `<g transform="translate(${wiggle} 0)">${ball(g.logo.y + 27, 11.5, 0.9)}${ball(g.logo.y + 16, 8.8, 1.3)}${ball(g.logo.y + 6.5, 7.4, 1.7)}`;
      if (t > 2.1) {
        const open = t > 2.5 && t < 2.6 ? 0.15 : 1;
        snow += `<ellipse cx="${cx - 2.5}" cy="${g.logo.y + 5}" rx="1" ry="${1.2 * open}" fill="${DARK}"/><ellipse cx="${cx + 2.5}" cy="${g.logo.y + 5}" rx="1" ry="${1.2 * open}" fill="${DARK}"/><path d="M${cx - 0.5} ${g.logo.y + 6.5} l9 1.600 l-9 1.400Z" fill="${ORANGE}"/>${dot(cx, g.logo.y + 14, 0.9, DARK)}${dot(cx, g.logo.y + 18, 0.9, DARK)}`;
      }
      snow += '</g>';
    } else {
      const s = t - BURST;
      if (s < 0.7) {
        for (let i = 0; i < 26; i += 1) {
          const a = noise(i, 5.7) * Math.PI * 2;
          const v = 20 + 45 * noise(i, 9.3);
          snow += dot(
            cx + Math.cos(a) * v * s,
            g.logo.y + 16 + Math.sin(a) * v * s + 60 * s * s,
            2.6 * (1 - s),
            WHITE,
            clamp((0.7 - s) / 0.2),
          );
        }
        g.chars.forEach((x, i) => {
          [-1, 0, 1].forEach((v) => {
            snow += dot(
              x + v * (3 + 16 * s) + (noise(i, 9.1) - 0.5) * 8 * s,
              TOP - 3 - 40 * s + 150 * s * s,
              1.9 * (1 - s),
              WHITE,
              clamp((0.6 - s) / 0.2),
            );
          });
        });
      }
    }
    const joy = between(t, BURST, BURST + 0.1) * (1 - between(t, 3.65, 3.85));
    const k = stand(t, g, 4, {
      left: [mix(36, 46, joy), mix(66, 6, joy)],
      right: [mix(36, 46, joy), mix(66, 6, joy)],
      at: { x: 0, y: -hop((t - BURST) / 0.3, 5) },
      look: { grin: 1, dip: laughing(t, BURST + 0.1, 3.8), up: t < 1.5 ? -1 : 0 },
      wink: winkAt(t, 3.4),
    });
    const shake = spring(t, BURST, 45, 6);
    return {
      ball: rollIn(t, BURST + 0.4, g),
      kong: k.kong,
      chars: (i) => ({ move: move(shake * 1.5, -hop((t - BURST) / 0.3, 3 + (i % 3)), shake * (i % 2 ? 12 : -12)) }),
      art: { back: k.back, front: k.front + flakes + snow },
    };
  },
};

// --- 17 Magnet: alles klebt an Kong

const STICK = [
  [-9, 20, -20],
  [8, 14, 15],
  [0, 23, 5],
  [-7, 30, 24],
  [9, 29, -30],
  [-14, 12, 40],
  [1, 31, -12],
  [-1, 14, -8],
  [15, 21, 30],
  [6, 22, -18],
];
const magnet = {
  length: 4.7,
  frame: (t, g) => {
    const cx = midOf(g);
    const OFF = 2.75;
    const show = between(t, 0.3, 0.5);
    const stuck = t > 1.75 && t < OFF;
    const tickle = stuck ? Math.sin(t * 30) : 0;
    const shake = t > 2.4 && t < OFF ? Math.sin(t * 48) * 9 : 0;
    const raised = t < 2.2 ? 1 : 1 - between(t, 2.2, 2.4);
    const right = [46, mix(66, 28, raised * show)];
    const tool =
      show && t < OFF + 0.1
        ? `<g transform="translate(${48 + right[0] + 7} ${right[1] - 2}) scale(${show * 2.1})"><path d="M7 -5.500 L0 -5.500 Q-6 -5.500 -6 0 Q-6 5.500 0 5.500 L7 5.500" stroke="${DARK}" stroke-width="7" stroke-linecap="butt"/><path d="M7 -5.500 L0 -5.500 Q-6 -5.500 -6 0 Q-6 5.500 0 5.500 L7 5.500" stroke="${ORANGE}" stroke-width="4.600" stroke-linecap="butt"/><path d="M5 -5.500 L8.500 -5.500 M5 5.500 L8.500 5.500" stroke="${CREAM}" stroke-width="4.600" stroke-linecap="butt"/></g>`
        : '';
    const k = stand(t, g, 4, {
      right,
      left: stuck ? [44, 40 + tickle * 6] : REST,
      over: tool,
      sway: shake + 3 * tickle * (stuck ? 1 : 0),
      look: {
        grin: t < 1.1 || t > 1.8 ? 1 : 0,
        eyes: t < 1.6 ? 3 : tickle * 1.5,
        dip: laughing(t, 1.85, 2.4) + laughing(t, 3.2, 3.7),
      },
      wink: winkAt(t, 3.4),
    });
    return {
      ball: rollIn(t, 3.35, g),
      kong: k.kong,
      chars: (i) => {
        const [px, py, turn] = STICK[i];
        const v = t < OFF ? clamp((t - 0.7 - i * 0.07) / 0.38) ** 2 : 1 - ease((t - OFF - (9 - i) * 0.02) / 0.38);
        const x = cx + px + shake * 0.25 - g.chars[i];
        const y = g.logo.y + py + 2 - 23;
        const settle = spring(t, OFF + 0.45, 28, 8);
        const s = 1 - 0.12 * v;
        return {
          color: v > 0.85 ? ORANGE : '',
          move: move(x * v + 4 * settle, y * v - hop(v < 1 ? v : 0, 5), turn * v + (v === 1 ? tickle * 8 : 0), s, s),
        };
      },
      art: { back: k.back, front: k.front },
    };
  },
};

// --- 18 Disco: mit Sonnenbrille

const GLASSES = (y) =>
  `<g transform="translate(48 ${y})"><path d="M-15 -4 L15 -4 M-12 -4 L-1.500 -4 L-3 4 L-10 4Z M1.500 -4 L12 -4 L10 4 L3 4Z" fill="${DARK}" stroke="${DARK}" stroke-width="3"/><path d="M-9.500 -2 L-7 2 M4.500 -2 L7 2" stroke="${ORANGE}" stroke-width="2"/></g>`;
const disco = {
  length: SKETCHES.disco.length,
  frame: (t, g) => {
    const base = SKETCHES.disco.frame(t, g);
    if (!base.kong.upright) return base;
    // Die Brille fällt von oben auf die Nase
    const y = mix(-45, 18.6, clamp((t - 0.5) / 0.22) ** 2);
    const step = t > 0.75 && t < 3.3 ? Math.sin(((t - 0.75) / 0.5) * Math.PI) : 0;
    const tr = `translate(${g.logo.x + step * 1.5 + 18} ${g.logo.y + base.kong.move.y + BASE}) rotate(${step * 5}) translate(-18 ${-BASE}) scale(0.360)`;
    return {
      ...base,
      art: {
        ...base.art,
        front: `${base.art.front}<g transform="${tr}" stroke-linejoin="round" stroke-linecap="round">${t > 0.5 ? GLASSES(y) : ''}</g>`,
      },
    };
  },
};

// --- 19 Nickerchen: Kong fährt hoch und lacht über sich selbst

const schlaf = {
  length: 4.8,
  frame: (t, g) => {
    const base = SKETCHES.schlaf.frame(t, g);
    if (t < 2.75)
      return {
        ...base,
        kong: { ...base.kong, look: base.kong.look && { ...base.kong.look, size: 1.2, grin: t < 0.6 ? 1 : 0 } },
      };
    const scare = t < 3.15;
    const k = stand(t, g, 4.1, {
      left: scare ? [46, 6] : t < 3.7 ? [18, 70] : REST,
      right: scare ? [46, 6] : t < 3.7 ? [20, 66] : REST,
      at: { x: scare ? Math.sin(t * 60) * 0.8 : 0, y: -hop((t - 2.75) / 0.35, 9) },
      look: { grin: scare ? 0 : 1, dip: laughing(t, 3.15, 3.75), eyes: scare ? Math.sin(t * 25) * 2 : 0 },
      wink: winkAt(t, 3.6),
    });
    return {
      ...base,
      kong: k.kong,
      art: { back: k.back, front: k.front + bang(g.logo.x + 9, g.logo.y, (t - 2.75) / 0.3, 1.3) },
    };
  },
};

// --- 24 Wellenreiten: von vorne auf dem Brett

const welle = {
  length: 4.6,
  frame: (t, g) => {
    const base = SKETCHES.welle.frame(t, g);
    const m = base.kong.move || { x: 0, y: 0, s: 1, sy: 1 };
    const surf = base.kong.above;
    const back = clamp((t - 2.75) / 0.45);
    const flap = Math.sin(t * 9) * 10;
    if (base.kongDim < 1 && !surf) return base;
    const waiting = t > 1.5 && !surf && back === 0;
    const k = stand(t, g, 3.95, {
      above: surf,
      at: { x: m.x, y: m.y },
      s: m.s * (m.sy || 1),
      left: surf ? [48, 40 + flap] : back > 0 && back < 1 ? [46, 10] : REST,
      right: surf ? [48, 40 - flap] : back > 0 && back < 1 ? [46, 10] : REST,
      sway: surf ? Math.sin(t * 9) * 7 : 0,
      look: { grin: 1, eyes: t < 0.6 ? -3 : 0, dip: laughing(t, 3.3, 3.8) },
      wink: winkAt(t, surf ? 1.25 : 3.4),
    });
    const fade = base.kongDim;
    return {
      ...base,
      kong: k.kong,
      kongDim: waiting ? 0 : fade,
      art: {
        back: base.art.back + (waiting ? '' : k.back),
        front: `${waiting ? '' : `<g opacity="${fade}">${k.front}</g>`}${base.art.front}`,
      },
    };
  },
};

// --- Besondere Tage: Kong schaut und lacht mit

const tafel = {
  ...SKETCHES.tafel,
  length: 3.6,
  frame: (t, g) => {
    const base = SKETCHES.tafel.frame(t, g);
    return {
      ...base,
      kong: {
        ...lookAt(t, 0.15, 3.4, {
          grin: 1,
          eyes: t < 1.4 ? mix(1, 4, clamp((t - 0.35) / 1)) : 0,
          size: 1.18,
          dip: laughing(t, 1.9, 2.7),
        }),
        ...winkAt(t, 2.7),
      },
    };
  },
};
export const SHOWS = {
  ...SKETCHES,
  booty,
  o: hula,
  aufschlag,
  ballwechsel,
  kopfball,
  klettern,
  flieger,
  banane,
  licht,
  domino,
  ufo,
  kaugummi,
  salat,
  stemmen,
  schnee,
  magnet,
  disco,
  schlaf,
  welle,
  tafel,
};
