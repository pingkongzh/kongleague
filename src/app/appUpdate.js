// Erkennt, ob bei Vercel eine neuere App-Version liegt als die gerade laufende.
//
// Vom Startbildschirm geöffnet bleibt die App oft tagelang im Hintergrund offen und
// lädt nur Daten nach, nie den Code. Darum vergleicht sie beim Zurückkehren (und
// alle paar Minuten) die Dateinamen in der Startseite mit den geladenen: Vite gibt
// jeder geänderten Datei einen neuen Namen. Bei npm run dev gibt es keine solchen
// Namen, dort passiert nichts.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { keepShown } from './headerShow';

const CHECK_EVERY_MS = 5 * 60 * 1000;
// Von selbst neu laden nur direkt nach dem Zurückkehren, sonst stört es beim Lesen
const AUTO_RELOAD_WITHIN_MS = 5 * 1000;
const TRIED_KEY = 'kongleague-update-tried';

/** Dateinamen von Skripten und Stilen, die in der Startseite stehen. */
export function assetsInHtml(html) {
  return [...new Set(String(html).match(/\/assets\/[\w.-]+\.(?:js|css)\b/g) || [])].sort();
}

/** Kennung der neuen Version, oder null, wenn schon alles davon geladen ist. */
export function newVersion(html, loadedAssets) {
  const assets = assetsInHtml(html);
  if (loadedAssets.length === 0 || assets.length === 0) return null;
  return assets.every((a) => loadedAssets.includes(a)) ? null : assets.join(' ');
}

/** Neu laden, ohne zu fragen? Nie, wenn etwas offen ist, und pro Version nur ein Versuch. */
export function mayReloadNow({ version, held, msSinceReturn, triedVersion }) {
  return !held && msSinceReturn <= AUTO_RELOAD_WITHIN_MS && triedVersion !== version;
}

// Wie viele Stellen der App gerade nicht unterbrochen werden dürfen
let holds = 0;
const listeners = new Set();
function changeHolds(delta) {
  holds += delta;
  listeners.forEach((notify) => notify());
}
function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

/** Solange active gilt (offenes Fenster, angefangene Eingabe), lädt die App nicht von selbst neu. */
export function useHoldUpdate(active) {
  useEffect(() => {
    if (!active) return undefined;
    changeHolds(1);
    return () => changeHolds(-1);
  }, [active]);
}

function loadedAssets() {
  const urls = [...document.querySelectorAll('script[src], link[href]')].map((el) => el.src || el.href);
  return assetsInHtml(urls.join('\n'));
}

function readTried() {
  try {
    return window.sessionStorage.getItem(TRIED_KEY);
  } catch {
    return null;
  }
}

/** false, wenn sich der Versuch nicht merken lässt: dann lieber nur den Hinweis zeigen. */
function rememberTried(version) {
  try {
    window.sessionStorage.setItem(TRIED_KEY, version);
    return true;
  } catch {
    return false;
  }
}

export function reloadForUpdate() {
  keepShown();
  window.location.reload();
}

export function useAppUpdate() {
  const [version, setVersion] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const checking = useRef(false);
  const held = useSyncExternalStore(subscribe, () => holds > 0);

  const check = useCallback(async (returnedAt) => {
    if (checking.current || document.visibilityState === 'hidden') return;
    checking.current = true;
    try {
      const res = await fetch('/', { cache: 'no-store' });
      const next = res.ok ? newVersion(await res.text(), loadedAssets()) : null;
      if (!next) return;
      const auto = mayReloadNow({
        version: next,
        held: holds > 0,
        msSinceReturn: Date.now() - returnedAt,
        triedVersion: readTried(),
      });
      if (auto && document.visibilityState === 'visible' && rememberTried(next)) {
        reloadForUpdate();
        return;
      }
      setVersion(next);
    } catch {
      // Kein Netz: beim nächsten Mal wieder versuchen
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState === 'hidden') return;
      setDismissed(false);
      check(Date.now());
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('pageshow', onReturn);
    const timer = setInterval(() => check(-Infinity), CHECK_EVERY_MS);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('pageshow', onReturn);
      clearInterval(timer);
    };
  }, [check]);

  return { available: version !== null && !dismissed, held, dismiss: () => setDismissed(true) };
}
