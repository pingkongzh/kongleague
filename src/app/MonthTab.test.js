import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonthTab, closedText, monthName, participationText } from './MonthTab.jsx';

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

describe('Satz nach dem Anmeldeschluss', () => {
  it('im laufenden Monat: ab dem 1. wieder', () =>
    expect(closedText({ started: true, nextMonth: 'Februar' })).toBe(
      'Anmeldung geschlossen. Ab dem 1. kannst du wieder wählen.',
    ));
  it('vor dem ersten Monat: erst nach dem Start wieder', () =>
    expect(closedText({ started: false, nextMonth: 'Januar' })).toBe(
      'Anmeldung geschlossen. Sobald der Januar gestartet ist, kannst du wieder wählen.',
    ));
});

describe('Einladen und Frist im Monats-Tab', () => {
  afterEach(() => vi.useRealTimers());
  const render = (status, now) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(now));
    const me = { id: 'me', nickname: 'Mika', sttClass: 'C8', status };
    return renderToStaticMarkup(
      createElement(MonthTab, { season: null, me, players: [me], nextMonth: 'Januar', onChanged: () => {} }),
    );
  };
  const invites = (status, now) => render(status, now).split('Wer fehlt?').length - 1;
  const open = '2026-12-31T21:59:00+01:00';

  it('genau einmal, auch wenn man pausiert', () => {
    expect(invites('active', open)).toBe(1);
    expect(invites('paused', open)).toBe(1);
  });
  it('nicht nach dem Anmeldeschluss und nicht für Ausgeschlossene', () => {
    expect(invites('active', '2026-12-31T22:00:00+01:00')).toBe(0);
    expect(invites('excluded', open)).toBe(0);
  });
  it('nennt nur, was man noch ändern kann', () => {
    const early = '2026-12-10T12:00:00+01:00';
    expect(render('active', early)).toContain('>Abmelden bis 31. Dezember, 22:00<');
    expect(render('paused', early)).toContain('>Anmelden bis 31. Dezember, 22:00<');
    expect(render('paused', open)).toContain('>noch 1 Min.<');
  });
});
