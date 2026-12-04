// Welche App-Version läuft und mit welcher Datenbank.
//
// - Live-App (Vercel Production): zeigt bis zum Starttermin die bisherige
//   Version mit der alten Speicherung („legacy“). Unter /v2 läuft dort schon
//   die neue Version zum Testen, verbunden mit dem Entwicklungsprojekt.
// - Vorschau zu jedem Pull Request (Vercel Preview) und lokal: immer die neue
//   Version mit Login, verbunden mit dem Entwicklungsprojekt kongleague-dev.
//
// Mit VITE_SUPABASE_URL und VITE_SUPABASE_PUBLISHABLE_KEY lässt sich eine andere
// Datenbank wählen, mit VITE_APP_MODE=legacy|league die Version erzwingen.
// Der „publishable“ Schlüssel ist öffentlich; die Rechte regelt die Datenbank.

/* global __DEPLOY_ENV__ */

const DEV_PROJECT = {
  url: 'https://yvfhbrfkqfgrwhyqjfpu.supabase.co',
  publishableKey: 'sb_publishable_nHkOM3_qoznVpkHOs8D_Ig_MIbjAccI',
};

const env = import.meta.env;
const deployEnv = typeof __DEPLOY_ENV__ === 'string' ? __DEPLOY_ENV__ : 'local';

/** Pfad, unter dem die neue Version in der Live-App schon vor dem Start läuft. */
export const V2_PATH = '/v2';

export function chooseMode({ override, deployEnv: target, pathname }) {
  if (override === 'legacy' || override === 'league') return override;
  if (target !== 'production') return 'league';
  return pathname === V2_PATH || pathname.startsWith(`${V2_PATH}/`) ? 'league' : 'legacy';
}

export const APP_MODE = chooseMode({
  override: env.VITE_APP_MODE,
  deployEnv,
  pathname: typeof window === 'undefined' ? '/' : window.location.pathname,
});

export const backendConfig =
  APP_MODE === 'league'
    ? {
        url: env.VITE_SUPABASE_URL || DEV_PROJECT.url,
        publishableKey: env.VITE_SUPABASE_PUBLISHABLE_KEY || DEV_PROJECT.publishableKey,
        isDevProject: !env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL === DEV_PROJECT.url,
      }
    : null;
