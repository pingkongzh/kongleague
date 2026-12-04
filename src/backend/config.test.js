import { describe, expect, it } from 'vitest';
import { chooseMode } from './config.js';

describe('Welche App-Version läuft', () => {
  it('Live-App: normale Adresse zeigt die bisherige Version', () => {
    expect(chooseMode({ deployEnv: 'production', pathname: '/' })).toBe('legacy');
    expect(chooseMode({ deployEnv: 'production', pathname: '/v2x' })).toBe('legacy');
  });

  it('Live-App: /v2 zeigt die neue Version', () => {
    expect(chooseMode({ deployEnv: 'production', pathname: '/v2' })).toBe('league');
    expect(chooseMode({ deployEnv: 'production', pathname: '/v2/' })).toBe('league');
  });

  it('Vorschau und lokal zeigen immer die neue Version', () => {
    expect(chooseMode({ deployEnv: 'preview', pathname: '/' })).toBe('league');
    expect(chooseMode({ deployEnv: 'local', pathname: '/' })).toBe('league');
  });

  it('VITE_APP_MODE erzwingt eine Version', () => {
    expect(chooseMode({ override: 'league', deployEnv: 'production', pathname: '/' })).toBe('league');
    expect(chooseMode({ override: 'legacy', deployEnv: 'preview', pathname: '/v2' })).toBe('legacy');
  });
});
