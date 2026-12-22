import { describe, expect, it } from 'vitest';
import { confirmTexts } from './ParticipationConfirm.jsx';

describe('Rückfrage vor dem Wechsel der Teilnahme', () => {
  it('Pausieren aus einer Liga: Hinweis auf Platz und Ausnahmefälle', () => {
    const t = confirmTexts({ target: 'paused', nextMonth: 'Februar', inCurrentLeague: true });
    expect(t.title).toBe('Im Februar pausieren?');
    expect(t.text).toMatch(/Platz in deiner letzten Liga/);
    expect(t.emphasis).toBe('Bitte pausiere nur in Ausnahmefällen.');
  });
  it('Pausieren ohne Liga (z. B. vor dem Start): kein Hinweis auf den Platz', () =>
    expect(confirmTexts({ target: 'paused', nextMonth: 'Januar', inCurrentLeague: false }).text).toBe(
      'Du bist ab Januar nicht mehr dabei, bis du wieder einsteigst.',
    ));
  it('Wieder mitspielen: keine Ermahnung', () => {
    const t = confirmTexts({ target: 'active', nextMonth: 'Februar', inCurrentLeague: true });
    expect(t.title).toBe('Im Februar wieder mitspielen?');
    expect(t.emphasis).toBeNull();
  });
});
