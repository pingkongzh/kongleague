// Bewegtes Startbild: Der Flieger schwebt, der Propeller dreht, die silbernen Fäden flattern im Fahrtwind.
// Alle Masse in Pixeln der Vorlage (1170 × 2532); der Hintergrund ohne Flieger und Ballone ist `startbild.webp`.

export const SCENE = { width: 1170, height: 2532 };
/** Lage des freigestellten Fliegers (`flieger.webp`) in der Vorlage. */
const PLANE = { x: 180, y: 370, width: 900, height: 540 };
/** Bereich, in dem sich etwas bewegt; nur er wird neu gezeichnet. */
const MOVING = { y: 330, height: 900 };
/** Ballone (`ballone.webp`, nebeneinander): Ecke oben links in der Vorlage, dazu die Seile zwischen Hülle und Korb. */
const BALLOON = { width: 110, height: 160 };
const BALLOONS = [
  { x: 101, y: 188, ropes: { x: 155, top: 292, bottom: 317, spread: 9 } },
  { x: 977, y: 119, ropes: { x: 1032, top: 218, bottom: 236, spread: 6 } },
];
const PIVOT = { x: 640, y: 740 };
const TAU = Math.PI * 2;

// Fäden: [Ansatz x, y, Ende x, y]
const TAIL = [
  [208, 709, -40, 752],
  [215, 727, -40, 828],
  [224, 742, -40, 826],
  [230, 755, -40, 836],
  [226, 774, -40, 850],
  [252, 789, 67, 881],
  [264, 804, -40, 880],
];
const UPPER = [
  [650, 641, 70, 672],
  [620, 642, 20, 712],
  [600, 646, 110, 742],
  [780, 624, 565, 716],
  [800, 620, 610, 712],
  [760, 628, 655, 704],
  [1050, 568, 700, 668],
  [930, 595, 812, 682],
  [1050, 568, 760, 630],
];
const LOWER = [
  [440, 896, -218, 1037],
  [420, 895, -82, 1011],
  [480, 893, -144, 1032],
  [500, 892, -24, 1014],
  [520, 890, -206, 1084],
  [560, 886, 40, 1047],
  [580, 884, 121, 1045],
  [600, 882, 161, 1030],
  [580, 884, 211, 1025],
  [660, 874, 235, 1016],
  [670, 872, 254, 974],
  [690, 870, 253, 1035],
  [710, 866, 276, 1010],
  [730, 864, 353, 947],
  [750, 860, 376, 941],
  [770, 857, 396, 970],
  [790, 853, 484, 953],
  [810, 850, 465, 966],
  [845, 845, 471, 990],
  [850, 848, 561, 976],
  [1010, 816, 687, 868],
  [1032, 808, 723, 863],
];

const strand =
  (sag, amplitude, dim = 0) =>
  ([x0, y0, x1, y1], i) => ({
    x0,
    y0,
    x1,
    y1,
    sag,
    // Kurze Fäden schlagen weniger aus als lange
    amplitude: amplitude * Math.min(1.5, Math.hypot(x1 - x0, y1 - y0) / 300),
    phase: (i * 2.4) % TAU,
    beat: i % 3,
    warm: i % 4 === 1,
    dash: [26 + ((i * 7) % 18), 20 + ((i * 11) % 22), 12 + ((i * 5) % 12), 30],
    dim,
  });

const STRANDS = [...TAIL.map(strand(0.09, 11, 0.12)), ...UPPER.map(strand(0.11, 5)), ...LOWER.map(strand(0.1, 15))];

/** Punkte eines Fadens zur Zeit t (Sekunden): am Ansatz fest, zum Ende hin immer beweglicher. */
export function strandPoints(s, t, steps = 20) {
  const dx = s.x1 - s.x0;
  const dy = s.y1 - s.y0;
  const length = Math.hypot(dx, dy);
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const wave =
      Math.sin(TAU * (u * 0.9 - t * (1 + s.beat / 6)) + s.phase) +
      0.35 * Math.sin(TAU * (u * 1.9 - t * (1.5 + s.beat / 6)) + s.phase * 2);
    const offset = s.amplitude * u ** 1.3 * wave - s.sag * length * 4 * u * (1 - u) * 0.5;
    points.push([s.x0 + dx * u + (dy / length) * offset, s.y0 + dy * u + (dx / length) * offset]);
  }
  return points;
}

function trace(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const [ex, ey] = points[points.length - 1];
  ctx.lineTo(ex, ey);
}

function drawStrand(ctx, s, t) {
  const points = strandPoints(s, t);
  trace(ctx, points);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#8A8F88';
  ctx.lineWidth = 9.5;
  ctx.stroke();
  ctx.strokeStyle = '#B0B3A7';
  ctx.lineWidth = 7;
  ctx.stroke();
  // Hellere Stücke wandern dem Faden entlang, das gibt das Glitzern
  ctx.setLineDash(s.dash);
  ctx.lineDashOffset = -t * 22 - s.phase * 20;
  ctx.strokeStyle = s.warm ? '#D3BA97' : '#C9C9B9';
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.setLineDash([]);
  if (s.dim) {
    trace(ctx, points);
    ctx.strokeStyle = `rgba(40, 28, 38, ${s.dim})`;
    ctx.lineWidth = 9.5;
    ctx.stroke();
  }
  return points;
}

function drawSparkle(ctx, [x, y], size) {
  if (size <= 0.5) return;
  ctx.fillStyle = '#FFF9E8';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
}

/** Windstriche: ziehen nach hinten und blenden dabei ein und aus. */
function drawWind(ctx, t) {
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  for (const [x, y, length, offset] of [
    [260, 616, 140, 0],
    [250, 903, 170, 0.37],
    [540, 978, 140, 0.7],
  ]) {
    const u = (t / 2 + offset) % 1;
    ctx.strokeStyle = `rgba(214, 190, 150, ${0.38 * Math.sin(Math.PI * u)})`;
    ctx.beginPath();
    const start = x + 60 - u * 160;
    ctx.moveTo(start, y - (start - x) * 0.16);
    ctx.lineTo(start - length, y - (start - length - x) * 0.16);
    ctx.stroke();
  }
}

function drawPropeller(ctx, t) {
  ctx.save();
  ctx.translate(1033, 700);
  ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(205, 190, 165, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 134, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(205, 190, 165, 0.26)';
  for (const angle of [0, 0.5]) {
    const blade = Math.cos(TAU * (t * 2.5 + angle / 2));
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, Math.max(12, 132 * Math.abs(blade)), 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#A57B3B';
  ctx.beginPath();
  ctx.arc(2, 0, 14, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  [
    [1048, 579, 1112, 593, 1133, 640],
    [1044, 601, 1090, 612, 1113, 651],
  ].forEach(([x0, y0, cx, cy, x1, y1], i) => {
    ctx.strokeStyle = `rgba(190, 172, 145, ${0.32 + 0.2 * Math.sin(TAU * (t * 1.5 + i * 0.4))})`;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  });
}

/** Die Ballone stehen still, liegen aber vor dem Himmel, damit sie beim Verschieben des Hintergrunds im Bild bleiben. */
function drawBalloons(ctx, image) {
  const { width, height } = BALLOON;
  ctx.strokeStyle = 'rgba(92, 64, 40, 0.9)';
  ctx.lineWidth = 2;
  BALLOONS.forEach(({ x, y, ropes }, i) => {
    ctx.clearRect(x, y, width, height);
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(ropes.x + side * ropes.spread, ropes.top);
      ctx.lineTo(ropes.x + side * ropes.spread, ropes.bottom);
    }
    ctx.stroke();
    ctx.drawImage(image, i * width, 0, width, height, x, y, width, height);
  });
}

/** Zeichnet Flieger und Ballone zur Zeit t in ein Canvas im Seitenverhältnis der Vorlage. */
export function drawScene(ctx, { plane, balloons }, t) {
  const scale = ctx.canvas.width / SCENE.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, MOVING.y, SCENE.width, MOVING.height);
  drawBalloons(ctx, balloons);
  drawWind(ctx, t);

  // Schweben: auf und ab, dazu ein leichtes Wippen
  ctx.translate(PIVOT.x, PIVOT.y + 11 * Math.sin((TAU * t) / 4));
  ctx.rotate(0.013 * Math.sin((TAU * t) / 4 - 0.9));
  ctx.translate(-PIVOT.x, -PIVOT.y);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawn = STRANDS.map((s) => drawStrand(ctx, s, t));
  ctx.drawImage(plane, PLANE.x, PLANE.y, PLANE.width, PLANE.height);
  drawPropeller(ctx, t);
  drawn.forEach((points, i) => {
    if (i % 3 === 0) drawSparkle(ctx, points[6 + (i % 11)], 15 * Math.sin(TAU * (t / 2 + i * 0.29)));
  });
}
