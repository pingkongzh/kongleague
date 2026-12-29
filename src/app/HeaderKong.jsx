import { forwardRef } from 'react';

// Das PINGKONG-Logo im Header, in bewegliche Teile zerlegt (gleiche Formen wie in components/Logo.jsx).
// Auge und Mund sieht man nur während des Aufschlags, siehe serve.js.

const BACKGROUND = '#060708';
const SPARKLE = 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z';

export const HeaderKong = forwardRef(function HeaderKong({ className }, ref) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 100 102"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={`overflow-visible ${className}`}
      aria-label="PINGKONG Logo"
    >
      <g data-part="hip">
        <polygon points="56.6,31.2 66.8,54.6 78.6,56.6 64.0,74.8 42.0,69.6" />
        <polygon points="80.8,58.8 92.6,68.2 78.4,84.4 81.4,96.6 71.8,96.6 66.2,78.0" />
        <polygon points="93.2,71.4 96.4,96.6 88.2,96.6 81.6,84.6" />
      </g>
      <g data-part="front">
        <polygon points="42.4,15.6 56.0,21.0 32.8,96.6 4.0,96.6" />
        <polygon points="40.6,72.4 49.4,74.8 47.0,96.6 35.6,96.6" />
        <polygon points="24.2,3.4 39.8,14.8 24.4,44.0 14.8,37.2 17.6,23.6 14.6,20.0" />
        <g data-part="face" display="none">
          <ellipse data-part="eye" cx="24.6" cy="19.5" rx="3.7" ry="4.2" fill={BACKGROUND} />
          <path
            data-part="wink"
            d="M19.6 19 Q24.6 25 29.6 20.4"
            fill="none"
            stroke={BACKGROUND}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <g data-part="grin">
            <path d="M17.4 28.2 Q23.5 31 30.4 28 Q28.6 38.6 22.6 38.4 Q18.2 36.6 17.4 28.2Z" fill={BACKGROUND} />
            <path d="M19.6 31.1 Q23.8 32.9 28.4 31 L27.5 33.6 Q23.8 35 20.5 33.6Z" />
          </g>
        </g>
      </g>
      <path data-part="sparkle" d={SPARKLE} display="none" />
    </svg>
  );
});

/** Setzt Kong in die Haltung aus kongAt(). */
export function poseKong(svg, k) {
  const set = (part, transform, visible = true) => {
    const el = svg.querySelector(`[data-part="${part}"]`);
    el.setAttribute('transform', transform);
    el.setAttribute('display', visible ? 'inline' : 'none');
  };
  set('hip', `translate(${k.hipX} ${k.hipY}) rotate(${k.hipTurn} 48 58)`);
  set('front', `rotate(${k.frontTurn} 18 96)`);
  set('face', '', k.face > 0);
  svg.querySelector('[data-part="face"]').setAttribute('opacity', k.face);
  set('eye', '', !k.wink);
  set('wink', '', k.wink);
  set('grin', `translate(24 29) scale(${0.35 + 0.65 * k.grin} ${k.grin}) translate(-24 -29)`, k.grin > 0);
  set('sparkle', `translate(2 8) rotate(${(k.sparkle * 30).toFixed(1)}) scale(${k.sparkle * 1.15})`, k.sparkle > 0);
}
