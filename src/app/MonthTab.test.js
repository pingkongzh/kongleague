import { describe, expect, it } from 'vitest';
import { monthName, nextMonthGroups, participationText, switchHint } from './MonthTab.jsx';

const august = { month: '2027-08-01' };

describe('Teilnahme-Text im Monats-Tab', () => {
  it('Monatsnamen mit Versatz', () => {
    expect(monthName('2027-08-01')).toBe('August');
    expect(monthName('2027-08-01', -1)).toBe('Juli');
    expect(monthName('2027-01-01', -1)).toBe('Dezember');
  });

  it('gesperrt durch den Monatswechsel: Sperrmonat, verpasster Monat und Anmeldemonat stimmen (#19)', () => {
    expect(participationText({ status: 'blocked', inCurrentLeague: false, season: august, nextMonth: 'September' })).toBe(
      'Du bist im August gesperrt, weil du im Juli deine Pflichtspiele nicht erreicht hast.'
    );
  });

  it('von einem Admin mitten im Monat gesperrt: gilt ab dem nächsten Monat', () => {
    expect(participationText({ status: 'blocked', inCurrentLeague: true, season: august, nextMonth: 'September' })).toMatch(
      /^Ein Admin hat dich für den September gesperrt\./
    );
  });

  it('ausgeschlossen: kein Anmelden mehr (#18)', () => {
    expect(participationText({ status: 'excluded', inCurrentLeague: true, season: august, nextMonth: 'September' })).toMatch(
      /von der Liga ausgeschlossen/
    );
  });

  it('pausiert und angemeldet: kein Text, der Schalter zeigt den Zustand', () => {
    expect(participationText({ status: 'paused', season: august, nextMonth: 'September' })).toBeNull();
    expect(participationText({ status: 'active', season: august, nextMonth: 'September' })).toBeNull();
  });
});

describe('Hinweis unter dem Schalter „Ich spiele mit“', () => {
  it('nach dem Anmeldeschluss: Kader steht fest', () =>
    expect(switchHint({ status: 'active', frozen: true })).toBe('Anmeldeschluss vorbei, der Kader steht fest.'));
  it('abgemeldet: bleibt so bis zur Wiederanmeldung', () =>
    expect(switchHint({ status: 'paused', frozen: false })).toBe('Du bleibst abgemeldet, bis du dich wieder anmeldest.'));
  it('angemeldet oder gesperrt: kein Hinweis', () => {
    expect(switchHint({ status: 'active', frozen: false })).toBeNull();
    expect(switchHint({ status: 'blocked', frozen: false })).toBeNull();
  });
});

describe('Teilnehmerliste für den nächsten Monat', () => {
  const players = [
    { id: 'zizou', status: 'blocked' },
    { id: 'gubu', status: 'paused' },
    { id: 'gigi', status: 'active' },
    { id: 'raus', status: 'excluded' },
  ];
  const g = nextMonthGroups(players, (p) => p.status);
  const ids = (list) => list.map((p) => p.id);
  it('zwei Gruppen: Dabei und Nicht angemeldet (pausiert oder gesperrt)', () => {
    expect(ids(g.participating)).toEqual(['gigi']);
    expect(ids(g.notRegistered)).toEqual(['zizou', 'gubu']);
  });
  it('Ausgeschlossene erscheinen nicht', () => expect([...ids(g.participating), ...ids(g.notRegistered)]).not.toContain('raus'));
});
