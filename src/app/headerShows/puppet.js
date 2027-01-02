// Kong als ganze Figur in einem Bild: So lässt er sich drehen, kippen und überallhin stellen.
import { STILL } from '../headerShow';
import { CREAM, DARK, ORANGE, U, clamp, ease, lookAt, mix } from './basics';
import { head, line } from './more';
import { dot, noise } from './upright';

export const BODY = 'M28 41 L68 41 L80 54 L67 80 L74 97 L54 97 L48 86 L42 97 L22 97 L29 80 L16 54Z';
export const DOWN = [36, 72]; // Faust, wenn der Arm hängt

/** Platz der Figur in der Ruhe: Mitte und Füsse in Pixeln. */
export const homeOf = (g) => ({ x: g.logo.x + 17.3, y: g.logo.y + 34.2 });

/** Ort einer Faust in Pixeln (ohne Drehung). `side`: -1 links, 1 rechts. */
export const fistAt = ({ x, y, s = 1 }, [fx, fy], side = 1) => ({ x: x + side * fx * U * s, y: y + (fy - 95) * U * s });

const LIDS = line('M-10 -0.500 Q-6 3.500 -2 -0.500 M2 -0.500 Q6 3.500 10 -0.500', DARK, 2.6);

/**
 * `x`, `y`: Mitte und Füsse in Pixeln, `s`: Grösse, `sx`/`sy`: strecken, `rot`: Drehung um die Füsse, `spin`: um die Mitte,
 * `left`/`right`: Faust [nach aussen, Höhe] in Logo-Einheiten, `hold`/`holdLeft`: was er in der Hand hat,
 * `look`: Gesicht (siehe head), dazu `turn` (Kopf schief), `dx`, `dy`, `size`, `closed` (Augen zu) und
 * `extra` (Zeichnung auf dem Gesicht, Nullpunkt in seiner Mitte).
 */
export function puppet({
  x,
  y,
  s = 1,
  sx = 1,
  sy = 1,
  rot = 0,
  spin = 0,
  left = DOWN,
  right = DOWN,
  hold = '',
  holdLeft = '',
  look = {},
  body = BODY,
  opacity = 1,
}) {
  const arm = ([fx, fy], m, thing) => {
    const elbow = [mix(24, fx, 0.5) + 11, mix(52, fy, 0.5) + 4];
    const d = `M${48 + m * 24} 52 L${48 + m * elbow[0]} ${elbow[1]} L${48 + m * fx} ${fy}`;
    return `${line(d, DARK, 18)}${line(d, CREAM, 12)}<g transform="translate(${48 + m * fx} ${fy})">${thing}<circle r="8" fill="${CREAM}" stroke="${DARK}" stroke-width="2.500"/></g>`;
  };
  const { turn = 0, dx = 0, dy = 0, size = 1, closed = false, extra = '', ...face } = look;
  return `<g opacity="${opacity}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s * U * sx} ${s * U * sy}) translate(0 -47) rotate(${spin}) translate(-48 -48)">
    <path d="${body}" fill="${CREAM}" stroke="${DARK}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>
    <g transform="translate(${48 + dx} ${19 + dy}) rotate(${turn}) scale(${size})">${head(0, 0, 1, closed ? { ...face, open: 0 } : face)}${closed ? LIDS : ''}${extra}</g>
    ${arm(left, -1, holdLeft)}${arm(right, 1, hold)}</g>`;
}

/** Zwischen dem Umdrehen am Anfang und am Schluss (`end`) ist Kong die Figur aus `paint`. */
export function act(t, g, end, paint) {
  if (t < 0.27 || t > end) return { kong: lookAt(t, 0.15, end + 0.4, { grin: 1 }), art: null };
  const { back = '', front = '' } = paint();
  return { kong: STILL, kongDim: 0, art: { back, front } };
}

/** Kleines Wort wie „Hicks!“, das aufspringt und verblasst. `u` läuft von 0 bis 1. */
export const shout = (text, x, y, u, size = 9, color = ORANGE) =>
  u <= 0 || u >= 1
    ? ''
    : `<text transform="translate(${x} ${y - 3 * u}) rotate(-8) scale(${mix(0.4, 1, clamp(u / 0.2))})" font-size="${size}" font-weight="900" fill="${color}" stroke="${DARK}" stroke-width="2.500" paint-order="stroke" stroke-linejoin="round" opacity="${clamp((1 - u) / 0.3)}">${text}</text>`;

/** Rauchwölkchen, die auseinandergehen. `u` läuft von 0 bis 1. */
export const puffs = (x, y, u, size = 1) =>
  u <= 0 || u >= 1
    ? ''
    : Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * 2 * Math.PI;
        const d = (3 + 11 * ease(u) * (0.6 + 0.5 * noise(i, 4.1))) * size;
        return dot(
          x + Math.cos(a) * d,
          y + Math.sin(a) * d * 0.7,
          4.5 * size * (1 - 0.6 * u),
          '#C6CAD1',
          0.85 * (1 - u),
        );
      }).join('');
