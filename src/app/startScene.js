// Bewegtes Startbild: Der Flieger schwebt, der Propeller dreht, die silbernen Fäden flattern im Fahrtwind.
// Kong, Schläger, Ball und Fallschirme kommen aus `kong-teile.webp`; was sie tun, steht in `kongStory.js`.
// Alle Masse in Pixeln der Vorlage (1170 × 2532); der Hintergrund ohne Flieger und Ballone ist `startbild.webp`.

import { storyAt } from './kongStory';

export const SCENE = { width: 1170, height: 2532 };
/** Lage des freigestellten Fliegers (`flieger.webp`, leeres Cockpit) in der Vorlage. */
const PLANE = { x: 180, y: 370, width: 900, height: 540 };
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
function drawWind(ctx, t, amount) {
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  for (const [x, y, length, offset] of [
    [260, 616, 140, 0],
    [250, 903, 170, 0.37],
    [540, 978, 140, 0.7],
  ]) {
    const u = (t / 2 + offset) % 1;
    ctx.strokeStyle = `rgba(214, 190, 150, ${0.38 * amount * Math.sin(Math.PI * u)})`;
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

// --- Kong und seine Teile: Ausschnitt in `kong-teile.webp` [x, y, Breite, Höhe]
const PART_SCALE = 769 / 900;
const PARTS = {
  kong: [0, 0, 179, 180],
  chute: [0, 190, 256, 111],
  hand: [190, 0, 48, 42],
  arm: [250, 0, 37, 94],
  leg: [300, 0, 55, 77],
  belly: [190, 98, 119, 94],
};
const KONG_CENTER = { x: 392, y: 700 };
const HAND = { x: 434, top: 545, bottom: 594 };
const EYES = [
  [357.5, 643.5],
  [406, 641.5],
];
const BALL_RADIUS = 15;

/** Zeichnet ein Teil so, dass sein Punkt (ax, ay) im Ursprung liegt. */
function drawPart(ctx, sheet, name, ax, ay) {
  const [x, y, width, height] = PARTS[name];
  ctx.drawImage(sheet, x, y, width, height, -ax, -ay, width / PART_SCALE, height / PART_SCALE);
}

function at(ctx, x, y, angle, draw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  draw();
  ctx.restore();
}

/** Schweben: auf und ab, dazu ein leichtes Wippen; `amount` 0 heisst ruhig. */
function hover(ctx, t, amount = 1) {
  ctx.translate(PIVOT.x, PIVOT.y + amount * 11 * Math.sin((TAU * t) / 4));
  ctx.rotate(amount * 0.013 * Math.sin((TAU * t) / 4 - 0.9));
  ctx.translate(-PIVOT.x, -PIVOT.y);
}

/** Fallschirm über (0, 0): `open` 0 bis 1, `length` ist der Abstand bis zum Rand der Kappe. */
function drawChute(ctx, sheet, open, { length, reach, size = 1 }) {
  const width = (0.25 + 0.75 * open) * size;
  const height = (0.5 + 0.5 * open + 0.25 * Math.sin(Math.PI * open)) * size;
  const edge = -length * (0.35 + 0.65 * open);
  ctx.strokeStyle = '#D9CDA4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const u of [-1, -0.6, -0.2, 0.2, 0.6, 1]) {
    ctx.moveTo(Math.sign(u) * reach, 0);
    ctx.lineTo(u * 145 * width, edge);
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(0, edge);
  ctx.scale(width, height);
  drawPart(ctx, sheet, 'chute', 150, 119);
  ctx.restore();
}

/** Sturzflug: Wolkenfetzen und Fahrtlinien schiessen von unten nach oben durchs Bild. */
function drawRush(ctx, t, amount) {
  if (!amount) return;
  const height = 2100;
  ctx.fillStyle = `rgba(176, 122, 108, ${0.34 * amount})`;
  for (const [x, offset, size] of [
    [130, 0, 1],
    [1010, 0.36, 1.25],
    [420, 0.7, 0.8],
  ]) {
    const y = height - ((t / 1.3 + offset) % 1) * (height + 500);
    ctx.beginPath();
    for (const [dx, dy, r] of [
      [-120, 12, 46],
      [-50, -18, 72],
      [40, -6, 62],
      [115, 16, 42],
    ]) {
      ctx.moveTo(x + (dx + r) * size, y + dy * size);
      ctx.arc(x + dx * size, y + dy * size, r * size, 0, TAU);
    }
    ctx.fill();
  }
  for (let i = 0; i < 22; i++) {
    const length = 170 + ((i * 97) % 210);
    const speed = 1.5 + ((i * 37) % 10) / 11;
    const y = height - ((t * speed + i * 0.618) % 1) * (height + length);
    const x = 25 + ((i * 433) % 1120);
    ctx.strokeStyle = `rgba(244, 228, 190, ${amount * (0.22 + ((i * 7) % 5) * 0.07)})`;
    ctx.lineWidth = 4 + (i % 3) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + length);
    ctx.stroke();
  }
}

/** Das lose Ende des Schals: weht im Flieger nach hinten, beim Fallen nach oben. */
function drawScarf(ctx, t, { air, falling, turn, sway }) {
  // Der Wind kommt von aussen, nicht von Kong aus: seine Drehung zählt darum nicht mit
  const angle = Math.PI - 0.2 + air * 0.35 + falling * 1.38 - (turn - sway);
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const wave = (9 + 7 * falling) * u * Math.sin(TAU * (u * 0.9 - t * 1.4) - falling * t * 14);
    points.push([
      330 + 138 * u * Math.cos(angle) - wave * Math.sin(angle),
      750 + 138 * u * Math.sin(angle) + wave * Math.cos(angle),
    ]);
  }
  ctx.lineCap = 'butt';
  ctx.lineWidth = 27;
  ctx.strokeStyle = '#B83A26';
  trace(ctx, points);
  ctx.stroke();
  ctx.lineCap = 'round';
}

function drawEyes(ctx, ball) {
  for (const [x, y] of EYES) {
    const angle = Math.atan2(ball.y - 12 - y, ball.x - x);
    // Blick nach oben und unten etwas überzeichnet, damit man das Mitschauen sieht
    const up = Math.min(1, Math.max(0, (535 - ball.y) / 150));
    const down = Math.min(1, Math.max(0, (ball.y - 600) / 200));
    const px = x + 6.2 * Math.cos(angle) + 1.2 * (1 - up);
    const py = y + 0.5 - 8 * up + 7.5 * down;
    ctx.fillStyle = '#17120B';
    ctx.beginPath();
    ctx.arc(px, py, 8.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#F1E6C8';
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 2.8, 0, TAU);
    ctx.fill();
  }
}

function drawOval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

/** Hand und Schläger. Die Hand geht mit, der Arm bleibt am Körper: nur das obere Stück wird leicht gestreckt. */
function drawPaddle(ctx, sheet, { hand, bladeX, bladeY, lost }, ball) {
  const { x, top, bottom } = HAND;
  const lifted = hand * 0.7;
  const height = bottom - top - lifted;
  ctx.drawImage(sheet, ...PARTS.hand, x, top + lifted, 56, height);
  const grip = bottom - (20 * height) / (bottom - top);
  if (lost) {
    drawOval(ctx, 462, grip + 1, 15, 12.3, '#8B775A');
    return;
  }
  const tilt = -0.1 + hand * 0.004;
  const ex = bladeX - 30 * Math.cos(tilt);
  const ey = bladeY + 3 - 30 * Math.sin(tilt);
  ctx.lineCap = 'butt';
  for (const [color, width, dy] of [
    ['#8A6030', 12.5, 0.5],
    ['#BC8A47', 9, -0.5],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(458, grip + dy);
    ctx.lineTo(ex, ey + dy);
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  // Blatt von schräg oben, mit dem Schatten des Balls
  at(ctx, bladeX, bladeY, tilt, () => {
    drawOval(ctx, 0, 4.5, 39, 14.5, '#1E130E');
    drawOval(ctx, 0, 0, 39, 14.5, '#1E130E');
    drawOval(ctx, 0, -0.5, 36, 11.5, '#C24127');
    drawOval(ctx, -15, -3.5, 11, 3.2, 'rgba(226, 120, 90, 0.5)');
    const height = bladeY - BALL_RADIUS - ball.y;
    const near = height > -6 && Math.abs(ball.x - bladeX) < 30 ? Math.max(0, 1 - height / 70) : 0;
    if (near) drawOval(ctx, ball.x - bladeX, 1, 13 - 4 * near, 4.5, `rgba(40, 12, 8, ${0.45 * near})`);
  });
  drawOval(ctx, 462, grip + 1, 15, 12.3, '#8B775A');
}

/** Der verlorene Schläger, von vorne gesehen; `flat` staucht ihn am Anfang auf die Lage in Kongs Hand. */
function drawFreePaddle(ctx, sheet, { x, y, turn, flat, chute }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flat);
  ctx.rotate(turn);
  if (chute) at(ctx, 0, -26, 0, () => drawChute(ctx, sheet, chute, { length: 92, reach: 20, size: 0.5 }));
  ctx.fillStyle = '#8A6030';
  ctx.beginPath();
  ctx.roundRect(-8, 24, 16, 56, 5);
  ctx.fill();
  ctx.fillStyle = '#BC8A47';
  ctx.beginPath();
  ctx.roundRect(-5.5, 24, 11, 53, 4);
  ctx.fill();
  drawOval(ctx, 0, 0, 37, 40, '#1E130E');
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 33.5, 36.5, 0, 0, TAU);
  ctx.clip();
  drawOval(ctx, 0, 0, 34, 37, '#C24127');
  ctx.fillStyle = '#BC8A47';
  ctx.beginPath();
  ctx.moveTo(-30, 26);
  ctx.quadraticCurveTo(0, 31, 30, 26);
  ctx.lineTo(30, 45);
  ctx.lineTo(-30, 45);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(-0.6);
  drawOval(ctx, -3, -20, 15, 6, 'rgba(226, 120, 90, 0.5)');
  ctx.restore();
  ctx.restore();
}

function drawKong(ctx, sheet, { kong, paddle, ball, plane, free, watch }, t) {
  const { air, falling } = kong;
  ctx.translate(KONG_CENTER.x + kong.x, KONG_CENTER.y + kong.y);
  ctx.rotate(kong.turn);
  ctx.translate(-KONG_CENTER.x, -KONG_CENTER.y);
  if (kong.chute)
    at(ctx, 392, 738, kong.sway - kong.turn, () => drawChute(ctx, sheet, kong.chute, { length: 262, reach: 62 }));
  drawScarf(ctx, t, kong);
  if (air) {
    // Im Cockpit stecken Bauch, Beine und linker Arm hinter dem Oberkörper
    const tucked = 70 * (1 - air);
    const kick = falling * 0.5 * Math.sin(t * 17) + (1 - falling) * 0.12 * Math.sin(t * 3.4);
    at(ctx, 364, 806 - tucked, 0.28 + kick, () => drawPart(ctx, sheet, 'leg', 26, 14));
    at(ctx, 420, 806 - tucked, -0.22 + kick * -0.9, () => drawPart(ctx, sheet, 'leg', 26, 14));
    at(ctx, 392, 776 - tucked, 0, () => drawPart(ctx, sheet, 'belly', 70, 45));
    const wave = falling * (0.35 + 0.5 * Math.sin(t * 19));
    at(ctx, 330 + tucked, 738, -0.75 - wave, () => drawPart(ctx, sheet, 'arm', 22, 92));
  }
  at(ctx, 280, 552, 0, () => drawPart(ctx, sheet, 'kong', 0, 0));
  // Der Ball aus Kongs Sicht
  const fromKong = ({ x, y }) => {
    const dx = x - KONG_CENTER.x - kong.x;
    const dy = y - KONG_CENTER.y - kong.y;
    const [cos, sin] = [Math.cos(kong.turn), Math.sin(kong.turn)];
    return { x: KONG_CENTER.x + dx * cos + dy * sin, y: KONG_CENTER.y - dx * sin + dy * cos };
  };
  const seen = fromKong(ball);
  const far = fromKong({ x: PIVOT.x + (plane?.x ?? 0), y: PIVOT.y + (plane?.y ?? 0) });
  const gaze = { x: seen.x + kong.look * (far.x - seen.x), y: seen.y + kong.look * (far.y - seen.y) };
  if (watch && free) {
    // Kurz dem Schläger entgegenschauen, der von oben nachkommt
    const late = fromKong(free);
    gaze.x += watch * (late.x - gaze.x);
    gaze.y += watch * (late.y - gaze.y);
  }
  drawEyes(ctx, gaze);
  drawPaddle(ctx, sheet, paddle, seen);
}

/** Leitwerk und Rumpf vor dem Cockpit noch einmal, damit Kong darin sitzt und nicht davor. */
function drawCockpitFront(ctx, plane) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(191, 696);
  ctx.lineTo(270, 695);
  ctx.lineTo(337, 769);
  ctx.ellipse(401, 750, 76, 18.5, -0.14, Math.PI * 0.85, 0, true);
  ctx.lineTo(560, 735);
  ctx.lineTo(560, 910);
  ctx.lineTo(180, 910);
  ctx.clip();
  ctx.drawImage(plane, PLANE.x, PLANE.y, PLANE.width, PLANE.height);
  ctx.restore();
}

function drawBall(ctx, sheet, { x, y, chute }, old) {
  if (chute) at(ctx, x, y, 0, () => drawChute(ctx, sheet, chute, { length: 62, reach: 8, size: 0.36 }));
  // Feine Bewegungsspur
  for (let i = 5; i >= 1; i--) {
    drawOval(
      ctx,
      x + ((old.x - x) * i) / 5,
      y + ((old.y - y) * i) / 5,
      15 - i * 0.5,
      15 - i * 0.5,
      'rgba(226, 213, 176, 0.09)',
    );
  }
  drawOval(ctx, x, y, BALL_RADIUS, BALL_RADIUS, '#C9BC97');
  drawOval(ctx, x - 1.2, y - 1.6, 13, 13, '#E6DAB6');
}

/** Zeichnet die ganze Szene zur Zeit t in ein Canvas im Seitenverhältnis der Vorlage. */
export function drawScene(ctx, { plane, kong: sheet, balloons }, t) {
  const scale = ctx.canvas.width / SCENE.width;
  const story = storyAt(t);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);
  drawBalloons(ctx, balloons);
  drawWind(ctx, t, 1 - story.kong.falling);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Am Ende der Schlaufe kommt der Flieger mit allem wieder herein
  if (story.enter) ctx.translate(story.enter.x, story.enter.y);

  const inPlane = (draw) => {
    if (!story.plane) return;
    ctx.save();
    ctx.translate(PIVOT.x + story.plane.x, PIVOT.y + story.plane.y);
    ctx.scale(story.plane.size, story.plane.size);
    ctx.translate(-PIVOT.x, -PIVOT.y);
    hover(ctx, t);
    draw();
    ctx.restore();
  };

  let drawn;
  const drawFront = () => {
    drawPropeller(ctx, t);
    drawn.forEach((points, i) => {
      if (i % 3 === 0) drawSparkle(ctx, points[6 + (i % 11)], 15 * Math.sin(TAU * (t / 2 + i * 0.29)));
    });
  };
  const far = story.plane?.size < 1;
  inPlane(() => {
    drawn = STRANDS.map((s) => drawStrand(ctx, s, t));
    ctx.drawImage(plane, PLANE.x, PLANE.y, PLANE.width, PLANE.height);
    // In der Ferne zieht der Flieger hinter Kong vorbei
    if (far) drawFront();
  });

  const { kong, ball } = story;
  drawRush(ctx, t, kong.falling);
  ctx.save();
  hover(ctx, t, 1 - kong.air);
  drawKong(ctx, sheet, story, t);
  ctx.restore();

  inPlane(() => {
    if (kong.inside) drawCockpitFront(ctx, plane);
    if (!far) drawFront();
  });

  ctx.save();
  hover(ctx, t, 1 - ball.air);
  drawBall(ctx, sheet, ball, storyAt(Math.max(0, t - 0.055)).ball);
  ctx.restore();
  if (story.free) drawFreePaddle(ctx, sheet, story.free);
}
