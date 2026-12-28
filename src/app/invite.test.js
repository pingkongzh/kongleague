import { describe, expect, it } from 'vitest';
import { monthDeadlines, zurichTime } from '../rules/deadlines';
import { inviteText } from './invite';

const january = { deadlines: { ...monthDeadlines(2027, 1), rosterFreeze: zurichTime(2027, 1, 31, 22) } };

describe('inviteText', () => {
  it('nennt vor dem Start den Januar und den 31. Dezember, 22:00', () => {
    const text = inviteText({ season: null, nextMonth: 'Januar', now: zurichTime(2026, 12, 31, 21, 59) });
    expect(text).toBe(
      [
        'Hoi! Spiel doch im Januar auch mit in der KONGLeague 🏓',
        'Alle Infos und Anmeldung bis 31. Dezember, 22:00: https://app.pingkong.club',
        'Club-Code vergessen? Frag mich 😉',
      ].join('\n\n'),
    );
  });

  it('nennt im laufenden Monat den nächsten und dessen Anmeldeschluss', () => {
    const text = inviteText({ season: january, nextMonth: 'Februar', now: zurichTime(2027, 1, 12) });
    expect(text).toBe(
      [
        'Hoi! Spiel doch im Februar auch mit in der KONGLeague 🏓',
        'Alle Infos und Anmeldung bis 31. Januar, 22:00: https://app.pingkong.club',
        'Club-Code vergessen? Frag mich 😉',
      ].join('\n\n'),
    );
  });

  it('nennt nach dem Anmeldeschluss keinen Monat', () => {
    const closed = [
      { season: null, nextMonth: 'Januar', now: zurichTime(2026, 12, 31, 22) },
      { season: january, nextMonth: 'Februar', now: zurichTime(2027, 1, 31, 22) },
    ];
    closed.forEach((state) => {
      expect(inviteText(state)).toBe(
        [
          'Hoi! Spiel doch auch mit in der KONGLeague 🏓',
          'Alle Infos und Anmeldung: https://app.pingkong.club',
          'Club-Code vergessen? Frag mich 😉',
        ].join('\n\n'),
      );
    });
  });
});
