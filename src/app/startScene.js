// Bewegtes Startbild: Der Flieger schwebt, der Propeller dreht, die silbernen Fäden flattern im Fahrtwind.
// Alle Masse in Pixeln der Vorlage (1170 × 2532); der Hintergrund ohne Flieger ist `startbild.webp`.

export const SCENE = { width: 1170, height: 2532 };
/** Lage des freigestellten Fliegers (`flieger.webp`) in der Vorlage. */
const PLANE = { x: 180, y: 370, width: 900, height: 540 };
/** Bereich, in dem sich etwas bewegt; nur er wird neu gezeichnet. */
const MOVING = { y: 330, height: 760 };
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
  [650, 641, 450, 668],
  [620, 642, 455, 716],
  [600, 646, 460, 726],
  [780, 624, 565, 716],
  [800, 620, 610, 712],
  [760, 628, 655, 704],
  [1050, 568, 830, 646],
  [930, 595, 812, 682],
  [1050, 568, 760, 630],
];
const LOWER = [
  [440, 896, 53, 993],
  [420, 895, 125, 975],
  [480, 893, 113, 989],
  [500, 892, 192, 976],
  [520, 890, 93, 1024],
  [560, 886, 254, 997],
  [580, 884, 310, 995],
  [600, 882, 342, 984],
  [580, 884, 363, 981],
  [660, 874, 410, 972],
  [670, 872, 425, 942],
  [690, 870, 433, 984],
  [710, 866, 455, 965],
  [730, 864, 508, 921],
  [750, 860, 530, 916],
  [770, 857, 550, 935],
  [790, 853, 610, 922],
  [810, 850, 607, 930],
  [845, 845, 625, 945],
  [850, 848, 680, 936],
  [1010, 816, 820, 852],
  [1032, 808, 850, 846],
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
    amplitude: amplitude * Math.min(1, Math.hypot(x1 - x0, y1 - y0) / 260),
    phase: (i * 2.4) % TAU,
    beat: i % 3,
    warm: i % 4 === 1,
    dash: [26 + ((i * 7) % 18), 20 + ((i * 11) % 22), 12 + ((i * 5) % 12), 30],
    dim,
  });

const STRANDS = [...TAIL.map(strand(0.09, 11, 0.12)), ...UPPER.map(strand(0.11, 5)), ...LOWER.map(strand(0.1, 15))];

/** Punkte eines Fadens zur Zeit t (Sekunden): am Ansatz fest, zum Ende hin immer beweglicher. */
export function strandPoints(s, t, steps = 14) {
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

/** Zeichnet den Flieger zur Zeit t in ein Canvas im Seitenverhältnis der Vorlage. */
export function drawScene(ctx, plane, t) {
  const scale = ctx.canvas.width / SCENE.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, MOVING.y, SCENE.width, MOVING.height);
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
    if (i % 3 === 0) drawSparkle(ctx, points[5 + (i % 7)], 15 * Math.sin(TAU * (t / 2 + i * 0.29)));
  });
}
