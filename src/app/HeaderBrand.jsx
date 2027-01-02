import { useLayoutEffect, useRef } from 'react';
import { HeaderKong, poseKong } from './HeaderKong';
import {
  STILL,
  flipSeen,
  markHidden,
  markReturned,
  markShown,
  newYearSeen,
  nextShow,
  rememberFlip,
  rememberNewYear,
  rememberSeen,
  showDue,
  showFor,
  showsBegun,
} from './headerShow';

// Erst laden, wenn eine Animation läuft: Der Start der App bleibt so schnell wie ohne
const loadShows = () => import('./headerShows').then((m) => m.SHOWS);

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

/** Funken als Striche, nach Farbe und Deckkraft zusammengefasst. */
function drawSparks(svg, sparks) {
  const paths = new Map();
  for (const s of sparks) {
    const key = `${s.color} ${s.opacity.toFixed(2)} ${(s.width || 2).toFixed(1)}`;
    const line = `M${s.x1.toFixed(1)} ${s.y1.toFixed(1)}L${s.x2.toFixed(1)} ${s.y2.toFixed(1)}`;
    paths.set(key, (paths.get(key) || '') + line);
  }
  svg.replaceChildren(
    ...[...paths].map(([key, d]) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const [color, opacity, width] = key.split(' ');
      path.setAttribute('d', d);
      path.setAttribute('stroke', color);
      path.setAttribute('opacity', opacity);
      path.setAttribute('stroke-width', width);
      return path;
    }),
  );
}

/** Zeichnet ein Bild der Animation. */
function draw(
  el,
  { ball, kong = STILL, letters = {}, month, sparks, count, word, chars, art, dim = 1, kongDim = dim, monthDim = dim },
) {
  el.flying.style.transform = `translate(${ball.x - 3.5}px, ${ball.y - 3.5}px)`;
  el.flying.style.opacity = ball.opacity;
  poseKong(el.kong, kong);
  el.chars.forEach((span, i) => {
    const c = chars?.(i);
    span.style.transform = c?.move || letters[{ 0: 'K', 1: 'O', 9: 'E' }[i]] || '';
    span.style.opacity = c?.opacity ?? '';
    span.style.color = c?.color || '';
  });
  el.kong.style.opacity = kongDim === 1 ? '' : kongDim;
  if (!month) el.month.style.opacity = monthDim === 1 ? '' : monthDim;
  el.kong.style.position = kong.above ? 'relative' : '';
  el.kong.style.zIndex = kong.above ? 1 : '';
  el.back.innerHTML = art?.back || '';
  el.front.innerHTML = art?.front || '';
  if (month) {
    [...el.flip.children].forEach((span, i) => {
      const { next, height, bright } = month(i);
      span.textContent = span.dataset[next ? 'next' : 'before'];
      span.style.transform = `scaleY(${height})`;
      span.style.color = bright ? CREAM : '';
    });
  }
  if (sparks) {
    drawSparks(
      el.sparks,
      sparks.filter((x) => !x.front),
    );
    drawSparks(
      el.confetti,
      sparks.filter((x) => x.front),
    );
  }
  el.count.textContent = count?.text || '';
  el.count.style.transform = `scale(${count?.scale ?? 1})`;
  el.count.style.opacity = count?.opacity ?? 0;
  el.letters.style.opacity = word?.opacity ?? '';
  el.letters.style.transform = word ? `scale(${word.scale})` : '';
}

/**
 * Logo, Schriftzug und Monat im Header. Neben dem laufenden Monat pulsiert ein heller Ball (Orange heisst dagegen
 * „neue Resultate“). Bei jedem Öffnen läuft eine andere kurze Animation, beim Antippen auch, siehe headerShow.js.
 * Vor dem 1. Januar 2027 läuft keine. Sie liegt über dem Header, ohne etwas zu verschieben oder zu blockieren. Bei
 * reduzierter Bewegung bleibt alles ruhig.
 *
 * `label`: Text der Monatszeile, `month`: laufender Monat ('2027-01-01') oder null vor dem Start,
 * `preview`: Name einer Animation, die bei jedem Laden läuft (nur in der Testversion),
 * `onCountdown`: true, sobald der Countdown über den ganzen Bildschirm ansteht, false, wenn er fertig ist.
 */
export function HeaderBrand({ label, month, preview, onCountdown }) {
  const root = useRef(null);
  const tap = useRef(null);
  const running = Boolean(month);
  const report = useRef(onCountdown);

  useLayoutEffect(() => {
    const el = { root: root.current };
    root.current.querySelectorAll('[data-el]').forEach((node) => {
      el[node.dataset.el] = node;
    });
    el.kong = root.current.querySelector('svg[aria-label]');
    el.chars = [...root.current.querySelectorAll('[data-char]')];
    let frame = 0;
    let busy = false; // lädt oder läuft
    let stage = null; // Silvester über den ganzen Bildschirm
    let gone = false;
    let previewed = false;

    const rest = () => {
      cancelAnimationFrame(frame);
      busy = false;
      report.current?.(false);
      stage?.close();
      stage = null;
      draw(el, { ball: { x: 0, y: 0, opacity: 0 } });
      el.flip.replaceChildren();
      el.sparks.replaceChildren();
      el.confetti.replaceChildren();
      el.month.style.opacity = '';
      if (el.spot) el.spot.style.display = '';
    };

    /** `tapped`: Kong oder der Schriftzug wurde angetippt. Während eine Animation läuft, bewirkt das nichts. */
    const start = async (tapped) => {
      const now = new Date();
      const calm = !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
      // Weggescrollt oder im Hintergrund: später, wenn man es sieht
      const unseen = () => document.hidden || el.root.getBoundingClientRect().bottom <= 0;
      if (busy || calm || unseen()) return;
      if (!tapped && !showDue()) return;
      let name = showFor(now, month, { newYearSeen: newYearSeen(now), flipSeen: flipSeen(now) });
      if (tapped) name = (preview || showsBegun(now)) && nextShow();
      else if (preview && !previewed) name = preview;
      else if (name === 'mix') name = nextShow();
      if (!name) return;

      busy = true;
      if (name === 'countdown') report.current?.(true);
      const shows = await loadShows().catch(() => ({})); // ohne Verbindung bleibt der Header ruhig
      if (gone) return;
      const show = shows[name];
      if (!show || unseen()) {
        busy = false;
        report.current?.(false);
        return;
      }

      const box = el.root.getBoundingClientRect();
      const at = (node) => {
        const r = node.getBoundingClientRect();
        const [x, y] = [box.left - INSET.x, box.top - INSET.y];
        return { left: r.left - x, right: r.right - x, top: r.top - y, mid: r.top - y + r.height / 2 };
      };
      const word = at(el.word);
      const spot = at(el.place);
      const g = {
        id: 'kong', // Vorsilbe für Ausschnitte im SVG
        running,
        logo: { x: at(el.kong).left, y: at(el.kong).top },
        word,
        spot: { x: spot.left + 3.5, y: spot.mid },
        // Mitte der Buchstaben, ohne den Abstand dahinter
        chars: el.chars.map((c) => {
          const p = at(c);
          return (p.left + p.right) / 2 - 0.9;
        }),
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
      try {
        stage = show.openStage?.(now.getFullYear(), el.root.parentElement.getBoundingClientRect().bottom, el.kong);
      } catch {
        stage = null; // dann nur im Header
      }

      let begin = null;
      let last = null;
      let noted = false;
      const tick = (time) => {
        begin ??= time;
        // War die App im Hintergrund, geht es dort weiter, wo es stehen blieb
        if (last !== null && time - last > 1000) begin += time - last;
        last = time;
        const t = (time - begin) / 1000 - (tapped ? 0 : WAIT_S);
        // Erst kurz vor dem Ende: Lädt sich die App währenddessen neu (Update), läuft sie danach nochmals
        if (t > (show.seenAt ?? show.length - 0.5) && !noted) {
          noted = true;
          rememberSeen(name);
          if (!tapped) {
            previewed = true;
            markShown();
            if (name === 'tafel' && !preview) rememberFlip(now);
            if (name === 'countdown' && !preview) rememberNewYear(now);
          }
        }
        if (t >= show.length) return rest();
        try {
          draw(el, show.frame(Math.max(0, t), g));
          stage?.draw(Math.max(0, t));
        } catch {
          return rest(); // nie hängen bleiben, sonst wäre die App verdeckt
        }
        frame = requestAnimationFrame(tick);
      };
      draw(el, show.frame(0, g));
      frame = requestAnimationFrame(tick);
    };

    tap.current = () => start(true);
    const open = () => {
      if (document.hidden) return markHidden();
      markReturned();
      return start(false);
    };
    start(false);
    // Die App bleibt oft tagelang im Hintergrund offen: Nach ein paar Minuten Pause zählt das Zurückkommen als Öffnen
    document.addEventListener('visibilitychange', open);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', open);
      rest();
    };
  }, [label, month, running, preview]);

  return (
    <div ref={root} className="relative isolate flex min-w-0 items-center gap-2.5">
      <svg
        data-el="sparks"
        aria-hidden="true"
        className={`${LAYER} -z-10 h-full w-full overflow-visible`}
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <svg data-el="back" aria-hidden="true" className={`${LAYER} -z-10 h-full w-full overflow-visible`} />
      <HeaderKong className="h-9 w-9 shrink-0 text-[#F4ECC2]" />
      <div>
        <div
          data-el="word"
          className="relative w-fit text-[15px] leading-5 font-black tracking-[0.12em] text-[#F4ECC2] uppercase"
        >
          <span
            data-el="count"
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-9 text-center text-[36px] leading-9 tracking-normal text-[#DE754B] opacity-0"
          />
          <span className="sr-only">KONGLEAGUE</span>
          <span data-el="letters" aria-hidden="true" className="inline-block">
            {[...'KONGLEAGUE'].map((c, i) => (
              <span key={i} data-char className={LETTER}>
                {c}
              </span>
            ))}
          </span>
        </div>
        <div className={`relative flex items-baseline gap-[7px] ${MONTH}`}>
          <span data-el="month">{label}</span>
          <span data-el="flip" aria-hidden="true" className="absolute top-0 left-0" />
          {/* Von der Grundlinie aus auf die Mitte der Grossbuchstaben: In der Zeile sitzt jede Schrift anders (Windows, iPhone) */}
          <span
            data-el="place"
            aria-hidden="true"
            className={`relative bottom-[calc(0.355em-3.5px)] h-[7px] ${running ? 'w-[7px]' : 'w-0'}`}
          >
            {running && (
              <span data-el="spot" className="absolute inset-0 rounded-full bg-[#F4ECC2]">
                <span className="absolute inset-0 rounded-full bg-[#F4ECC2] opacity-0 motion-safe:animate-live" />
              </span>
            )}
          </span>
        </div>
      </div>
      <svg
        data-el="confetti"
        aria-hidden="true"
        className={`${LAYER} h-full w-full overflow-visible`}
        fill="none"
        strokeLinecap="butt"
      />
      <svg data-el="front" aria-hidden="true" className={`${LAYER} h-full w-full overflow-visible`} />
      <span
        data-el="flying"
        aria-hidden="true"
        className={`${LAYER} h-[7px] w-[7px] rounded-full bg-[#F4ECC2] opacity-0`}
      />
      {/* Unsichtbar über Kong und Schriftzug, etwas grösser, damit man mit dem Daumen gut trifft */}
      <button
        type="button"
        aria-label="Kong antippen"
        onClick={() => tap.current?.()}
        className="absolute top-1/2 -right-2 -left-3 z-10 h-14 -translate-y-1/2 touch-manipulation rounded-2xl [-webkit-tap-highlight-color:transparent] motion-reduce:hidden"
      />
    </div>
  );
}
