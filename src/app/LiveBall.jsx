import { useLayoutEffect, useRef } from 'react';
import { poseKong } from './HeaderKong';
import { SERVE_S, ballAt, kongAt, rememberServe, servedToday } from './serve';

const WAIT_S = 0.5; // kurz warten, bis die Seite steht

/**
 * Heller Ball neben dem Monat: Er läuft gerade. Orange heisst dagegen „neue Resultate“.
 * Beim ersten Öffnen am Tag spielt Kong ihn über den Schriftzug, danach pulsiert er beim Monat weiter.
 * Bei reduzierter Bewegung liegt er still dort. `kong` und `word`: Refs auf Logo und Schriftzug.
 */
export function LiveBall({ kong, word }) {
  const ball = useRef(null);
  const pulse = useRef(null);

  useLayoutEffect(() => {
    const dot = ball.current;
    const ring = pulse.current;
    const svg = kong.current;
    let frame = 0;

    const rest = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      poseKong(svg, kongAt(0));
      dot.style.transform = '';
      dot.style.opacity = '';
      ring.style.animation = '';
    };

    const serve = () => {
      const logo = svg.getBoundingClientRect();
      const calm = !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
      // Weggescrollt oder im Hintergrund: später, wenn man es sieht
      if (frame || calm || document.hidden || logo.bottom <= 0 || servedToday()) return;
      const spot = dot.getBoundingClientRect();
      const x = spot.left + spot.width / 2;
      const y = spot.top + spot.height / 2;
      const path = {
        hip: { x: logo.left + 33.5 - x, y: logo.top + 9 - y },
        bounceX: Math.max(0, word.current.getBoundingClientRect().right + 9 - x),
      };
      let start = null;
      const draw = (now) => {
        start ??= now;
        const t = (now - start) / 1000 - WAIT_S;
        if (t >= SERVE_S) {
          rememberServe();
          rest();
          return;
        }
        const b = ballAt(t, path);
        dot.style.transform = `translate(${b.x}px, ${b.y}px)`;
        dot.style.opacity = b.visible ? '1' : '0';
        poseKong(svg, kongAt(t));
        frame = requestAnimationFrame(draw);
      };
      ring.style.animation = 'none';
      dot.style.opacity = '0';
      frame = requestAnimationFrame(draw);
    };

    serve();
    // Die App bleibt oft tagelang offen: Am nächsten Tag zählt das Zurückkommen als Öffnen
    document.addEventListener('visibilitychange', serve);
    return () => {
      document.removeEventListener('visibilitychange', serve);
      rest();
    };
  }, [kong, word]);

  // Leicht nach oben gerückt: Grossbuchstaben sitzen in ihrer Zeile etwas höher als deren Mitte
  return (
    <span ref={ball} aria-hidden="true" className="relative -top-[0.75px] h-[7px] w-[7px] rounded-full bg-[#F4ECC2]">
      <span ref={pulse} className="absolute inset-0 rounded-full bg-[#F4ECC2] opacity-0 motion-safe:animate-live" />
    </span>
  );
}
