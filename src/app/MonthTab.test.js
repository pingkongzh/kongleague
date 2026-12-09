import { describe, expect, it } from 'vitest';
import { monthName, participationText } from './MonthTab.jsx';

const august = { month: '2027-08-01' };

describe('Teilnahme-Text im Monats-Tab', () => {
  it('Monatsnamen mit Versatz', () => {
    expect(monthName('2027-08-01')).toBe('August');
    expect(monthName('2027-08-01', -1)).toBe('Juli');
    expect(monthName('2027-01-01', -1)).toBe('Dezember');
  });

  it('gesperrt durch den Monatswechsel: Sperrmonat, verpasster Monat und Anmeldemonat stimmen (#19)', () => {
    expect(participationText({ status: 'blocked', inCurrentLeague: false, season: august, nextMonth: 'September' })).toBe(
      'Du bist im August gesperrt, weil du im Juli deine Pflichtspiele nicht erreicht hast. Für den September kannst du dich wieder anmelden.'
    );
  });

  it('von einem Admin mitten im Monat gesperrt: gilt ab dem nächsten Monat', () => {
    expect(participationText({ status: 'blocked', inCurrentLeague: true, season: august, nextMonth: 'September' })).toMatch(
      /^Du bist für den September gesperrt\./
    );
  });

  it('ausgeschlossen: kein Anmelden mehr (#18)', () => {
    expect(participationText({ status: 'excluded', inCurrentLeague: true, season: august, nextMonth: 'September' })).toMatch(
      /Zugang zur Liga ist gesperrt/
    );
  });

  it('pausiert und angemeldet', () => {
    expect(participationText({ status: 'paused', season: august, nextMonth: 'September' })).toBe(
      'Du hast dich für den September abgemeldet.'
    );
    expect(participationText({ status: 'active', season: august, nextMonth: 'September' })).toBe(
      'Du bist für den September angemeldet.'
    );
  });
});
