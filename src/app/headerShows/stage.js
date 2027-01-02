// Animationen 46 bis 50: Kong macht Show.
import { CREAM, DARK, ORANGE, between, clamp, ease, hop, mix, pulse, rollIn, spring } from './basics';
import { bang, dizzy, laughing } from './act';
import { head, line } from './more';
import { DOWN, act, homeOf, puffs, puppet, shout } from './puppet';
import { CHEER } from './sport';
import { GREY, dot, move, noise } from './upright';

const GOLD = '#F2B36B';

// --- 46 Gespenst: Kong unter dem Leintuch

const sheetArt = (x, y, s, t, o = 1, sx = 1) =>
  `<g opacity="${o}" transform="translate(${x} ${y}) scale(${s * sx} ${s})"><path d="M-16 1 L-15 -18 Q-13 -35 0 -35 Q13 -35 15 -18 L16 1 Q12 ${4 + 2 * Math.sin(t * 12)} 8 0 Q4 ${-3 + 2 * Math.sin(t * 12 + 1)} 0 1 Q-4 ${4 + 2 * Math.sin(t * 12 + 2)} -8 0 Q-12 -3 -16 1Z" fill="${CREAM}" stroke="${DARK}" stroke-width="1.200" stroke-linejoin="round"/>`;
const gespenst = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const far = Math.min(g.word.right + 20, g.end - 18);
    const fall = clamp((t - 0.35) / 0.25);
    const go = ease((t - 0.75) / 1.35);
    const x = mix(home.x, far, go);
    const float = between(t, 0.7, 0.9) * (1 - between(t, 2.05, 2.2));
    const y = home.y + 4 * go + (2.5 * Math.sin(t * 9) - 4) * float;
    const SNAG = 2.35; // Das Leintuch rutscht weg
    const off = clamp((t - SNAG) / 0.45);
    const back = clamp((t - 3.25) / 0.65);
    const s = 0.9;
    const boo = t > 1.3 && t < 1.95;
    const face = `<g fill="${DARK}"><ellipse cx="-5" cy="-23" rx="2.700" ry="${boo ? 4.4 : 3.4}"/><ellipse cx="5" cy="-23" rx="2.700" ry="${boo ? 4.4 : 3.4}"/><ellipse cx="0" cy="-13.500" rx="${boo ? 4 : 2.2}" ry="${boo ? 5 : 1.6}"/></g></g>`;
    const scene = act(t, g, 4.1, () => {
      const e = ease(back);
      let front = '';
      if (t < 0.6 || t >= SNAG)
        front += puppet({
          x: t < 0.6 ? home.x : mix(far, home.x, e),
          y: t < 0.6 ? home.y : mix(home.y + 4, home.y, e) - Math.abs(Math.sin(back * 14)) * 2.5,
          s: t < 0.6 ? 1 : mix(0.9, 1, e),
          left: t > SNAG && t < 3.2 ? [16, 78] : DOWN,
          right: t > SNAG && t < 3.2 ? [16, 78] : DOWN,
          look: {
            grin: t < 0.6 || t > 2.85 ? 1 : 0,
            eyes: t > SNAG + 0.15 && t < 2.85 ? -3.5 : 0,
            wink: t > 3.7,
          },
        });
      if (t > 0.35 && t < SNAG) front += sheetArt(x, mix(-6, y, fall * fall), s, t) + face;
      else if (off > 0 && off < 1)
        front += sheetArt(far + 14 * off, y + 4 - 52 * ease(off), s, t, clamp((1 - off) / 0.3), 1 - 0.5 * off) + face;
      return { front: front + shout('BUUH!', x - 42, 14, (t - 1.3) / 0.7, 12) };
    });
    return {
      ball: rollIn(t, 3.95, g),
      ...scene,
      monthDim: 1 - 0.75 * between(t, 0.9, 1.1) * (1 - between(t, 3.7, 3.9)),
      chars: (i) => {
        // Zittern und weghüpfen, und nachher haben es alle gewusst
        const near = t > 0.7 && t < SNAG ? Math.max(0, 1 - Math.abs(x - g.chars[i]) / 30) : 0;
        const giggle = laughing(t, 2.75, 3.6) * clamp((3.6 - t) / 0.2);
        return {
          move: move(
            Math.sin(t * 60 + i * 2) * 1.1 * near,
            -hop((t - 1.32 - i * 0.02) / 0.3, 8) - giggle,
            giggle ? Math.sin(t * 18 + i) * 6 : (g.chars[i] < x ? -1 : 1) * 14 * near,
          ),
        };
      },
    };
  },
};

// --- 47 Selfie: Augen zu

const SNAP = 1.7;
const selfie = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const pose = between(t, 0.35, 0.7) * (1 - between(t, SNAP + 0.3, SNAP + 0.55));
    const flash = t > SNAP ? Math.max(0, 1 - (t - SNAP) / 0.35) : 0;
    const photo = { x: Math.min(g.word.right + 34, g.end - 20), y: 31 };
    const drop = clamp((t - 2.1) / 0.3);
    const leave = clamp((t - 3.75) / 0.25);
    const red = t > 2.65 && t < 3.3;
    const picture =
      drop > 0 && leave < 1
        ? `<g transform="translate(${photo.x} ${mix(-26, photo.y, drop * drop) + 40 * leave * leave}) rotate(${7 - 5 * spring(t, 2.4, 20, 6)}) scale(1.050)"><rect x="-15" y="-21" width="30" height="40" rx="1.500" fill="#FFFFFF" stroke="${DARK}" stroke-width="1"/><rect x="-12" y="-18" width="24" height="26" fill="#5D7391"/><clipPath id="foto-${g.id}"><rect x="-12" y="-18" width="24" height="26"/></clipPath><g clip-path="url(#foto-${g.id})"><path d="M-10 9 L-7 -1 L7 -1 L10 9Z" fill="${CREAM}" stroke="${DARK}" stroke-width="0.800"/><g transform="rotate(-7 0 -5)">${head(0, -5.5, 0.46, { open: 0, grin: 0 })}${line('M-4.600 -5.700 Q-2.800 -4.200 -0.900 -5.700 M0.900 -5.700 Q2.800 -4.200 4.600 -5.700', DARK, 1.2)}<ellipse cy="0" rx="3" ry="2.200" fill="${DARK}"/><path d="M-1.300 0.500 L-1 3.500 Q0 4.600 1 3.500 L1.300 0.500Z" fill="${ORANGE}"/></g></g></g>`
        : '';
    const scene = act(t, g, 4.1, () => ({
      front:
        puppet({
          ...home,
          rot: -3 * pose,
          left: pose > 0.5 ? [44, 4] : red ? [22, 10] : DOWN,
          right: [mix(36, 52, pose), mix(72, 12, pose)],
          hold:
            pose > 0.3
              ? `<g transform="rotate(12)"><rect x="-10" y="-31" width="20" height="35" rx="4" fill="${GREY}" stroke="${DARK}" stroke-width="2.500"/><rect x="-6.500" y="-22" width="13" height="21" rx="1.500" fill="#3B404A"/>${dot(0, -26, 2.6, t > 1.1 && Math.sin(t * 25) > 0 ? ORANGE : DARK)}</g>`
              : '',
          look: {
            grin: t < SNAP || t > 3.3 ? 1 : 0,
            eyes: pose > 0.3 && t < SNAP - 0.15 ? 3 : t > 2.1 ? 3.5 : 0,
            turn: 9 * pose,
            closed: t > SNAP - 0.12 && t < 2.05,
            dy: laughing(t, 3.35, 4),
            extra: red ? `<ellipse cy="12.500" rx="3.500" ry="4.500" fill="${DARK}"/>` : '',
          },
        }) +
        picture +
        (flash > 0
          ? `<circle cx="${home.x + 19}" cy="14" r="${14 + 220 * (1 - flash)}" fill="#FFFFFF" opacity="${0.85 * flash ** 2}"/>`
          : '') +
        shout('Klick!', home.x + 27, 12, (t - SNAP) / 0.5, 9),
    }));
    return {
      ball: rollIn(t, 3.95, g),
      ...scene,
      chars: (i) => {
        // Alle drängen ins Bild, nachher recken sie sich nach dem Foto
        const see = between(t, 2.3, 2.5) * (1 - between(t, 3.3, 3.6));
        const giggle = laughing(t, 2.75, 3.6) * clamp((3.6 - t) / 0.2);
        return {
          move: move(
            (-3 - i * 0.9) * pose,
            -giggle - pose * (i % 3 === 1 ? 5 : 0),
            -13 * pose + 9 * see + (giggle ? 4 * Math.sin(t * 18 + i) : 0),
            1,
            1 + 0.12 * pose * (i % 2),
          ),
        };
      },
    };
  },
};

// --- 48 Karaoke: schön laut, schön falsch

const karaoke = {
  length: 5,
  frame: (t, g) => {
    const home = homeOf(g);
    const HIGH = 2.05; // der lange hohe Ton
    const END = 2.95;
    const sing = t > 0.65 && t < END;
    const high = between(t, HIGH, HIGH + 0.15) * (1 - between(t, END - 0.05, END + 0.1));
    const open = sing ? (t > HIGH ? 1 : 0.25 + 0.75 * Math.abs(Math.sin(t * 7.5))) : 0;
    const note = (x, y, r, color, size, o) =>
      `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${r}) scale(${size})">${line('M1.800 0 L1.800 -9 L6.500 -7', DARK, 3.4)}<ellipse rx="3.400" ry="2.800" fill="${DARK}"/><ellipse rx="2.500" ry="2" fill="${color}"/>${line('M1.800 0 L1.800 -9 L6.500 -7', color, 1.5)}</g>`;
    const notes = Array.from({ length: 13 }, (_, i) => {
      const at = 0.75 + i * 0.165;
      const v = (t - at) / 1.1;
      if (v <= 0 || v >= 1) return '';
      const x = home.x + 14 + v * (g.end - home.x - 24);
      return note(
        x,
        14 + 9 * Math.sin(v * 9 + i * 2) + 8 * noise(i, 3.9),
        30 * Math.sin(v * 11 + i),
        i % 2 ? CREAM : ORANGE,
        0.8 + 0.4 * noise(i, 6.1) + 0.3 * high,
        clamp(v / 0.1) * clamp((1 - v) / 0.25),
      );
    }).join('');
    const waves = high
      ? [0, 1, 2]
          .map((i) => {
            const v = (t * 3 + i / 3) % 1;
            const d = 16 + 30 * v;
            return line(
              `M${home.x + d * 0.8} ${20 - d * 0.55} Q${home.x + d * 1.25} 20 ${home.x + d * 0.8} ${20 + d * 0.55}`,
              ORANGE,
              1.8,
              `opacity="${high * (1 - v)}"`,
            );
          })
          .join('')
      : '';
    const bow = between(t, 3.3, 3.5) * (1 - between(t, 3.7, 3.9));
    const scene = act(t, g, 4.3, () => ({
      front:
        waves +
        puppet({
          ...home,
          rot: (sing ? 5 * Math.sin(t * 7.5) * (1 - high) : 0) - 9 * high,
          sy: 1 - 0.14 * bow,
          right: t < 3.15 ? [15, 38] : [mix(36, 12, bow), mix(72, 50, bow)],
          left: sing ? [44, mix(40 + 16 * Math.sin(t * 7.5), 0, high)] : DOWN,
          hold:
            t < 3.15
              ? `<g transform="rotate(-28)"><path d="M0 8 L0 -6" stroke="${GREY}" stroke-width="5"/><circle cy="-10" r="6" fill="#3B404A" stroke="${DARK}" stroke-width="2"/></g>`
              : '',
          look: {
            closed: sing && (t > HIGH || Math.sin(t * 3.75) > 0) ? true : bow > 0.5,
            grin: t > END + 0.1 ? 1 : 0,
            turn: -8 * high + 5 * Math.sin(t * 7.5) * (sing ? 1 - high : 0),
            dy: 7 * bow,
            extra: sing
              ? `<ellipse cy="12" rx="${4 + 4.5 * open}" ry="${1.5 + 7 * open}" fill="${DARK}"/>${open > 0.6 ? `<ellipse cy="${15 + high}" rx="4" ry="2" fill="${ORANGE}"/>` : ''}`
              : '',
          },
        }) +
        notes,
    }));
    return {
      ball: rollIn(t, 4.05, g),
      ...scene,
      chars: (i) => {
        // Zuerst biegen sie sich weg, beim hohen Ton kippen sie der Reihe nach um
        const bend = between(t, 0.85 + i * 0.05, 1.1 + i * 0.05) * (1 - between(t, 2.35, 2.5));
        const shake = (sing ? 1 : 0) * (0.5 + 1.3 * high) * Math.sin(t * 55 + i * 2);
        const at = 2.42 + i * 0.05;
        const up = 3.35 + i * 0.06;
        const flat = clamp((t - at) / 0.22) ** 2 * (1 - ease((t - up) / 0.28));
        return {
          move: move(
            shake + 3 * flat,
            1.5 * flat,
            16 * bend * (1 - i * 0.05) + 74 * flat - 8 * spring(t, up + 0.28, 24, 8),
            1,
            1 - 0.1 * bend,
          ),
        };
      },
    };
  },
};

// --- 49 Pokal: Der Deckel fällt

const CUP = `<path d="M-9 -24 Q-19 -24 -16 -14 Q-14 -8 -7 -9 M9 -24 Q19 -24 16 -14 Q14 -8 7 -9" fill="none" stroke="${GOLD}" stroke-width="3.500"/><path d="M-11 -27 L11 -27 Q11 -6 0 -5 Q-11 -6 -11 -27Z" fill="${GOLD}" stroke="${DARK}" stroke-width="2"/><path d="M-2.500 -6 L2.500 -6 L3 2 L9 2 L9 7 L-9 7 L-9 2 L-3 2Z" fill="${GOLD}" stroke="${DARK}" stroke-width="2"/><path d="M-6 -23 Q-6 -14 -2.500 -11" fill="none" stroke="#FFFFFF" stroke-width="2.400" stroke-linecap="round"/>`;
const LID = `<path d="M-12 0 Q-10 -8 0 -8.500 Q10 -8 12 0Z" fill="${GOLD}" stroke="${DARK}" stroke-width="2"/><circle cy="-11" r="3.500" fill="${ORANGE}" stroke="${DARK}" stroke-width="1.600"/>`;
const pokal = {
  length: 4.8,
  frame: (t, g) => {
    const home = homeOf(g);
    const s = 0.74;
    const small = between(t, 0.27, 0.5) * (1 - between(t, 3.7, 3.95));
    const size = mix(1, s, small);
    const y = mix(home.y, 54, small);
    const lift = between(t, 0.6, 0.85) * (1 - between(t, 3.3, 3.55));
    const beat = t > 0.85 && t < 2 ? Math.abs(Math.sin((t - 0.85) * 9)) : 0;
    const CLONK = 2.3;
    const unit = 0.36 * size;
    const cupY = y + (mix(64, -14, lift) - 95) * unit - 3 * beat;
    const top = { x: home.x, y: y - 95 * unit + 1 };
    const aside = between(t, 1.75, 2.05) * (1 - between(t, 3.3, 3.5)); // Pokal zur Seite, der Deckel bleibt in der Luft
    const pop = clamp((t - 1.72) / (CLONK - 1.72));
    const lidOnCup = { x: home.x, y: cupY - 27 * unit * 1.15 };
    const on = t > CLONK && t < 3.7;
    const lid =
      t < 1.72
        ? { ...lidOnCup, r: 3 * Math.sin(t * 18) * (beat ? 1 : 0) }
        : pop < 1
          ? {
              x: home.x - 9 * Math.sin(pop * Math.PI),
              y: mix(lidOnCup.y, top.y, pop * pop) - hop(pop, 9),
              r: 360 * pop,
            }
          : { x: home.x + 1, y: top.y - hop((t - CLONK) / 0.2, 4), r: -14 + 14 * spring(t, CLONK, 20, 5) };
    const cup = `<g transform="translate(${home.x + 13 * aside} ${cupY + 2 * aside}) rotate(${14 * aside}) scale(${unit * 1.15})" opacity="${clamp((t - 0.3) / 0.15) * clamp((3.75 - t) / 0.15)}">${CUP}</g>`;
    const cap = `<g transform="translate(${lid.x} ${lid.y}) rotate(${lid.r}) scale(${unit * 1.15})" opacity="${clamp((t - 0.3) / 0.15) * clamp((3.85 - t) / 0.15)}">${LID}</g>`;
    const confetti = Array.from({ length: 26 }, (_, i) => {
      const v = (t - 0.85 - noise(i, 2.3) * 1) / 1.3;
      if (v <= 0 || v >= 1) return '';
      const x = 6 + noise(i, 7.7) * (g.end - 16);
      return `<rect x="-1.300" y="-2" width="2.600" height="4" fill="${[ORANGE, CREAM, GOLD][i % 3]}" opacity="${clamp((1 - v) / 0.2)}" transform="translate(${x + 4 * Math.sin(v * 8 + i)} ${-5 + 64 * v}) rotate(${v * 500 + i * 40}) scale(${Math.cos(v * 14 + i)} 1)"/>`;
    }).join('');
    const scene = act(t, g, 4.05, () => ({
      front:
        confetti +
        puppet({
          x: home.x,
          y: y - 3 * beat,
          s: size,
          sy: 1 - 0.16 * pulse(t, CLONK, 0.16),
          left: [mix(mix(18, 17, lift), 30, aside), mix(mix(66, -10, lift), 64, aside)],
          right: [mix(18, 17, lift) + 26 * aside, mix(66, -10, lift)],
          look: {
            grin: t < 1.85 || t > 3.15 ? 1 : 0,
            closed: t > CLONK && t < 2.7,
            eyes: 0,
            turn: 12 * spring(t, CLONK, 18, 4),
            dy: laughing(t, 3.2, 3.9),
            wink: t > 3.45 && t < 3.85,
          },
        }) +
        cup +
        cap +
        bang(top.x, top.y, (t - CLONK) / 0.28, 1.2) +
        shout('Klonk!', home.x + 28, 34, (t - CLONK) / 0.6, 10) +
        (on && t < 3.15 ? dizzy(t, home.x, top.y + 3, 3.15) : ''),
    }));
    return {
      ball: rollIn(t, 3.85, g),
      ...scene,
      chars: (i) => {
        const cheer = t > 0.85 && t < 2.1 ? hop(((t - 0.85 + i * 0.05) % 0.35) / 0.35, 5) : 0;
        const giggle = laughing(t, CLONK + 0.25, 3.5) * clamp((3.5 - t) / 0.2);
        return { move: move(0, -cheer - giggle, giggle ? Math.sin(t * 18 + i) * 6 : 0) };
      },
    };
  },
};

// --- 50 Doppelgänger: Vier kleine Kongs tanzen, einer verkehrt

const doppel = {
  length: 4.9,
  frame: (t, g) => {
    const home = homeOf(g);
    const s = 0.5;
    const gap = Math.min(42, (g.end - 20 - home.x) / 3);
    const split = between(t, 0.35, 0.5);
    const merge = between(t, 3.55, 3.8);
    const small = split * (1 - merge);
    const beat = (t - 0.95) / 0.42;
    const dance = t > 0.95 && t < 3.35;
    const FINAL = 3.05;
    const step = Math.floor(beat);
    const swing = dance ? Math.sin(beat * Math.PI) : 0;
    const poses = [
      [
        [44, 2],
        [36, 72],
      ],
      [
        [36, 72],
        [44, 2],
      ],
      [
        [46, 34],
        [46, 34],
      ],
      [
        [20, 54],
        [20, 54],
      ],
    ];
    const scene = act(t, g, 3.95, () => ({
      front:
        puffs(home.x, 30, (t - 0.38) / 0.4, 1.6) +
        [3, 2, 1, 0]
          .map((k) => {
            const out = clamp((t - 0.45 - k * 0.07) / 0.35);
            const back = clamp((t - 3.35 - (3 - k) * 0.05) / 0.3);
            const way = ease(out) * (1 - ease(back));
            // Der dritte ist immer auf der falschen Seite, bis er es merkt
            const wrong = k === 2 && t < 2.55;
            const m = wrong ? -1 : 1;
            const pose = t > FINAL - 0.05 ? [CHEER, CHEER] : dance ? poses[(step + (wrong ? 1 : 0)) % 4] : [DOWN, DOWN];
            const caught = k === 2 && t > 2.1 && t < 2.55;
            return puppet({
              x: home.x + gap * k * way + 2.5 * swing * m,
              y:
                mix(home.y, 56, small) -
                hop(out, k ? 14 : 0) -
                hop(back, k ? 8 : 0) -
                (dance ? Math.abs(swing) * 2.6 : 0) -
                hop((t - FINAL) / 0.3, 6),
              s: mix(1, s, small),
              rot: 11 * swing * m,
              left: pose[0],
              right: pose[1],
              look: {
                grin: caught ? 0 : 1,
                eyes: caught ? -3.5 : k !== 2 && t > 1.8 && t < 2.45 ? (k < 2 ? 3.5 : -3.5) : 0,
                wink: k === 0 && t > FINAL && t < 3.5,
              },
            });
          })
          .join(''),
    }));
    return {
      ball: rollIn(t, 3.95, g),
      ...scene,
      monthDim: 1 - 0.9 * small,
      chars: (i) => {
        const on = dance ? 1 : 0;
        const up = on * Math.max(0, Math.sin(beat * Math.PI + i * 0.5)) * 3.5;
        return { move: move(0, -up - hop((t - FINAL - i * 0.02) / 0.3, 7), on * 7 * swing) };
      },
    };
  },
};
export const STAGE = { gespenst, selfie, karaoke, pokal, doppel };
