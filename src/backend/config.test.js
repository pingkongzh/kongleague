import { describe, expect, it } from 'vitest';
import { DEV_PROJECT, LIVE_PROJECT, chooseBackend, chooseMode } from './config.js';

describe('Welche App-Version läuft', () => {
  it('überall die neue Version', () => {
    expect(chooseMode({})).toBe('league');
    expect(chooseMode({ override: 'league' })).toBe('league');
  });

  it('VITE_APP_MODE=legacy erzwingt die alte Version', () => {
    expect(chooseMode({ override: 'legacy' })).toBe('legacy');
  });
});

describe('Welche Datenbank verbunden ist', () => {
  it('Live-App (Vercel Production): Live-Projekt, kein Test-Hinweis', () => {
    const b = chooseBackend({ deployEnv: 'production' });
    expect(b.url).toBe(LIVE_PROJECT.url);
    expect(b.isDevProject).toBe(false);
  });

  it('Benachrichtigungen: jedes Projekt hat ein eigenes, gültiges Schlüsselpaar', () => {
    // 65 Byte (unkomprimierter Punkt auf P-256), beginnt immer mit 0x04
    [DEV_PROJECT, LIVE_PROJECT].forEach((p) => expect(p.vapidPublicKey).toMatch(/^B[\w-]{86}$/));
    expect(LIVE_PROJECT.vapidPublicKey).not.toBe(DEV_PROJECT.vapidPublicKey);
  });

  it('Vorschau und lokal: Entwicklungsprojekt mit Test-Hinweis', () => {
    for (const deployEnv of ['preview', 'development', 'local']) {
      const b = chooseBackend({ deployEnv });
      expect(b.url).toBe(DEV_PROJECT.url);
      expect(b.isDevProject).toBe(true);
    }
  });

  it('eigene Datenbank per Variablen, nur wenn beide gesetzt sind', () => {
    expect(chooseBackend({ deployEnv: 'preview', url: 'https://x.supabase.co', publishableKey: 'k' })).toEqual({
      url: 'https://x.supabase.co',
      publishableKey: 'k',
      vapidPublicKey: '',
      isDevProject: false,
    });
    expect(chooseBackend({ deployEnv: 'production', url: 'https://x.supabase.co' }).url).toBe(LIVE_PROJECT.url);
  });
});
