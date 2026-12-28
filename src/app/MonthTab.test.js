import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonthTab, monthName, participationText, switchHint } from './MonthTab.jsx';

const august = { month: '2027-08-01' };

describe('Teilnahme-Text im Monats-Tab', () => {
  it('Monatsnamen mit Versatz', () => {
    expect(monthName('2027-08-01')).toBe('August');
    expect(monthName('2027-08-01', -1)).toBe('Juli');
    expect(monthName('2027-01-01', -1)).toBe('Dezember');
  });

  it('gesperrt durch den Monatswechsel: Sperrmonat, verpasster Monat und Anmeldemonat stimmen (#19)', () => {
    expect(
      participationText({ status: 'blocked', inCurrentLeague: false, season: august, nextMonth: 'September' }),
    ).toBe('Du bist im August gesperrt, weil du im Juli deine Pflichtspiele nicht erreicht hast.');
  });

  it('von einem Admin mitten im Monat gesperrt: gilt ab dem nächsten Monat', () => {
    expect(
      participationText({ status: 'blocked', inCurrentLeague: true, season: august, nextMonth: 'September' }),
    ).toMatch(/^Ein Admin hat dich für den September gesperrt\./);
  });

  it('ausgeschlossen: kein Anmelden mehr (#18)', () => {
    expect(
      participationText({ status: 'excluded', inCurrentLeague: true, season: august, nextMonth: 'September' }),
    ).toMatch(/von der Liga ausgeschlossen/);
  });

  it('pausiert und angemeldet: kein Text, die Auswahl zeigt den Zustand', () => {
    expect(participationText({ status: 'paused', season: august, nextMonth: 'September' })).toBeNull();
    expect(participationText({ status: 'active', season: august, nextMonth: 'September' })).toBeNull();
  });
});

describe('Hinweis unter der Auswahl „Ich spiele mit“ / „Ich pausiere“', () => {
  it('nach dem Anmeldeschluss: erst ab dem 1. wieder', () =>
    expect(switchHint({ status: 'active', frozen: true })).toBe('Ab dem 1. kannst du wieder wählen.'));
  it('nach dem Anmeldeschluss vor dem ersten Monat: erst nach dem Start wieder', () =>
    expect(switchHint({ status: 'active', frozen: true, started: false, nextMonth: 'Januar' })).toBe(
      'Sobald der Januar gestartet ist, kannst du wieder wählen.',
    ));
  it('abgemeldet: bleibt so bis zur Wiederanmeldung', () =>
    expect(switchHint({ status: 'paused', frozen: false })).toBe(
      'Deine Pause gilt, bis du wieder „Ich spiele mit“ wählst.',
    ));
  it('angemeldet: automatisch auch für die weiteren Monate', () =>
    expect(switchHint({ status: 'active', frozen: false })).toMatch(/auch in den folgenden Monaten automatisch dabei/));
  it('gesperrt: kein Hinweis (der Grund steht über der Auswahl)', () =>
    expect(switchHint({ status: 'blocked', frozen: false })).toBeNull());
});

describe('Einladen in der Box „Deine Teilnahme“', () => {
  afterEach(() => vi.useRealTimers());
  const invites = (status, now) => {
    vi.useFakeTimers({ now: new Date(now) });
    const me = { id: 'me', nickname: 'Mika', sttClass: 'C8', status };
    const html = renderToStaticMarkup(
      createElement(MonthTab, { season: null, me, players: [me], nextMonth: 'Januar', onChanged: () => {} }),
    );
    return html.split('Wer fehlt noch?').length - 1;
  };
  const open = '2026-12-31T21:59:00+01:00';

  it('genau einmal, auch wenn man pausiert', () => {
    expect(invites('active', open)).toBe(1);
    expect(invites('paused', open)).toBe(1);
  });
  it('nicht nach dem Anmeldeschluss und nicht für Ausgeschlossene', () => {
    expect(invites('active', '2026-12-31T22:00:00+01:00')).toBe(0);
    expect(invites('excluded', open)).toBe(0);
  });
});
