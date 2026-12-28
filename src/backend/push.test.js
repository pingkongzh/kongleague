import { describe, expect, it } from 'vitest';
import { DEV_PROJECT, LIVE_PROJECT } from './config';
import { keyBytes, pushSupport } from './push';

describe('Benachrichtigungen: was auf dem Gerät geht', () => {
  const device = { publicKey: 'k', hasPush: true, isIphoneBrowser: false, permission: 'default' };

  it('ohne eingerichteten Server gar nichts anzeigen', () => {
    expect(pushSupport({ ...device, publicKey: '' })).toBe('off');
  });
  it('iPhone im Browser: zuerst als App speichern', () => {
    expect(pushSupport({ ...device, hasPush: false, isIphoneBrowser: true })).toBe('install');
  });
  it('alter oder eingebauter Browser', () => {
    expect(pushSupport({ ...device, hasPush: false })).toBe('unsupported');
  });
  it('gesperrt nur, wenn ausdrücklich verboten', () => {
    expect(pushSupport({ ...device, permission: 'denied' })).toBe('blocked');
    expect(pushSupport(device)).toBe('ready');
    expect(pushSupport({ ...device, permission: 'granted' })).toBe('ready');
  });
  it('Schlüssel: gültiger Punkt, und nie derselbe für Test und Live', () => {
    const bytes = keyBytes(DEV_PROJECT.vapidPublicKey);
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(4);
    expect(LIVE_PROJECT.vapidPublicKey).not.toBe(DEV_PROJECT.vapidPublicKey);
  });
});
