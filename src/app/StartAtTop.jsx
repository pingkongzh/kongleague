import { useLayoutEffect } from 'react';

const SETTLE_MS = 1000;

/**
 * Zeigt eine neue Seite von ganz oben, z. B. nach dem Anmelden: Dort war man oft nach unten gescrollt, weil die
 * Tastatur offen war. Auf dem iPhone schliesst sie sich erst danach und verschiebt die Seite nochmals, darum gilt es
 * kurz weiter, aber nur bis man selbst scrollt.
 */
export function StartAtTop({ children }) {
  useLayoutEffect(() => {
    const view = window.visualViewport;
    const toTop = () => {
      // Nach der Tastatur bleibt der Ausschnitt manchmal verschoben, obwohl die Seite schon oben ist
      if (view?.offsetTop > 0) window.scrollTo(0, 1);
      window.scrollTo(0, 0);
    };
    const stop = () => {
      clearTimeout(timer);
      view?.removeEventListener('resize', toTop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('wheel', stop);
    };
    const timer = setTimeout(() => {
      toTop();
      stop();
    }, SETTLE_MS);
    document.activeElement?.blur?.(); // schliesst die Tastatur
    toTop();
    view?.addEventListener('resize', toTop);
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('wheel', stop, { passive: true });
    return stop;
  }, []);

  return children;
}
