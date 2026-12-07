import { describe, expect, it } from 'vitest';
import { formatPhone, toE164 } from './phone.js';

describe('toE164', () => {
  it.each([
    ['+41 79 123 45 67', '+41791234567'],
    ['079 123 45 67', '+41791234567'],
    ['0791234567', '+41791234567'],
    ['0041 79 123 45 67', '+41791234567'],
    ['+41 079 123 45 67', '+41791234567'],
    ['+41-79-123.45.67', '+41791234567'],
    ['+49 170 1234567', '+491701234567'],
    ['0049 170 1234567', '+491701234567'],
    ['+33 6 12 34 56 78', '+33612345678'],
    ['075 123 45 67', '+41751234567'],
  ])('%s → %s', (raw, expected) => {
    expect(toE164(raw)).toBe(expected);
  });

  it.each([
    '',
    '079 123',
    '791234567',
    'abc',
    '+0 79 123 45 67',
    '+41 79 123 45 67 89 01 23',
    '06 12 34 56 78', // französische Handynummer ohne Ländervorwahl: mehrdeutig
    '0612345678',
    '044 123 45 67', // Schweizer Festnetz: kein WhatsApp, ohne Vorwahl abgelehnt
    '0170 1234567', // deutsche Handynummer ohne Ländervorwahl
  ])(
    '%s ist ungültig',
    (raw) => {
      expect(toE164(raw)).toBeNull();
    }
  );
});

describe('formatPhone', () => {
  it('formatiert Schweizer Nummern lesbar', () => {
    expect(formatPhone('+41791234567')).toBe('+41 79 123 45 67');
    expect(formatPhone('+491701234567')).toBe('+491701234567');
  });
});
