import { describe, expect, it } from 'vitest';
import { signUpAgainText } from './OwnOutlook.jsx';

describe('gesperrt: ab wann die Anmeldung wieder offen ist', () => {
  it('zählt die Tage bis zum Monatswechsel', () => {
    expect(signUpAgainText(12)).toBe('In 12 Tagen');
    expect(signUpAgainText(1)).toBe('Ab morgen');
    expect(signUpAgainText(0)).toBe('Bald möglich');
  });
});
