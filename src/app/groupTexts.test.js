import { describe, expect, it } from 'vitest';
import { monthDeadlines, zurichTime } from '../rules/deadlines';
import { groupMessage } from './groupTexts';

const season = (year, month) => ({
  month: `${year}-${String(month).padStart(2, '0')}-01`,
  deadlines: monthDeadlines(year, month),
});
const february = season(2027, 2);
const label = (s, ...time) => groupMessage(s, zurichTime(...time))?.label ?? null;

describe('groupMessage', () => {
  it('erscheint nur an den passenden Tagen', () => {
    const days = Array.from({ length: 28 }, (_, i) => [i + 1, label(february, 2027, 2, i + 1, 10)]);
    expect(days.filter(([, l]) => l)).toEqual([
      [1, 'Der Februar ist gestartet'],
      [2, 'Der Februar ist gestartet'],
      [3, 'Der Februar ist gestartet'],
      [21, 'Noch 7 Tage'],
      [22, 'Noch 6 Tage'],
      [23, 'Noch 5 Tage'],
      [28, 'Letzte Chance für März'],
    ]);
  });

  it('verschwindet am letzten Tag um 22:00', () => {
    expect(label(february, 2027, 2, 28, 21, 59)).toBe('Letzte Chance für März');
    expect(label(february, 2027, 2, 28, 22)).toBeNull();
    expect(label(february, 2027, 3, 1, 0, 1)).toBeNull();
  });

  it('nennt am letzten Tag den nächsten Monat und die Frist', () => {
    expect(groupMessage(february, zurichTime(2027, 2, 28, 10)).text).toBe(
      'Letzte Chance für März 🏓\n\n' +
        'Heute bis 22:00 kannst du dich an- oder abmelden, in der Monatsvorschau:\napp.pingkong.club\n\n' +
        'Schon dabei? Dann musst du nichts tun.',
    );
  });

  it('kommt mit Monatslängen und dem Jahreswechsel zurecht', () => {
    expect(groupMessage(season(2027, 1), zurichTime(2027, 1, 24, 10)).text).toContain('Bis 31. Januar, 22:00');
    expect(label(season(2027, 12), 2027, 12, 31, 10)).toBe('Letzte Chance für Januar');
  });

  it('ist vor dem ersten Monat nur am 31. Dezember da, bis 22:00', () => {
    expect(label(null, 2026, 12, 30, 23, 59)).toBeNull();
    expect(label(null, 2026, 12, 31, 0)).toBe('Letzte Chance für Januar');
    expect(label(null, 2026, 12, 31, 21, 59)).toBe('Letzte Chance für Januar');
    expect(label(null, 2026, 12, 31, 22)).toBeNull();
    expect(label(null, 2027, 1, 1, 0)).toBeNull();
    const { text } = groupMessage(null, zurichTime(2026, 12, 31, 10));
    expect(text).toContain('Morgen startet die KONGLeague. Heute bis 22:00 kannst du');
  });

  it('meldet im ersten Monat den Start der Liga', () => {
    expect(label(season(2027, 1), 2027, 1, 1, 9)).toBe('Die KONGLeague ist gestartet');
  });

  it('hat pro Nachricht eine eigene id, die über die Tage gleich bleibt', () => {
    const ids = [1, 3, 21, 23, 28].map((day) => groupMessage(february, zurichTime(2027, 2, day, 10)).id);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).toBe(ids[3]);
    const march = groupMessage(season(2027, 3), zurichTime(2027, 3, 1, 10)).id;
    expect(new Set([...ids, march, groupMessage(null, zurichTime(2026, 12, 31, 10)).id]).size).toBe(5);
  });
});
