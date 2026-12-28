import { describe, expect, it } from 'vitest';
import { NO_CONNECTION, errorText, isConnectionError } from './errors';

describe('errorText', () => {
  it('erkennt fehlende Verbindung in allen Browsern', () => {
    [
      'Failed to fetch', // Chrome, Android
      'TypeError: Failed to fetch', // über supabase-js
      'TypeError: Load failed', // Safari, iPhone
      'NetworkError when attempting to fetch resource.', // Firefox
      'The network connection was lost.', // iPhone
    ].forEach((message) => expect(errorText(new Error(message))).toBe(NO_CONNECTION));
  });

  it('lässt Meldungen der Datenbank stehen', () => {
    expect(errorText({ message: 'Die Resultatsperre ist erreicht' })).toBe('Die Resultatsperre ist erreicht');
    expect(isConnectionError({ message: 'Die Resultatsperre ist erreicht' })).toBe(false);
    expect(isConnectionError(null)).toBe(false);
  });
});
