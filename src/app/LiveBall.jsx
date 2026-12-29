import { useLayoutEffect, useRef } from 'react';
import { SERVE_MS, ballFrames, kongFrames } from './serve';

const WAIT_MS = 500; // kurz warten, bis die Seite steht

let served = false; // Kong schlägt nur einmal pro Öffnen der App auf

/**
 * Heller Ball neben dem Monat: Er läuft gerade. Orange heisst dagegen „neue Resultate“.
 * Beim Öffnen schlägt Kong ihn über den Schriftzug, danach pulsiert er beim Monat weiter.
 * Bei reduzierter Bewegung liegt er still dort. `kong` und `word`: Refs auf Logo und Schriftzug.
 */
export function LiveBall({ kong, word }) {
  const ball = useRef(null);
  const pulse = useRef(null);

  useLayoutEffect(() => {
    if (served || !ball.current.animate || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)
      return;
    const spot = ball.current.getBoundingClientRect();
    const logo = kong.current.getBoundingClientRect();
    const x = spot.left + spot.width / 2;
    const y = spot.top + spot.height / 2;
    const path = {
      from: { x: logo.left + 27 - x, y: logo.top + 2 - y },
      bounceX: Math.max(0, word.current.getBoundingClientRect().right + 9 - x),
    };
    const timing = { duration: SERVE_MS, delay: WAIT_MS, fill: 'backwards' };
    pulse.current.style.animationDelay = `${WAIT_MS + SERVE_MS}ms`;
    const flight = ball.current.animate(ballFrames(path), timing);
    const swing = kong.current.animate(kongFrames(), timing);
    flight.onfinish = () => {
      served = true;
    };
    return () => {
      flight.cancel();
      swing.cancel();
    };
  }, [kong, word]);

  // Leicht nach oben gerückt: Grossbuchstaben sitzen in ihrer Zeile etwas höher als deren Mitte
  return (
    <span ref={ball} aria-hidden="true" className="relative -top-[0.75px] h-[7px] w-[7px] rounded-full bg-[#F4ECC2]">
      <span ref={pulse} className="absolute inset-0 rounded-full bg-[#F4ECC2] opacity-0 motion-safe:animate-live" />
    </span>
  );
}
