// Welche App-Version läuft und mit welcher Datenbank.
//
// - Live-App (Vercel Production, app.pingkong.club): neue Version mit Login,
//   verbunden mit dem Live-Projekt kongleague.
// - Vorschau zu jedem Pull Request (Vercel Preview) und lokal: neue Version,
//   verbunden mit dem Entwicklungsprojekt kongleague-dev.
//
// Die Projekte stehen bewusst im Code: So kann die Live-App nie aus Versehen mit
// der Testdatenbank laufen, nur weil bei Vercel eine Variable fehlt.
// Mit VITE_SUPABASE_URL und VITE_SUPABASE_PUBLISHABLE_KEY lässt sich trotzdem eine
// andere Datenbank wählen, mit VITE_APP_MODE=legacy die alte Version erzwingen.
// Der „publishable“ Schlüssel ist öffentlich; die Rechte regelt die Datenbank.

/* global __DEPLOY_ENV__ */

export const DEV_PROJECT = {
  url: 'https://yvfhbrfkqfgrwhyqjfpu.supabase.co',
  publishableKey: 'sb_publishable_nHkOM3_qoznVpkHOs8D_Ig_MIbjAccI',
};

export const LIVE_PROJECT = {
  url: 'https://fgaubohhujettaklrvla.supabase.co',
  publishableKey: 'sb_publishable_7UTEjqLO-5UfnCqMWtv-Qw_cUz7m7Ex',
};

const env = import.meta.env;
const deployEnv = typeof __DEPLOY_ENV__ === 'string' ? __DEPLOY_ENV__ : 'local';

/** Neue Version, ausser sie wird ausdrücklich mit VITE_APP_MODE=legacy abgeschaltet. */
export function chooseMode({ override }) {
  return override === 'legacy' ? 'legacy' : 'league';
}

/** Live-Projekt nur in Vercel Production; Vorschau und lokal immer das Entwicklungsprojekt. */
export function chooseBackend({ deployEnv: target, url, publishableKey }) {
  const project = target === 'production' ? LIVE_PROJECT : DEV_PROJECT;
  const chosen = url && publishableKey ? { url, publishableKey } : project;
  return { ...chosen, isDevProject: chosen.url === DEV_PROJECT.url };
}

export const APP_MODE = chooseMode({ override: env.VITE_APP_MODE });

export const backendConfig =
  APP_MODE === 'league'
    ? chooseBackend({
        deployEnv,
        url: env.VITE_SUPABASE_URL,
        publishableKey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
      })
    : null;
