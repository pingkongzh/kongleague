import { useEffect, useRef } from 'react';
import planeImage from './assets/flieger-klein.webp';
import { DRUM_SECONDS } from './kongMotion';
import { PLANE_HEIGHT, PLANE_WIDTH, drawPlane, flightAt, planePose } from './kongPlane';

const STORAGE_KEY = 'kongleague-flieger';

/** Beginnt mit der anderen Richtung als beim letzten Mal; gemerkt wird das nur auf diesem Gerät. */
function firstFlightBack() {
  try {
    const back = localStorage.getItem(STORAGE_KEY) === 'hin';
    localStorage.setItem(STORAGE_KEY, back ? 'zurück' : 'hin');
    return back;
  } catch {
    // Ohne Speicher (z. B. privates Fenster) entscheidet der Zufall
    return Math.random() < 0.5;
  }
}

function distance(inner, outer) {
  const a = inner.getBoundingClientRect();
  const b = outer.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top };
}

/**
 * Der kleine Flieger im Himmel hinter Kong. Gezeichnet wird nur, solange er fliegt, dazwischen ruht alles.
 * Wer auf dem Handy Bewegungen reduziert hat, sieht ihn nicht.
 * Er fliegt durch die ganze Breite der Box (`section`), nicht nur durch das Bild mit Kong.
 * roof: Kong steht auf dem Dach, der Himmel beginnt erst neben der Schrift. Dort taucht der Flieger aus dem Dunkeln auf,
 * und zwar erst, wenn Kong fertig getrommelt hat.
 */
export function KongPlane({ roof = false }) {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const sky = roof ? canvas.parentElement : canvas.closest('section');
    const delay = roof ? DRUM_SECONDS + 0.5 : 2.5;
    const ctx = canvas.getContext('2d');
    const image = new Image();
    image.src = planeImage;
    let start = null;
    let frame = 0;
    let timer = 0;
    let last = 0;
    let seen = false;
    let mounted = true;
    // Erst beim ersten Flug bestimmt, damit nur zählt, was man auch gesehen hat
    let firstBack = null;
    // Abstand vom Rand der Box bis zum Bild mit Kong, einmal pro Flug gemessen
    let offset = null;

    const next = () => {
      if (seen) frame = requestAnimationFrame(tick);
    };
    const tick = (now) => {
      start ??= now;
      // 30 Bilder pro Sekunde reichen und schonen den Akku
      if (now - last < 30) {
        next();
        return;
      }
      last = now;
      const { time, wait, back } = flightAt((now - start) / 1000, sky.clientWidth, delay);
      canvas.style.visibility = time === null ? 'hidden' : 'visible';
      if (time === null) {
        offset = null;
        timer = setTimeout(next, wait * 1000);
        return;
      }
      firstBack ??= firstFlightBack();
      const mirrored = back !== firstBack;
      const { x, y, tilt } = planePose(time, sky.clientWidth, { back: mirrored, roof });
      offset ??= distance(canvas.parentElement, sky);
      canvas.style.transform = `translate(${x - offset.x}px, ${y - offset.y}px) scaleX(${mirrored ? -1 : 1}) rotate(${tilt}deg)`;
      drawPlane(ctx, image, time);
      next();
    };
    // Ist die Box aus dem Bild gescrollt, wird nichts gezeichnet
    const observer = new IntersectionObserver((entries) => {
      seen = entries.at(-1).isIntersecting;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      next();
    });
    image
      .decode()
      .then(() => mounted && observer.observe(sky))
      // Ohne Bild bleibt der Himmel leer
      .catch(() => {});

    return () => {
      mounted = false;
      seen = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [roof]);

  const plane = (
    <canvas
      ref={ref}
      aria-hidden="true"
      width={PLANE_WIDTH * 3}
      height={Math.round(PLANE_HEIGHT * 3)}
      className="invisible absolute top-0 left-0 max-w-none"
      style={{ width: PLANE_WIDTH, height: PLANE_HEIGHT }}
    />
  );
  if (!roof) return plane;
  return (
    <div className="absolute inset-y-0 right-0 left-0 overflow-hidden mask-[linear-gradient(to_right,transparent,black_56px)] sm:left-[-290px]">
      {plane}
    </div>
  );
}
