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
    expect(text).toContain('Ich spiele ab Januar in der KONGLeague mit');
    expect(text).toContain('Anmelden für den Januar geht bis 31. Dezember: https://app.pingkong.club');
    expect(text).toContain('auch wenn du gerade erst anfängst');
  });

  it('nennt im laufenden Monat den nächsten und dessen Anmeldeschluss', () => {
    const text = inviteText({
      registered: true,
      season: january,
      nextMonth: 'Februar',
      now: zurichTime(2027, 1, 12),
    });
    expect(text).toContain('Ich spiele im Februar in der KONGLeague mit');
    expect(text).toContain('Anmelden für den Februar geht bis 31. Januar, 22:00:');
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
    expect(text).not.toMatch(/Ich spiele|auch dabei/);
    expect(text).toContain('Anmelden für den Februar');
  });

  it('nennt den Club-Code nur, wenn der Server ihn geliefert hat', () => {
    const state = { registered: true, season: january, nextMonth: 'Februar', now: zurichTime(2027, 1, 12) };
    expect(inviteText({ ...state, clubCode: 'BEISPIEL' })).toMatch(/Club-Code: BEISPIEL$/);
    expect(inviteText(state)).toMatch(/sonst frag mich kurz\.$/);
  });
});
