import { describe, expect, it } from 'vitest';
import { memberStatus } from './memberStatus.js';

describe('Status eines Mitglieds', () => {
  const inLeague = new Set(['a']);
  it('aktiv in einer Liga → dabei', () =>
    expect(memberStatus({ id: 'a', status: 'active' }, inLeague, new Set())).toBe('dabei'));
  it('aktiv und noch nie in einer Liga → neu', () =>
    expect(memberStatus({ id: 'b', status: 'active' }, inLeague, new Set(['b']))).toBe('neu'));
  it('zurück aus einer Pause → dabei', () =>
    expect(memberStatus({ id: 'b', status: 'active' }, inLeague, new Set())).toBe('dabei'));
  it('vor dem ersten Monat sind alle Angemeldeten neu', () =>
    expect(memberStatus({ id: 'b', status: 'active' }, new Set(), new Set())).toBe('neu'));
  it('selbst abgemeldet → pausiert', () =>
    expect(memberStatus({ id: 'a', status: 'paused' }, inLeague)).toBe('pausiert'));
  it('Pflichtspiele nicht erreicht → gesperrt', () =>
    expect(memberStatus({ id: 'a', status: 'blocked' }, inLeague)).toBe('gesperrt'));
  it('vom Admin ausgeschlossen → ausgeschlossen, auch wenn noch in einer Liga', () =>
    expect(memberStatus({ id: 'a', status: 'excluded' }, inLeague)).toBe('ausgeschlossen'));
});
