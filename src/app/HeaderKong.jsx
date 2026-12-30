import { forwardRef } from 'react';

// Das PINGKONG-Logo im Header, in bewegliche Teile zerlegt (gleiche Formen wie in components/Logo.jsx).
// Auge und Mund sieht man nur während des Aufschlags, siehe headerShows/index.js.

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
      <g data-part="body">
        <g data-part="hip">
          <polygon points="56.6,31.2 66.8,54.6 78.6,56.6 64.0,74.8 42.0,69.6" />
          <polygon points="80.8,58.8 92.6,68.2 78.4,84.4 81.4,96.6 71.8,96.6 66.2,78.0" />
          <polygon points="93.2,71.4 96.4,96.6 88.2,96.6 81.6,84.6" />
        </g>
        <g data-part="front">
          <polygon points="42.4,15.6 56.0,21.0 32.8,96.6 4.0,96.6" />
          <polygon points="40.6,72.4 49.4,74.8 47.0,96.6 35.6,96.6" />
          <g data-part="side">
            <polygon points="24.2,3.4 39.8,14.8 24.4,44.0 14.8,37.2 17.6,23.6 14.6,20.0" />
            <g data-part="face" display="none">
              <ellipse data-part="side-eye" cx="24.6" cy="19.5" rx="3.7" ry="4.2" fill={BACKGROUND} />
              <path
                data-part="side-wink"
                d="M19.6 19 Q24.6 25 29.6 20.4"
                fill="none"
                stroke={BACKGROUND}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <g>
                <path d="M17.4 28.2 Q23.5 31 30.4 28 Q28.6 38.6 22.6 38.4 Q18.2 36.6 17.4 28.2Z" fill={BACKGROUND} />
                <path d="M19.6 31.1 Q23.8 32.9 28.4 31 L27.5 33.6 Q23.8 35 20.5 33.6Z" />
              </g>
            </g>
          </g>
          <g data-part="look" display="none" strokeLinecap="round" strokeLinejoin="round">
            <g data-part="hat" stroke={BACKGROUND} strokeWidth="4" paintOrder="stroke">
              <polygon points="13.5,3.5 32.5,3.5 23,-20" fill="#DE754B" />
              <path d="M17.500 -5 L27.500 -9.500 M14.500 2 L30.500 -4.500" stroke="#F4ECC2" strokeWidth="2.6" />
              <circle cx="23" cy="-20" r="3.6" />
            </g>
            <g stroke={BACKGROUND} strokeWidth="5" paintOrder="stroke">
              <polygon points="8.5,12 3.5,11 1.5,16 4,22 9,22" />
              <polygon points="37.5,12 42.5,11 44.5,16 42,22 37,22" />
              <polygon points="23,-2 30.5,2 36,12 40.5,25 39.5,35 33,42 13,42 6.5,35 5.5,25 10,12 15.5,2" />
            </g>
            <g fill="none" stroke={BACKGROUND}>
              <path d="M12 14.6 L17.5 11.4 L23 13.2 L28.5 11.4 L34 14.6" strokeWidth="2.3" />
              <path d="M20.8 25.3 L20.3 26.5 M25.2 25.3 L25.7 26.5" strokeWidth="1.8" />
              <path data-part="wink" d="M12.8 21 Q17 16.4 21.2 21" strokeWidth="2.8" />
              <path data-part="smile" d="M16 32 Q23 35.5 30 32" strokeWidth="2.4" />
            </g>
            <ellipse data-part="eye" cx="17" cy="19.6" rx="2.9" ry="3.3" fill={BACKGROUND} />
            <ellipse data-part="eye2" cx="29" cy="19.6" rx="2.9" ry="3.3" fill={BACKGROUND} />
            <path
              data-part="lids"
              d="M13 19.5 Q17 23.5 21 19.5 M25 19.5 Q29 23.5 33 19.5"
              fill="none"
              stroke={BACKGROUND}
              strokeWidth="2.8"
            />
            <g data-part="grin">
              <path d="M9.5 28.5 Q23 33 36.5 28.5 Q34 39.5 23 39.5 Q12 39.5 9.5 28.5Z" fill={BACKGROUND} />
              <path d="M12.8 31.2 Q23 34.3 33.2 31.2 L31.6 34.4 Q23 36.8 14.4 34.4Z" />
            </g>
          </g>
        </g>
      </g>
      <path data-part="sparkle" d={SPARKLE} display="none" />
    </svg>
  );
});

/** Setzt Kong in eine Haltung aus headerShows/. */
export function poseKong(svg, k) {
  const set = (part, transform, visible = true) => {
    const el = svg.querySelector(`[data-part="${part}"]`);
    el.setAttribute('transform', transform);
    el.setAttribute('display', visible ? 'inline' : 'none');
    return el;
  };
  const { look } = k;
  const m = k.move;
  svg.style.transformOrigin = m ? '50% 95%' : '';
  svg.style.transform = m
    ? `translate(${m.x}px, ${m.y}px) scale(${m.s * (m.flip ?? 1)}, ${m.s * (m.sy ?? 1)})`
    : k.lift
      ? `translateY(${-k.lift}px)`
      : '';
  // Aufrecht: Der Körper kommt aus der Animation, hier bleibt nur der Kopf
  for (const g of svg.querySelectorAll('[data-part="hip"], [data-part="front"] > polygon'))
    g.style.display = k.upright ? 'none' : '';
  set('body', `rotate(${k.tilt} 30 100)`);
  set('hip', `translate(${k.hipX} ${k.hipY}) rotate(${k.hipTurn} 48 58)`);
  set('front', `rotate(${k.frontTurn} 18 96)`);
  set('side', `translate(24 0) scale(${k.sideWidth} 1) translate(-24 0)`, !look);
  set('face', '', k.face > 0).setAttribute('opacity', k.face);
  set('side-eye', '', !k.wink);
  set('side-wink', '', k.wink);
  set(
    'look',
    look
      ? `translate(${23 + (look.x || 0)} ${30 + look.dip}) scale(${look.width * look.size} ${look.size}) translate(-23 -30)`
      : '',
    Boolean(look),
  );
  set('hat', '', k.hat > 0);
  const gaze = look?.eyes ? `translate(${look.eyes} ${look.up || 0})` : '';
  set('eye', gaze, !k.wink && !k.sleep);
  set('eye2', gaze, !k.sleep);
  set('lids', '', Boolean(k.sleep));
  set('wink', '', k.wink);
  const grin = look ? look.grin : 0;
  set('smile', '', grin === 0);
  set('grin', `translate(23 30) scale(${0.45 + 0.55 * grin} ${grin}) translate(-23 -30)`, grin > 0);
  const [x, y] = look ? [-11, 1] : [2, 8];
  set('sparkle', `translate(${x} ${y}) rotate(${k.sparkle * 30}) scale(${k.sparkle * 1.15})`, k.sparkle > 0);
}
