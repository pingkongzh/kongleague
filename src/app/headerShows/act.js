// Gemeinsame Hilfen: Kong steht auf und wieder ab, Lachen, Einschläge und Sternchen.
import { CREAM, ORANGE, clamp, hop, lookAt, mix, rollIn } from './basics';
import { line, star } from './more';
import { upright } from './upright';

export const REST = [36, 72];
export const sum = (list, f) => list.reduce((a, v, i) => a + f(v, i), 0);
export const midOf = (g) => g.logo.x + 17.3;
/** Kopf wackelt beim Lachen. */
export const laughing = (t, a, b) => (t > a && t < b ? Math.abs(Math.sin((t - a) * 17)) * 3 : 0);

/** Kong steht von kurz nach dem Anfang bis `end` aufrecht, davor und danach auf allen vieren. */
export function stand(t, g, end, pose) {
  if (t < 0.27 || t > end) return { kong: lookAt(t, 0.15, end + 0.45, { grin: 1 }), back: '', front: '' };
  const p = upright(g, { left: REST, right: REST, ...pose });
  if (!pose.above) return p;
  return { kong: { ...p.kong, above: true }, back: '', front: p.back + p.front };
}

/** Ball fliegt im Bogen nach rechts und rollt zum Monat. */
export function toMonth(t, at, len, from, up, g) {
  const v = (t - at) / len;
  if (v >= 1) return rollIn(t, at + len, g);
  return {
    x: mix(from.x, g.word.right + 9, v),
    y: mix(from.y, g.spot.y, v * v) - hop(v, up),
    opacity: g.running ? 1 : 1 - v,
  };
}

export const bang = (x, y, s, size = 1, color = ORANGE) =>
  s <= 0 || s >= 1
    ? ''
    : [0, 60, 120, 180, 240, 300]
        .map((deg) => {
          const a = ((deg + 20) * Math.PI) / 180;
          const at = (d) => `${x + Math.cos(a) * d} ${y + Math.sin(a) * d}`;
          return line(`M${at((5 + 5 * s) * size)} L${at((9 + 6 * s) * size)}`, color, 1.8, `opacity="${1 - s}"`);
        })
        .join('');

export const dizzy = (t, x, y, until) =>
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
