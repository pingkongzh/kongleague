// Welche App-Version läuft und mit welcher Datenbank.
//
// - Live-App (Vercel Production): bleibt bis zum Starttermin die bisherige
//   Version mit der alten Speicherung („legacy“).
// - Vorschau zu jedem Pull Request (Vercel Preview) und lokal: die neue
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

function chooseMode() {
  if (env.VITE_APP_MODE === 'legacy' || env.VITE_APP_MODE === 'league') return env.VITE_APP_MODE;
  return deployEnv === 'production' ? 'legacy' : 'league';
}

export const APP_MODE = chooseMode();

export const backendConfig =
  APP_MODE === 'league'
    ? {
        url: env.VITE_SUPABASE_URL || DEV_PROJECT.url,
        publishableKey: env.VITE_SUPABASE_PUBLISHABLE_KEY || DEV_PROJECT.publishableKey,
        isDevProject: !env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL === DEV_PROJECT.url,
      }
    : null;
