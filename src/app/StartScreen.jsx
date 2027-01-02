import { useEffect, useRef, useState } from 'react';
import { crowdText, departureMonth, useStartNumbers } from '../backend/startNumbers';
import balloonImage from './assets/ballone.webp';
import planeImage from './assets/flieger.webp';
import kongImage from './assets/kong-teile.webp';
import startImage from './assets/startbild.webp';
import { FIRST_MOMENT } from './kongStory';
import { SCENE, drawScene } from './startScene';

const PICTURE = 'absolute inset-0 h-full w-full object-cover';
/**
 * Im Browser nehmen die Leisten Höhe weg, dann läge die Sonne hinter der Bordkarte. Der Hintergrund rückt darum so weit
 * nach oben, bis die Sonne (Unterkante bei 119 % der Breite) über der Karte steht (`--card`: Höhe samt Fusszeile), aber
 * nie weiter, als das Bild unten reicht (216 % der Breite). Kong und die Ballone rücken weniger mit und bleiben im Bild.
 */
const SKY_SHIFT = 'clamp(0px, min(119cqw + var(--card), 216cqw) - 100cqh, 160px)';
const SKY_POSITION = { objectPosition: `50% calc(-1 * ${SKY_SHIFT})` };
const PLANE_POSITION = { objectPosition: `50% calc(-1 * min(0.4 * ${SKY_SHIFT}, 45px))` };
/** Wer hinter die Bordkarte sinkt, kommt unter ihr nicht wieder hervor. */
const BEHIND_CARD = 'inset(0 0 calc(var(--card) - 60px) 0)';
const FRAME_MS = 1000 / 30;

function loadImage(src) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

/**
 * Kong jongliert im Doppeldecker, dann springt er dem Ball mit dem Fallschirm nach, und alles beginnt von vorne. Hintergrund, Flieger und Ballone erscheinen zusammen, sobald alle geladen sind.
 * Wer am Handy „Bewegung reduzieren“ eingestellt hat, sieht das Bild still.
 */
function FlyingKong() {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped = false;
    let request = 0;

    Promise.all([planeImage, kongImage, balloonImage, startImage].map(loadImage))
      .then(([plane, kong, balloons]) => {
        if (stopped) return;
        drawScene(ctx, { plane, kong, balloons }, FIRST_MOMENT);
        setReady(true);
        if (still) return;
        // Ist die Seite nicht sichtbar, ruft der Browser `frame` nicht auf: dann wird nichts gezeichnet, und die
        // Geschichte geht nachher dort weiter, wo sie stand.
        let time = FIRST_MOMENT * 1000;
        let last = null;
        const frame = (now) => {
          last ??= now;
          if (now - last >= FRAME_MS - 2) {
            time += Math.min(now - last, 100);
            last = now;
            drawScene(ctx, { plane, kong, balloons }, time / 1000);
          }
          request = window.requestAnimationFrame(frame);
        };
        request = window.requestAnimationFrame(frame);
      })
      // Ohne Bild bleibt der dunkle Hintergrund, die Knöpfe funktionieren trotzdem
      .catch(() => {});

    return () => {
      stopped = true;
      window.cancelAnimationFrame(request);
    };
  }, []);

  return (
    <div
      className={`absolute inset-0 [--card:350px] [container-type:size] short:[--card:320px] transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
    >
      <img src={startImage} alt="" className={PICTURE} style={SKY_POSITION} />
      <canvas
        ref={ref}
        width={1000}
        height={Math.round((1000 * SCENE.height) / SCENE.width)}
        role="img"
        aria-label="Gorilla Kong fliegt im Sonnenuntergang einen Doppeldecker und jongliert einen Tischtennisball"
        className={PICTURE}
        style={{ ...PLANE_POSITION, clipPath: BEHIND_CARD }}
      />
    </div>
  );
}

/**
 * Farbe des Himmels am oberen Rand. iOS 26 färbt die Statusleiste mit der Hintergrundfarbe der Seite (gleiche Farbe
 * im `bg-[…]` unten), ältere Safari-Versionen und Android nehmen `theme-color`.
 */
const SKY = '#1B1B27';

function useSkyStatusBar() {
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return undefined;
    const before = meta.content;
    meta.content = SKY;
    return () => {
      meta.content = before;
    };
  }, []);
}

/** Solange die Startseite offen ist, lässt sich die Seite nicht scrollen und federt nicht nach. */
function useNoScroll() {
  useEffect(() => {
    const { style } = document.documentElement;
    const { overflow, overscrollBehavior } = style;
    style.overflow = 'hidden';
    style.overscrollBehavior = 'none';
    return () => {
      style.overflow = overflow;
      style.overscrollBehavior = overscrollBehavior;
    };
  }, []);
}

/**
 * Erste Seite vor dem Login: Kong im Doppeldecker und die Bordkarte mit den beiden Knöpfen.
 * Füllt genau den Bildschirm; auf niedrigen Bildschirmen (`medium`, `short`) ist die Bordkarte kompakter.
 * Oben rechts stehen Leute und Ligen, sobald sie geladen sind; sind sie nicht zu haben, steht dort die Flugnummer.
 */
export function StartScreen({ onLogin, onRegister, onShowInfo }) {
  useNoScroll();
  useSkyStatusBar();
  const { loading, numbers } = useStartNumbers();
  const month = departureMonth(numbers);
  const trip = [
    ['Von', 'Hobby'],
    ['Nach', 'Liga 1'],
    ['Abflug', month],
  ];

  return (
    <div className="fixed inset-0 mx-auto flex max-w-md touch-pinch-zoom flex-col justify-end overflow-hidden bg-[#1B1B27]">
      <FlyingKong />
      {/* Der Himmel läuft oben in die Farbe der Statusleiste (SKY) aus, sonst wirkt das Bild dort abgeschnitten */}
      <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[#1B1B27] via-[#1B1B27]/45 to-transparent medium:h-16" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent via-[#060708]/60 to-[#060708]/85" />

      <div className="relative px-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="-rotate-2 rounded-[20px] bg-[#F4ECC2] text-[#060708] shadow-[6px_6px_0_#060708]">
          <div className="px-4.5 pt-3.5 pb-2.5">
            <div className="flex justify-between text-xs font-extrabold tracking-[0.08em] whitespace-nowrap text-[#B4502A] uppercase max-[350px]:text-[10px]">
              <span>Boarding Pass</span>
              {!loading && <span>{crowdText(numbers) ?? 'Flug PK2027'}</span>}
            </div>
            <h1 className="mt-2 font-kong text-[40px] leading-none whitespace-nowrap">
              KONG <span className="text-[#DE754B]">LEAGUE</span>
            </h1>
            <div className="mt-1.5 hidden text-sm font-bold text-[#5A4E40] short:block">
              Abflug: <span className="text-[#060708]">{month}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 short:hidden">
              {trip.map(([label, value]) => (
                <div key={label}>
                  <div className="text-xs font-bold text-[#5A4E40] uppercase">{label}</div>
                  <div className="font-bold">{value}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mx-3.5 border-t-2 border-dashed border-[#B9AE88] short:hidden" />
          <div className="space-y-2 px-4.5 pt-3 pb-4 short:pt-0">
            <button
              type="button"
              onClick={onLogin}
              className="h-13 w-full medium:h-11 rounded-2xl bg-[#DE754B] text-lg font-extrabold hover:bg-[#E8875F]"
            >
              Einloggen
            </button>
            <button
              type="button"
              onClick={onRegister}
              className="h-13 w-full medium:h-11 rounded-2xl border-2 border-[#060708] text-lg font-extrabold hover:bg-[#060708]/5"
            >
              Neu hier? Registrieren
            </button>
          </div>
        </div>

        <p className="mt-6 text-center medium:mt-4 text-[13px] text-[#D6D9DE] [text-shadow:0_1px_6px_rgba(6,7,8,0.9)]">
          Nur für Mitglieder · Club-Code nötig
          <br />
          <button
            type="button"
            onClick={onShowInfo}
            className="mt-2.5 h-9 rounded-full border border-[#F4ECC2]/70 bg-[#060708]/55 px-4 text-sm font-bold text-[#F4ECC2] [text-shadow:none] hover:bg-[#060708]/75 medium:mt-1.5"
          >
            So funktioniert die Liga
          </button>
        </p>
      </div>
    </div>
  );
}
