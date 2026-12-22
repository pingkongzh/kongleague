import { useEffect, useRef, useState } from 'react';
import planeImage from './assets/flieger.webp';
import startImage from './assets/startbild.webp';
import { SCENE, drawScene } from './startScene';

const TRIP = [
  ['Von', 'Hobby'],
  ['Nach', 'Liga 1'],
  ['Abflug', 'Monatlich'],
];

/** Der Ball ersetzt das O in „KONG“. */
function Ball() {
  return (
    <span
      aria-hidden="true"
      className="mx-[0.02em] inline-block h-[0.66em] w-[0.66em] rounded-full border-3 border-[#060708] align-[-0.04em]"
      style={{ background: 'radial-gradient(circle at 34% 30%, #FFFFFF 0%, #F6F1E1 40%, #D8CDA6 100%)' }}
    />
  );
}

const PICTURE = 'absolute inset-0 h-full w-full object-cover object-top';
const FRAME_MS = 1000 / 30;

function loadImage(src) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

/**
 * Kong im Doppeldecker. Hintergrund und Flieger erscheinen zusammen, sobald beide geladen sind.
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

    Promise.all([loadImage(planeImage), loadImage(startImage)])
      .then(([plane]) => {
        if (stopped) return;
        drawScene(ctx, plane, 0);
        setReady(true);
        if (still) return;
        let start = null;
        let last = -Infinity;
        const frame = (now) => {
          start ??= now;
          if (now - last >= FRAME_MS - 2) {
            last = now;
            drawScene(ctx, plane, (now - start) / 1000);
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
    <div className={`absolute inset-0 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      <img src={startImage} alt="" className={PICTURE} />
      <canvas
        ref={ref}
        width={1000}
        height={Math.round((1000 * SCENE.height) / SCENE.width)}
        role="img"
        aria-label="Gorilla Kong fliegt im Sonnenuntergang einen Doppeldecker"
        className={PICTURE}
      />
    </div>
  );
}

/** Erste Seite vor dem Login: Kong im Doppeldecker und die Bordkarte mit den beiden Knöpfen. */
export function StartScreen({ onLogin, onRegister, onShowInfo }) {
  return (
    <div className="relative mx-auto flex min-h-svh max-w-md flex-col justify-end overflow-hidden bg-[#0C0D10]">
      <FlyingKong />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent via-[#060708]/60 to-[#060708]/85" />

      <div className="relative px-6 pt-72 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="-rotate-2 rounded-[20px] bg-[#F4ECC2] text-[#060708] shadow-[6px_6px_0_#060708]">
          <div className="px-4.5 pt-3.5 pb-2.5">
            <div className="flex justify-between text-xs font-extrabold tracking-[0.14em] text-[#B4502A]">
              <span>BOARDING PASS</span>
              <span>FLUG PK2027</span>
            </div>
            <h1 aria-label="KONG League" className="mt-2 font-kong text-[40px] leading-none whitespace-nowrap">
              K<Ball />
              NG <span className="text-[#DE754B]">LEAGUE</span>
            </h1>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {TRIP.map(([label, value]) => (
                <div key={label}>
                  <div className="text-xs font-bold text-[#5A4E40] uppercase">{label}</div>
                  <div className="font-bold">{value}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mx-3.5 border-t-2 border-dashed border-[#B9AE88]" />
          <div className="space-y-2 px-4.5 pt-3 pb-4">
            <button
              type="button"
              onClick={onLogin}
              className="h-13 w-full rounded-2xl bg-[#DE754B] text-lg font-extrabold hover:bg-[#E8875F]"
            >
              Anmelden
            </button>
            <button
              type="button"
              onClick={onRegister}
              className="h-13 w-full rounded-2xl border-2 border-[#060708] text-lg font-extrabold hover:bg-[#060708]/5"
            >
              Registrieren
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[13px] text-[#D6D9DE] [text-shadow:0_1px_6px_rgba(6,7,8,0.9)]">
          Nur für PINGKONG Members · Club-Code nötig
          <br />
          <button
            type="button"
            onClick={onShowInfo}
            className="px-2 py-1.5 font-bold text-[#F4ECC2] underline underline-offset-2"
          >
            So funktioniert die Liga
          </button>
        </p>
      </div>
    </div>
  );
}
