// Erkennt, ob die App im Browser statt vom Startbildschirm läuft, und wie man sie dort installiert.
//
// Android (Chrome & Co.) meldet mit `beforeinstallprompt`, dass ein Installationsfenster möglich ist.
// Das kommt nicht immer (erst nach einer Weile auf der Seite), darum gibt es auch dort eine Anleitung.
// Apple erlaubt keinen Installationsknopf: Am iPhone geht es nur über das Teilen-Menü.

import { useState, useSyncExternalStore } from 'react';

const STORE_KEY = 'kongleague-install-hint';
const PAUSE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_TIMES = 3;

/**
 * Welche Anleitung passt? null: kein Hinweis (Computer, Tablet, schon installiert oder ein eingebauter
 * Browser wie in Instagram, der nichts installieren kann).
 */
export function installGuideFor({ userAgent, standalone }) {
  if (standalone || /Instagram|FBAN|FBAV|FB_IAB|; wv\)/.test(userAgent)) return null;
  if (/Android/.test(userAgent)) return /Mobile/.test(userAgent) ? 'android' : null;
  if (!/iPhone/.test(userAgent)) return null;
  if (/CriOS/.test(userAgent)) return 'iphoneChrome';
  if (/FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\//.test(userAgent)) return 'iphoneOther';
  const safari = userAgent.match(/Version\/(\d+).*Safari\//);
  if (!safari) return null;
  // Seit iOS 26 steckt „Teilen“ hinter dem Knopf mit den drei Punkten
  return Number(safari[1]) >= 26 ? 'iphoneSafari' : 'iphoneSafariOld';
}

/** Nach dem Wegtippen kommt der Hinweis in 7 Tagen wieder, insgesamt höchstens dreimal. */
export function mayShowHint({ dismissals = 0, dismissedAt = 0, installed = false } = {}, now = Date.now()) {
  if (installed || dismissals >= MAX_TIMES) return false;
  return dismissals === 0 || now - dismissedAt >= PAUSE_MS;
}

/** Wie oft und wann ein Hinweis weggetippt wurde (auch für den Hinweis zu den Benachrichtigungen). */
export function readHint(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function saveHint(key, state) {
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ohne Speicher gilt das Wegtippen nur bis zum Neuladen
  }
}

export function dismissHint(key) {
  const state = readHint(key);
  saveHint(key, { ...state, dismissals: (state.dismissals || 0) + 1, dismissedAt: Date.now() });
}

export function isStandalone() {
  return (
    window.navigator.standalone === true ||
    ['standalone', 'fullscreen', 'minimal-ui'].some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches)
  );
}

// Das Ereignis kommt oft schon vor dem Login, darum hier merken (geladen in main.jsx)
let promptEvent = null;
let installed = false;
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    installed = true;
    saveHint(STORE_KEY, { ...readHint(STORE_KEY), installed: true });
    notify();
  });
}

export function currentInstallGuide() {
  return installGuideFor({ userAgent: window.navigator.userAgent, standalone: isStandalone() });
}

export function useInstallHint() {
  const [guide] = useState(currentInstallGuide);
  const [allowed, setAllowed] = useState(() => mayShowHint(readHint(STORE_KEY)));
  const prompt = useSyncExternalStore(subscribe, () => promptEvent);
  const justInstalled = useSyncExternalStore(subscribe, () => installed);

  const dismiss = () => {
    dismissHint(STORE_KEY);
    setAllowed(false);
  };

  /** Öffnet das Installationsfenster des Browsers. Es lässt sich pro Ereignis nur einmal zeigen. */
  const install = async () => {
    promptEvent = null;
    notify();
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') setAllowed(false);
  };

  return {
    visible: guide !== null && allowed && !justInstalled,
    guide,
    install: guide === 'android' && prompt ? install : null,
    dismiss,
  };
}
