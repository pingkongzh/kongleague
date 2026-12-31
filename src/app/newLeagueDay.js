// An welchem Tag die neue Liga in „Meine Spiele“ zuerst gezeigt wurde, pro Person und Monat, nur auf diesem Gerät gemerkt.
import { dayNumber } from '../backend/monthStart';

const STORE_KEY = 'kongleague_neue_liga';
let stored = null; // falls sich nichts speichern lässt

const entryFor = (meId, month) => `${meId} ${month} `;

function read() {
  try {
    return window.localStorage.getItem(STORE_KEY) ?? stored;
  } catch {
    return stored;
  }
}

/** Fortlaufende Nummer des Tags, null, wenn sie diesen Monat noch nie zu sehen war. */
export function newLeagueShownDay(meId, month) {
  const entry = read();
  const prefix = entryFor(meId, month);
  return entry?.startsWith(prefix) ? Number(entry.slice(prefix.length)) : null;
}

/** Merkt sich den ersten Tag, spätere ändern nichts mehr. */
export function rememberNewLeague(meId, month, now = new Date()) {
  if (newLeagueShownDay(meId, month) !== null) return;
  stored = entryFor(meId, month) + dayNumber(now);
  try {
    window.localStorage.setItem(STORE_KEY, stored);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}

const DANCE_KEY = 'kongleague_kong_getanzt';
let danced = null;

/** Hat Kong für diese Person in diesem Monat schon ganz getanzt? */
export function hasDanced(meId, month) {
  const entry = `${meId} ${month}`;
  try {
    return danced === entry || window.localStorage.getItem(DANCE_KEY) === entry;
  } catch {
    return danced === entry;
  }
}

export function rememberDance(meId, month) {
  danced = `${meId} ${month}`;
  try {
    window.localStorage.setItem(DANCE_KEY, danced);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}
