import { KongPlane } from './KongPlane';
import { KongSparks } from './KongSparks';
import { KongStars } from './KongStars';
import { FLOORS } from './kongMotion';

// Kong am Hochhaus: Vor dem neuen Monat klettert er jeden Tag ein Stück höher, danach steht er oben und trommelt.
const W = 200;
// Fenster, in denen ab und zu das Licht aus- und wieder angeht: Stockwerk-Spalte
const BLINKING = {
  '9-3': { animationDelay: '-6s' },
  '8-1': { animationDelay: '-14s' },
  '7-2': { animationDelay: '-1s' },
  '6-0': { animationDelay: '-9s' },
};
const TOWER = { x: 70, w: 66 };

/** Kong von hinten an der Fassade, in der kantigen Sprache des Logos. step: Kletterschritt in Bogenmass. */
function Climber({ y, step = 0 }) {
  const a = Math.sin(step);
  const limbs = (k) => (
    <>
      <g transform={`translate(0 ${-k * 6})`}>
        <polygon points="30,25 21.5,31 20,49 2,31 5,15 15,11" />
        <polygon points="4,11.5 15,8 24,-1 24,-14 9,-15 3,-3" />
      </g>
      <g transform={`translate(0 ${k * 5})`}>
        <polygon points="21,57 34,78 46,82 38,95 18,97 5,84 9,66" />
        <polygon points="6,89 16,99.5 29,99 27,113 10,113 5,102" />
      </g>
    </>
  );
  return (
    <g transform={`translate(${TOWER.x + TOWER.w / 2 + a * 0.8} ${y}) scale(.46) translate(-50 -50)`} fill="#DE754B">
      <g className="motion-safe:animate-breathe">
        <polygon points="48.8,28.5 48.8,79 36,75.5 23,53 24,33.5 33,27" />
        <polygon points="51.2,28.5 51.2,79 64,75.5 77,53 76,33.5 67,27" />
        <g className="origin-[50px_24px] motion-safe:animate-look">
          <polygon transform={`rotate(${a * 5} 50 30)`} points="50,1 59,5 66,17 63,25.5 37,25.5 34,17 41,5" />
        </g>
      </g>
      {limbs(a)}
      <g transform="matrix(-1 0 0 1 100 0)">{limbs(-a)}</g>
    </g>
  );
}

/**
 * Kong von vorn, gleiche kantige Sprache. l/r: 0 = Faust auf der Brust, 1 = Faust oben, 1.7 = Arm gestreckt.
 * Zum Tanzen: raiseL/raiseR heben den Arm (Grad), sway schiebt die Hüfte, lean neigt den Oberkörper, head den Kopf,
 * spin dreht ihn (1 = von vorn, -1 = halb gedreht).
 */
function Drummer({ x, y, l = 0, r = 1, squash = 0, raiseL = 0, raiseR = 0, sway = 0, lean = 0, head = 0, spin = 1 }) {
  const arm = (k, raise) => (
    <g transform={`rotate(${raise} 27 34)`}>
      <polygon points="30,26 20,27 8,40 3,62 16,64 25,44" />
      <polygon transform={`rotate(${-k * 100} 10 68)`} points="3,66 17,67 33,50 44,50 46,61 37,66 22,80 8,80" />
    </g>
  );
  const s = 0.74;
  // Ganz schmal wird er bei der Drehung nie, sonst verschwindet er einen Moment lang
  const width = Math.sign(spin || 1) * Math.max(0.12, Math.abs(spin));
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s * (1 + squash * 0.08) * width} ${s * (1 - squash * 0.1)}) translate(-50 -100)`}
      fill="#DE754B"
      stroke="#FFF1BF"
      strokeWidth="5"
      paintOrder="stroke"
    >
      {/* Die Füsse bleiben stehen, die Hüfte geht mit */}
      <g transform={`matrix(1 0 ${-sway / 32} 1 ${(sway * 100) / 32} 0)`}>
        <polygon points="28,65 48.5,69.5 48.5,76 42,84 44,100 20,100 19,82" />
        <polygon points="72,65 51.5,69.5 51.5,76 58,84 56,100 80,100 81,82" />
      </g>
      <g transform={`translate(${sway} 0) rotate(${lean} 50 68)`}>
        <polygon points="32,28 35,40 44,48 48.5,48 48.5,66 28,62 22,44" />
        <polygon points="68,28 65,40 56,48 51.5,48 51.5,66 72,62 78,44" />
        <g transform={`rotate(${head} 50 42)`}>
          <polygon points="50,1 60,5 67,19 66,24 34,24 33,19 40,5" />
          <polygon points="36,27 64,27 63,36 57,44 43,44 37,36" />
        </g>
        {arm(l, raiseL)}
        <g transform="matrix(-1 0 0 1 100 0)">{arm(r, raiseR)}</g>
      </g>
    </g>
  );
}

/**
 * Die gezeichnete Szene, siehe kongMotion. floors: erklommene Stockwerke, top: Kong steht auf dem Dach,
 * extra: Fenster über Kong, die schon leuchten, heat: wie stark die Kuppe glüht (0 bis 1).
 */
export function KongScene({
  floors,
  top = false,
  step = 0,
  extra = 0,
  heat = top ? 1 : 0,
  jump = 0,
  waves = 0,
  ...pose
}) {
  // Beim Klettern liegt das Dach oben und darunter ist Platz für ein Stück Hochhaus, beim Trommeln liegt es unten:
  // drei Reihen Fenster, und über dem Mond fliegt der Flieger
  const height = top ? 162 : 140;
  const roof = top ? 120 : 30;
  const moon = top ? { y: 82, r: 46 } : { y: 24, r: 34 };
  const glow = top ? 1 : 0.15 + 0.45 * Math.max(0, floors / FLOORS);
  const y = 112 - floors * (51 / FLOORS);
  // Ab seinen Beinen abwärts ist das Licht an, über ihm noch aus: So leuchten vom ersten Tag an Fenster
  const litBelow = top ? 0 : y + 8;
  const winY = (f) => roof + 10 + f * 10;
  // Am letzten Tag gehen darüber die obersten vier Reihen Fenster um Fenster an, von unten nach oben
  const isLit = (f, c) => winY(f) > litBelow || (3 - f) * 4 + c < extra;
  const cx = TOWER.x + TOWER.w / 2;
  return (
    <>
      <KongStars width={W} height={height} roof={top} />
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="absolute right-0 bottom-0 h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="kong-glow">
            <stop offset="0" stopColor="#DE754B" stopOpacity=".55" />
            <stop offset="1" stopColor="#DE754B" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kong-fire">
            <stop offset="0" stopColor="#FFB347" stopOpacity="1" />
            <stop offset=".45" stopColor="#F47B2A" stopOpacity=".75" />
            <stop offset="1" stopColor="#D9481C" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kong-ember" cy=".8" r=".85">
            <stop offset=".15" stopColor="#FFFBE6" />
            <stop offset=".6" stopColor="#FFD766" />
            <stop offset="1" stopColor="#F9902F" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={moon.y} r="92" fill="url(#kong-glow)" opacity={glow} />
        <circle cx={cx} cy={moon.y} r={moon.r} fill="#F4ECC2" opacity={top ? 1 : glow * 0.55} />
        {heat > 0 && (
          <g className="motion-safe:animate-ember">
            <circle cx={cx} cy={moon.y} r={moon.r * (1.3 + heat * 0.7)} fill="url(#kong-fire)" opacity={heat} />
            <circle cx={cx} cy={moon.y} r={moon.r} fill="url(#kong-ember)" opacity={heat} />
          </g>
        )}
      </svg>
      {heat > 0.5 && <KongSparks width={W} height={height} strength={heat} moon={{ x: cx, ...moon }} />}
      <KongPlane roof={top} />
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="absolute right-0 bottom-0 h-full overflow-visible"
        aria-hidden="true"
      >
        <rect x={TOWER.x - 4} y={roof} width={TOWER.w + 8} height="6" fill="#2F333B" />
        {heat > 0 && <rect x={TOWER.x - 4} y={roof} width={TOWER.w + 8} height="1.5" fill="#FFD166" opacity={heat} />}
        <rect x={TOWER.x} y={roof + 6} width={TOWER.w} height={height} fill="#24272D" />
        {Array.from({ length: top ? 3 : 10 }, (_, f) =>
          [0, 1, 2, 3].map((c) => (
            <rect
              key={`${f}-${c}`}
              x={TOWER.x + 8 + c * 14}
              y={winY(f)}
              width="8"
              height="6"
              fill={isLit(f, c) ? '#F4ECC2' : '#131417'}
              opacity={isLit(f, c) ? ((f * 3 + c * 5) % 4 === 0 ? 0.35 : 0.85) : 1}
              className={!top && isLit(f, c) && BLINKING[`${f}-${c}`] ? 'motion-safe:animate-window' : undefined}
              style={BLINKING[`${f}-${c}`]}
            />
          )),
        )}
        {top ? <Drummer x={cx} y={roof - jump} {...pose} /> : <Climber y={y} step={step} />}
        {waves > 0 && (
          <g stroke="#F4ECC2" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity={waves}>
            <path d={`M${cx - 54} 68q-8 14 0 28M${cx + 54} 68q8 14 0 28`} />
            <path d={`M${cx - 63} 61q-11 21 0 42M${cx + 63} 61q11 21 0 42`} opacity=".5" />
          </g>
        )}
      </svg>
    </>
  );
}
