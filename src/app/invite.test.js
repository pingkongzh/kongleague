import { describe, expect, it } from 'vitest';
import { monthDeadlines, zurichTime } from '../rules/deadlines';
import { inviteText } from './invite';

const january = { deadlines: { ...monthDeadlines(2027, 1), rosterFreeze: zurichTime(2027, 1, 31, 22) } };

describe('inviteText', () => {
  it('nennt vor dem Start den Januar und den 31. Dezember', () => {
    const text = inviteText({
      registered: true,
      season: null,
      nextMonth: 'Januar',
      now: zurichTime(2026, 12, 31, 23, 59),
    });
    expect(text).toContain('Ich bin ab Januar in der KONGLeague dabei');
    expect(text).toContain('Anmelden für Januar kannst du dich bis 31. Dezember: https://app.pingkong.club');
    expect(text).toContain('Passt auch, wenn du gerade erst anfängst');
  });

  it('nennt im laufenden Monat den nächsten und dessen Anmeldeschluss', () => {
    const text = inviteText({
      registered: true,
      season: january,
      nextMonth: 'Februar',
      now: zurichTime(2027, 1, 12),
    });
    expect(text).toContain('Ich bin im Februar in der KONGLeague dabei');
    expect(text).toContain('Anmelden für Februar kannst du dich bis 31. Januar, 22:00:');
  });

  it('nennt nach dem Anmeldeschluss keinen Monat', () => {
    const closed = [
      { season: null, nextMonth: 'Januar', now: zurichTime(2027, 1, 1) },
      { season: january, nextMonth: 'Februar', now: zurichTime(2027, 1, 31, 22) },
    ];
    closed.forEach((state) => {
      const text = inviteText({ registered: true, ...state });
      expect(text).toContain('Anmelden kannst du dich jederzeit:');
      expect(text).not.toMatch(/Januar|Februar/);
    });
  });

  it('behauptet nicht, dass man mitspielt, wenn man pausiert', () => {
    const text = inviteText({
      registered: false,
      season: january,
      nextMonth: 'Februar',
      now: zurichTime(2027, 1, 12),
    });
    expect(text).not.toMatch(/Ich bin|mitmachst/);
    expect(text).toContain('Anmelden für Februar');
  });

  it('bietet Hilfe beim Club-Code an', () => {
    const text = inviteText({ registered: true, season: null, nextMonth: 'Januar', now: zurichTime(2026, 12, 24) });
    expect(text).toMatch(
      /Hast du Interesse\? Frag mich nach dem Club-Code für die Registrierung, falls du ihn nicht weisst 😉$/,
    );
  });
});
