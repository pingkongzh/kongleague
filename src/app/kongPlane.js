// Der Flieger der Startseite ganz klein: Er zieht hinter Kong durch, schaukelt, und seine Silberfäden flattern.
// Gezeichnet in den Massen der Startbild-Vorlage (siehe startScene.js), aber mit wenigen, dickeren Fäden:
// In dieser Grösse sieht man die feinen nicht.
import { strandPoints } from './startScene';

const TAU = Math.PI * 2;
/** Ausschnitt der Vorlage, der ins Canvas passt, und seine Breite auf dem Bildschirm. */
const VIEW = { x: -330, y: 510, width: 1490, height: 580 };
export const PLANE_WIDTH = 104;
export const PLANE_HEIGHT = (PLANE_WIDTH * VIEW.height) / VIEW.width;
/** Lage von `flieger-klein.webp` in der Vorlage. */
const IMAGE = { x: 180, y: 545, width: 900, height: 365 };

const STRANDS = [
  [215, 727, -230, 735],
  [226, 774, -300, 812],
  [260, 800, -210, 884],
  [440, 896, -110, 948],
  [600, 882, 90, 962],
  [790, 853, 330, 940],
].map(([x0, y0, x1, y1], i) => ({
  x0,
  y0,
  x1,
  y1,
  sag: 0.08,
  amplitude: 38,
  phase: (i * 2.4) % TAU,
  beat: i % 3,
}));

const START_DELAY = 2.5;
const PAUSE = 26;
/** Pixel pro Sekunde */
const SPEED = 46;

/** Dauer eines Durchflugs über die ganze Breite der Box, in Sekunden. */
export const flightSeconds = (boxWidth) => (boxWidth + PLANE_WIDTH) / SPEED;

/** Sekunden bis zum nächsten Bild und Zeit im laufenden Flug (null in der Pause). t: Sekunden seit dem Öffnen. */
export function flightAt(t, boxWidth) {
  const flight = flightSeconds(boxWidth);
  if (t < START_DELAY) return { time: null, wait: START_DELAY - t };
  const time = (t - START_DELAY) % (flight + PAUSE);
  return time < flight ? { time, wait: 0 } : { time: null, wait: flight + PAUSE - time };
}

/** Lage im Flug: von links nach rechts, dabei auf und ab, die Nase folgt der Bewegung. */
export function planePose(time) {
  const swing = (TAU * time) / 3.4;
  return {
    x: time * SPEED - PLANE_WIDTH,
    y: 3 + 3.2 * Math.sin(swing) + 1.2 * Math.sin(swing * 2.3),
    tilt: 5.5 * Math.cos(swing) + 1.5 * Math.cos(swing * 2.3),
  };
}

function drawStrand(ctx, s, t) {
  const points = strandPoints(s, t * 1.5, 14);
  const trace = () => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  trace();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#8F958F';
  ctx.lineWidth = 15;
  ctx.stroke();
  // Hellere Stücke wandern dem Faden entlang, das gibt das Glitzern
  trace();
  ctx.setLineDash([70, 90]);
  ctx.lineDashOffset = -t * 260 - s.phase * 40;
  ctx.strokeStyle = '#F6F4E6';
  ctx.stroke();
  ctx.setLineDash([]);
  return points;
}

function drawSparkle(ctx, [x, y], size) {
  if (size <= 4) return;
  ctx.fillStyle = '#FFFDF2';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ])
    ctx.quadraticCurveTo(x, y, x + dx * size, y + dy * size);
  ctx.fill();
}

function drawPropeller(ctx, t) {
  ctx.save();
  ctx.translate(1040, 700);
  ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(235, 222, 196, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 150, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 236, 214, 0.8)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, Math.max(20, 150 * Math.abs(Math.cos(TAU * t * 2.2))), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Zeichnet den Flieger zur Zeit t in ein Canvas im Seitenverhältnis von VIEW. */
export function drawPlane(ctx, image, t) {
  const scale = ctx.canvas.width / VIEW.width;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, -VIEW.x * scale, -VIEW.y * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawn = STRANDS.map((s) => drawStrand(ctx, s, t));
  ctx.drawImage(image, IMAGE.x, IMAGE.y, IMAGE.width, IMAGE.height);
  drawPropeller(ctx, t);
  drawn.forEach((points, i) => drawSparkle(ctx, points[5 + ((i * 3) % 9)], 52 * Math.sin(TAU * (t * 0.8 + i * 0.29))));
}
