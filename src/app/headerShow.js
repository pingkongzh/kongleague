// Wann welche Animation im Header läuft: bei jedem Öffnen der App eine andere, und auch beim Antippen von Kong. Gemischt,
// und erst wieder von vorne, wenn alle dran waren. Beim ersten Öffnen im neuen Jahr läuft der Countdown, ab Februar
// klappt am 1. beim ersten Öffnen der alte Monat auf den neuen um.
// Vor dem 1. Januar 2027 läuft keine.
// Die Animationen selbst liegen in headerShows/ und werden erst geladen, wenn eine läuft.

import { zurichTime } from '../rules/deadlines';

/** Ab dem 1. Januar 2027 (Schweizer Zeit), vorher bleibt der Header auch beim Antippen ruhig. */
export const showsBegun = (now) => now >= zurichTime(2027, 1, 1);

/** Kong in Ruhe, also das normale Logo. */
export const STILL = {
  hipTurn: 0,
  hipX: 0,
  hipY: 0,
  frontTurn: 0,
  tilt: 0,
  face: 0, // Deckkraft von Auge und Mund von der Seite
  lift: 0, // Hüpfer in Pixeln
  hat: 0, // Partyhut: Deckkraft
  wink: false,
  sparkle: 0,
  look: null, // Kopf von vorne: { width, size, dip, grin }
  sideWidth: 1,
};

/** Alle, aus denen gemischt wird. */
export const MIX = [
  'booty',
  'o',
  'aufschlag',
  'ballwechsel',
  'kopfball',
  'klettern',
  'flieger',
  'trommeln',
  'banane',
  'licht',
  'domino',
  'ufo',
  'kaugummi',
  'salat',
  'stemmen',
  'schnee',
  'magnet',
  'disco',
  'schlaf',
  'jonglieren',
  'angeln',
  'zauber',
  'boxen',
  'welle',
  'gross',
  'korb',
  'seil',
  'maler',
  'vielfrass',
  'versteck',
  'golf',
  'bowling',
  'kanone',
  'gespenst',
  'niesen',
  'skateboard',
  'selfie',
  'wippe',
  'karaoke',
  'biene',
  'trampolin',
  'ballon',
  'doppel',
  'schluckauf',
  'bumerang',
  'staubsauger',
  'pokal',
  'regen',
  'yoga',
  'seifenblase',
];
/** Letzter Tag im Januar, an dem der Countdown noch läuft, danach ist der Gag vorbei. */
const COUNTDOWN_UNTIL = 15;

/**
 * Animation beim Öffnen: 'countdown', 'tafel', 'mix' für die nächste aus der Mischung, oder null. `month`: laufender Monat ('2027-01-01') oder null vor dem Start.
 * Am 1. zeigt der Header den neuen Monat erst nach dem Monatswechsel, so lange wartet die Animation.
 * Den Countdown sehen alle einmal, wenn sie die App bis Mitte Januar zum ersten Mal öffnen, auch wenn die Liga noch nicht
 * gestartet ist. `newYearSeen`: Dieses Gerät hat ihn dieses Jahr schon gezeigt,
 * `flipSeen`: und heute schon den Monatswechsel.
 */
export function showFor(now, month, { newYearSeen = false, flipSeen = false } = {}) {
  if (!showsBegun(now)) return null;
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const isCurrent = month === `${y}-${String(m + 1).padStart(2, '0')}-01`;
  if (m === 0 && d <= COUNTDOWN_UNTIL && !newYearSeen && (isCurrent || !month)) return 'countdown';
  if (!month) return null;
  if (d === 1 && !isCurrent) return null;
  return d === 1 && m > 0 && !flipSeen ? 'tafel' : 'mix';
}

// --- Öffnen -------------------------------------------------------------------------------------------------------

const RELOAD_KEY = 'kongleague_header_neu_geladen';

/** Lädt sich die App für ein Update neu, zählt das nicht als weiteres Öffnen. */
function reloadedAfterShow() {
  try {
    const flag = window.sessionStorage.getItem(RELOAD_KEY);
    window.sessionStorage.removeItem(RELOAD_KEY);
    return flag !== null;
  } catch {
    return false;
  }
}

let due = null; // steht für dieses Öffnen noch eine Animation an?

export const showDue = () => (due ??= !reloadedAfterShow());

/** So lange muss die App im Hintergrund gewesen sein, damit das Zurückkommen als Öffnen zählt. */
const PAUSE_MS = 5 * 60 * 1000;
let hiddenAt = null;

/** Die App geht in den Hintergrund. */
export const markHidden = (now = Date.now()) => (hiddenAt = now);

/** Die App kommt zurück: Wer nur kurz woanders war, sieht keine neue Animation. */
export function markReturned(now = Date.now()) {
  if (hiddenAt !== null && now - hiddenAt >= PAUSE_MS) due = true;
  hiddenAt = null;
}

/** Die Animation für dieses Öffnen ist (fast) fertig gelaufen. */
export const markShown = () => (due = false);

/** Vor dem Neuladen für ein Update: War die Animation schon zu sehen, läuft danach keine zweite. */
export function keepShown() {
  if (showDue()) return;
  try {
    window.sessionStorage.setItem(RELOAD_KEY, '1');
  } catch {
    // Dann läuft eben nochmals eine
  }
}

const STORE_KEY = 'kongleague_header_monat';
const DAY_STARTS_AT = 5; // Uhr: Wer nachts noch schaut, sieht den Monatswechsel am Morgen trotzdem
let shown = null; // falls sich nichts speichern lässt

const dayOf = (now) => {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getHours() < DAY_STARTS_AT ? 1 : 0));
  return `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
};

/** Lief der Monatswechsel auf diesem Gerät heute schon? Der Tag beginnt um 5 Uhr. */
export function flipSeen(now = new Date()) {
  let entry = shown;
  try {
    entry = window.localStorage.getItem(STORE_KEY) ?? shown;
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
  return entry === dayOf(now);
}

export function rememberFlip(now = new Date()) {
  shown = dayOf(now);
  try {
    window.localStorage.setItem(STORE_KEY, shown);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}

// Neuer Name seit der Korrektur vom 1. Januar: Bis dahin brach ein Tipp während des Zählens den grossen Teil
// ab, darum sehen ihn alle nochmals
const NEW_YEAR_KEY = 'kongleague_countdown_2';
let newYearShown = null; // falls sich nichts speichern lässt

/** Hat dieses Gerät den Countdown dieses Jahr schon gezeigt? */
export function newYearSeen(now = new Date()) {
  const year = String(now.getFullYear());
  if (newYearShown === year) return true;
  try {
    return window.localStorage.getItem(NEW_YEAR_KEY) === year;
  } catch {
    return false;
  }
}

export function rememberNewYear(now = new Date()) {
  newYearShown = String(now.getFullYear());
  try {
    window.localStorage.setItem(NEW_YEAR_KEY, newYearShown);
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}

// --- Mischung ------------------------------------------------------------------------------------------------------

/**
 * Nächste Animation beim Öffnen und Antippen: jedes Mal eine andere, gemischt, und erst wieder von vorne, wenn alle dran waren.
 * `seen`: schon gezeigte Namen in ihrer Reihenfolge.
 */
export function pickShow(seen, random = Math.random) {
  const known = seen.filter((name) => MIX.includes(name));
  const round = known.length >= MIX.length ? [] : known;
  const open = MIX.filter((name) => !round.includes(name) && name !== known.at(-1));
  return open[Math.floor(random() * open.length)];
}

/** Merkt sich eine gezeigte Animation. Waren alle dran, beginnt eine neue Runde. */
export function addSeen(seen, name) {
  const round = seen.length >= MIX.length ? [] : seen;
  return [...round.filter((other) => other !== name), name];
}

const SEEN_KEY = 'kongleague_kong_seen';
let seenHere = []; // falls sich nichts speichern lässt

function readSeen() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SEEN_KEY));
    return Array.isArray(saved) ? saved : seenHere;
  } catch {
    return seenHere;
  }
}

export const nextShow = () => pickShow(readSeen());

export function rememberSeen(name) {
  if (!MIX.includes(name)) return;
  seenHere = addSeen(readSeen(), name);
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(seenHere));
  } catch {
    // Ohne Speicher gilt es bis zum nächsten Laden
  }
}
