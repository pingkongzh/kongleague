// Das Liga-Banner mit Kong kommt pro Person und Monat nur einmal. Gemerkt wird es nur auf diesem Gerät.
import { useEffect, useState } from 'react';
import { dayNumber } from '../backend/monthStart';

const STORE_KEY = 'kongleague_neue_liga';
let stored = null; // falls sich nichts speichern lässt

const entryFor = (meId, month) => `${meId} ${month} `;

/** War das Banner für diese Person in diesem Monat schon zu sehen? */
export function hasSeenNewLeague(meId, month) {
  let entry = stored;
  try {
    entry = window.localStorage.getItem(STORE_KEY) ?? stored;
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
  return Boolean(entry?.startsWith(entryFor(meId, month)));
}

export function rememberNewLeague(meId, month, now = new Date()) {
  stored = entryFor(meId, month) + dayNumber(now);
  try {
    window.localStorage.setItem(STORE_KEY, stored);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}

/**
 * Soll das Banner jetzt dastehen? Ist es einmal gesehen, bleibt es noch, solange man hinschaut, und ist weg, sobald man
 * den Tab wechselt (visible: false) oder die App verlässt.
 */
export function useNewLeagueOnce(meId, month, visible) {
  const [looking, setLooking] = useState(null); // Monat, dessen Banner gerade noch offen ist
  useEffect(() => {
    if (!visible) {
      setLooking(null);
      return undefined;
    }
    const onHide = () => document.visibilityState === 'hidden' && setLooking(null);
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [visible]);
  return {
    show: Boolean(month) && (looking === month || !hasSeenNewLeague(meId, month)),
    onSeen: () => {
      rememberNewLeague(meId, month);
      setLooking(month);
    },
  };
}
