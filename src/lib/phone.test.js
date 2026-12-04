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
  ])('%s → %s', (raw, expected) => {
    expect(toE164(raw)).toBe(expected);
  });

  it.each(['', '079 123', '791234567', 'abc', '+0 79 123 45 67', '+41 79 123 45 67 89 01 23'])(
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
