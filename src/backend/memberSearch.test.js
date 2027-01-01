import { describe, expect, it } from 'vitest';
import { matchesMember, matchesName } from './memberSearch';

const player = { nickname: 'Jérôme B.', phone: '+41790000012' };

describe('matchesMember', () => {
  it('zeigt ohne Eingabe alle', () => {
    expect(matchesMember(player, '')).toBe(true);
    expect(matchesMember(player, '   ')).toBe(true);
  });

  it('findet Teile des Nicknames ohne Rücksicht auf Gross-/Kleinschreibung und Akzente', () => {
    expect(matchesMember(player, 'JERO')).toBe(true);
    expect(matchesMember(player, ' jérôme ')).toBe(true);
    expect(matchesMember(player, 'anna')).toBe(false);
  });

  it('findet Nummern in jeder üblichen Schreibweise', () => {
    for (const query of ['079 000 00 12', '+41 79 000', '0041 79', '012']) {
      expect(matchesMember(player, query)).toBe(true);
    }
    expect(matchesMember(player, '078 000')).toBe(false);
  });

  it('sucht mit weniger als 3 Ziffern nur im Nickname', () => {
    expect(matchesMember(player, '12')).toBe(false);
    expect(matchesMember({ nickname: 'Max 12', phone: null }, '12')).toBe(true);
  });
});

describe('Suche im Tab „Ligen“', () => {
  it('nur nach Name, nie nach Nummer, ohne Eingabe niemand', () => {
    expect(matchesName(player, 'jero')).toBe(true);
    expect(matchesName(player, '079 000')).toBe(false);
    expect(matchesName(player, ' ')).toBe(false);
    expect(matchesName(undefined, 'jero')).toBe(false);
  });
});
