import { useLayoutEffect, useRef } from 'react';
import { HeaderKong, poseKong } from './HeaderKong';
import { SHOWS, STILL, rememberShow, showFor, shownToday } from './headerShow';

const WAIT_S = 0.5; // kurz warten, bis die Seite steht
const CREAM = '#F4ECC2';
// Die Animationen rechnen ab der linken oberen Ecke der Kopfzeile, der Bereich hier beginnt weiter innen
const INSET = { x: 16, y: 12 };
const LAYER = 'pointer-events-none absolute -top-3 -left-4';
const LETTER = 'inline-block origin-[50%_85%]';
const MONTH = 'text-xs leading-4 font-bold tracking-[0.05em] whitespace-nowrap text-[#8E95A2] uppercase';

/** Text des Vormonats, z. B. „Dezember 2026“. */
const monthBefore = (now) =>
  new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });

/** Zeichnet ein Bild der Animation. */
function draw(el, { ball, kong = STILL, letters = {}, month }) {
  el.flying.style.transform = `translate(${ball.x - 3.5}px, ${ball.y - 3.5}px)`;
  el.flying.style.opacity = ball.opacity;
  poseKong(el.kong, kong);
  for (const name of ['K', 'O', 'E']) el[name].style.transform = letters[name] || '';
  if (month) {
    [...el.flip.children].forEach((span, i) => {
      const { next, height, bright } = month(i);
      span.textContent = span.dataset[next ? 'next' : 'before'];
      span.style.transform = `scaleY(${height})`;
      span.style.color = bright ? CREAM : '';
    });
  }
}

/**
 * Logo, Schriftzug und Monat im Header. Neben dem laufenden Monat pulsiert ein heller Ball (Orange heisst dagegen
 * „neue Resultate“). Beim ersten Öffnen am Tag läuft eine kurze Animation, siehe headerShow.js. Sie liegt über dem
 * Header, ohne etwas zu verschieben oder zu blockieren. Bei reduzierter Bewegung bleibt alles ruhig.
 *
 * `label`: Text der Monatszeile, `month`: laufender Monat ('2027-01-01') oder null vor dem Start,
 * `preview`: Name einer Animation, die bei jedem Laden läuft (nur in der Testversion).
 */
export function HeaderBrand({ label, month, preview }) {
  const root = useRef(null);
  const running = Boolean(month);

  useLayoutEffect(() => {
    const el = { root: root.current };
    root.current.querySelectorAll('[data-el]').forEach((node) => {
      el[node.dataset.el] = node;
    });
    el.kong = root.current.querySelector('svg[aria-label]');
    let frame = 0;
    let previewed = false;

    const rest = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      draw(el, { ball: { x: 0, y: 0, opacity: 0 } });
      el.flip.replaceChildren();
      el.month.style.opacity = '';
      if (el.spot) el.spot.style.display = '';
    };

    const start = () => {
      const now = new Date();
      const name = preview && !previewed ? preview : !shownToday(now) && showFor(now, month);
      const show = SHOWS[name];
      const calm = !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
      const box = el.root.getBoundingClientRect();
      // Weggescrollt oder im Hintergrund: später, wenn man es sieht
      if (frame || !show || calm || document.hidden || box.bottom <= 0) return;

      const at = (node) => {
        const r = node.getBoundingClientRect();
        const [x, y] = [box.left - INSET.x, box.top - INSET.y];
        return { left: r.left - x, right: r.right - x, top: r.top - y, mid: r.top - y + r.height / 2 };
      };
      const word = at(el.word);
      const spot = at(el.place);
      const g = {
        running,
        logo: { x: at(el.kong).left, y: at(el.kong).top },
        word,
        spot: { x: spot.left + 3.5, y: spot.mid },
        end: el.root.nextElementSibling ? at(el.root.nextElementSibling).left : word.right + 100,
      };
      if (show.flips) {
        const before = monthBefore(now);
        const spans = Array.from({ length: Math.max(before.length, label.length) }, (_, i) => {
          const span = document.createElement('span');
          span.className = 'inline-block whitespace-pre';
          span.dataset.before = before[i] ?? '';
          span.dataset.next = label[i] ?? '';
          return span;
        });
        el.flip.replaceChildren(...spans);
        el.month.style.opacity = '0';
      }
      if (el.spot) el.spot.style.display = 'none';

      let begin = null;
      const tick = (time) => {
        begin ??= time;
        const t = (time - begin) / 1000 - WAIT_S;
        if (t > 0) {
          rememberShow(now);
          previewed = true;
        }
        if (t >= show.length) return rest();
        draw(el, show.frame(Math.max(0, t), g));
        frame = requestAnimationFrame(tick);
      };
      draw(el, show.frame(0, g));
      frame = requestAnimationFrame(tick);
    };

    start();
    // Die App bleibt oft tagelang offen: Am nächsten Tag zählt das Zurückkommen als Öffnen
    document.addEventListener('visibilitychange', start);
    return () => {
      document.removeEventListener('visibilitychange', start);
      rest();
    };
  }, [label, month, running, preview]);

  return (
    <div ref={root} className="relative flex min-w-0 items-center gap-2.5">
      <HeaderKong className="h-9 w-9 shrink-0 text-[#F4ECC2]" />
      <div>
        <div
          data-el="word"
          className="w-fit text-[15px] leading-5 font-black tracking-[0.12em] text-[#F4ECC2] uppercase"
        >
          <span className="sr-only">KONGLEAGUE</span>
          <span aria-hidden="true">
            <span data-el="K" className={LETTER}>
              K
            </span>
            <span data-el="O" className={LETTER}>
              O
            </span>
            NGLEAGU
            <span data-el="E" className={LETTER}>
              E
            </span>
          </span>
        </div>
        <div className={`relative flex items-center gap-[7px] ${MONTH}`}>
          <span data-el="month">{label}</span>
          <span data-el="flip" aria-hidden="true" className="absolute top-0 left-0" />
          {/* Leicht nach oben gerückt: Grossbuchstaben sitzen in ihrer Zeile etwas höher als deren Mitte */}
          <span
            data-el="place"
            aria-hidden="true"
            className={`relative -top-[0.75px] h-[7px] ${running ? 'w-[7px]' : 'w-0'}`}
          >
            {running && (
              <span data-el="spot" className="absolute inset-0 rounded-full bg-[#F4ECC2]">
                <span className="absolute inset-0 rounded-full bg-[#F4ECC2] opacity-0 motion-safe:animate-live" />
              </span>
            )}
          </span>
        </div>
      </div>
      <span
        data-el="flying"
        aria-hidden="true"
        className={`${LAYER} h-[7px] w-[7px] rounded-full bg-[#F4ECC2] opacity-0`}
      />
    </div>
  );
}
