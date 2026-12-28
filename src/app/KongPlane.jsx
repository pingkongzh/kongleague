import { useEffect, useRef } from 'react';
import planeImage from './assets/flieger-klein.webp';
import { PLANE_HEIGHT, PLANE_WIDTH, drawPlane, flightAt, planePose } from './kongPlane';

/**
 * Der kleine Flieger im Himmel hinter Kong. Gezeichnet wird nur, solange er fliegt, dazwischen ruht alles.
 * Wer auf dem Handy Bewegungen reduziert hat, sieht ihn nicht.
 * Er fliegt durch die ganze Breite der Box (`section`), nicht nur durch das Bild mit Kong.
 */
export function KongPlane() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const sky = canvas.closest('section');
    const ctx = canvas.getContext('2d');
    const image = new Image();
    image.src = planeImage;
    let start = null;
    let frame = 0;
    let timer = 0;
    let stopped = false;
    // Abstand vom Rand der Box bis zum Bild mit Kong, einmal pro Flug gemessen
    let left = null;

    const next = () => {
      if (!stopped) frame = requestAnimationFrame(tick);
    };
    const tick = (now) => {
      start ??= now;
      const { time, wait } = flightAt((now - start) / 1000, sky.clientWidth);
      canvas.style.visibility = time === null ? 'hidden' : 'visible';
      if (time === null) {
        left = null;
        timer = setTimeout(next, wait * 1000);
        return;
      }
      const { x, y, tilt } = planePose(time);
      left ??= canvas.parentElement.getBoundingClientRect().left - sky.getBoundingClientRect().left;
      canvas.style.transform = `translate(${x - left}px, ${y}px) rotate(${tilt}deg)`;
      drawPlane(ctx, image, time);
      next();
    };
    image
      .decode()
      .then(next)
      // Ohne Bild bleibt der Himmel leer
      .catch(() => {});

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      width={PLANE_WIDTH * 3}
      height={Math.round(PLANE_HEIGHT * 3)}
      className="invisible absolute top-0 left-0 max-w-none"
      style={{ width: PLANE_WIDTH, height: PLANE_HEIGHT }}
    />
  );
}
