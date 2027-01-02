import { describe, expect, it } from 'vitest';
import { getContextWhatsAppMessage } from '../lib/whatsapp';
import { followingMonth, trainingPartners } from './NewcomerBox.jsx';
import { isWaiting } from './MainScreen.jsx';

describe('Neuzugang in „Meine Spiele“', () => {
  it('Start im Monat danach, auch über das Jahr hinaus', () => {
    expect(followingMonth('2027-01-01')).toBe('2027-02-01');
    expect(followingMonth('2027-12-01')).toBe('2028-01-01');
  });

  it('zeigt das eigene Niveau, und nur wenn dort niemand ist, alle anderen', () => {
    const others = [{ players: [{ id: 'c' }] }, { players: [{ id: 'd' }] }];
    expect(trainingPartners({ sameLevel: [{ id: 'a' }], others })).toEqual({ people: [{ id: 'a' }], sameLevel: true });
    expect(trainingPartners({ sameLevel: [], others })).toEqual({
      people: [{ id: 'c' }, { id: 'd' }],
      sameLevel: false,
    });
  });

  it('Nachricht: neu in der KONGLeague oder aus dem Club', () => {
    const text = (isNew) =>
      getContextWhatsAppMessage('training', { nickname: 'Levi' }, { nickname: 'Rosa' }, { isNew });
    expect(text(true)).toBe(
      'Hoi Rosa, ich bin Levi und neu in der KONGLeague. Hast du Lust, zusammen in der Halle zu trainieren?',
    );
    expect(text(false)).toBe('Hoi Rosa, ich bin Levi aus dem Club. Hast du Lust, zusammen in der Halle zu trainieren?');
  });

  it('nur im laufenden Monat, ohne Liga und angemeldet', () => {
    const season = { id: 's', leagues: [{ playerIds: ['a'] }] };
    const waiting = (o) => isWaiting({ me: { id: 'x', status: 'active' }, season, activeSeason: season, ...o });
    expect(waiting()).toBe(true);
    expect(waiting({ me: { id: 'a', status: 'active' } })).toBe(false);
    for (const status of ['paused', 'blocked', 'excluded']) expect(waiting({ me: { id: 'x', status } })).toBe(false);
    expect(waiting({ season: null, activeSeason: null })).toBe(false);
    expect(waiting({ activeSeason: { id: 't' } })).toBe(false);
  });
});
