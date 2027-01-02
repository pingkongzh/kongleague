import { useEffect, useState } from 'react';

const read = () => {
  const view = window.visualViewport;
  // Nicht beim Vergrössern mit zwei Fingern: Dann soll sich nichts verschieben
  if (!view || view.scale > 1.01) return null;
  return { top: Math.round(view.offsetTop), height: Math.round(view.height) };
};

/**
 * Der sichtbare Bereich: { top, height }. Auf dem iPhone verkleinert die Tastatur die Seite nicht, sondern legt sich
 * darüber und die Seite lässt sich dahinter verschieben. Nur damit bleibt etwas bei offener Tastatur stehen.
 */
export function useVisualViewport(active) {
  const [box, setBox] = useState(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return undefined;
    const update = () => {
      const next = read();
      if (next) setBox((old) => (old?.top === next.top && old.height === next.height ? old : next));
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, [active]);
  return active ? box : null;
}
