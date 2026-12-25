import { describe, expect, it } from 'vitest';
import { formatDay, lastOnlineText, sortMembers } from './memberActivity';

describe('sortMembers', () => {
  const players = [
    { id: 'c', nickname: 'Cleo', createdAt: '2026-12-12T10:00:00Z' },
    { id: 'a', nickname: 'Alex', createdAt: '2026-12-20T10:00:00Z' },
    { id: 'b', nickname: 'ben', createdAt: '2026-12-10T10:00:00Z' },
  ];
  const lastOnline = { a: '2026-12-21T08:00:00Z', c: '2026-12-24T08:00:00+00:00' };
  const order = (key, reversed) =>
    sortMembers(players, { key, reversed }, lastOnline)
      .map((p) => p.id)
      .join('');

  it('sortiert nach Name und Registrierung', () => {
    expect(order('name')).toBe('abc');
    expect(order('registered')).toBe('acb');
    expect(order('registered', true)).toBe('bca');
  });

  it('sortiert nach zuletzt online, ohne Angabe immer am Schluss', () => {
    expect(order('online')).toBe('cab');
    expect(order('online', true)).toBe('acb');
  });

  it('lässt die Liste selbst unverändert', () => {
    sortMembers(players, { key: 'name' });
    expect(players[0].id).toBe('c');
  });
});

describe('Texte', () => {
  const now = new Date('2026-12-25T10:00:00Z');

  it('rechnet mit Kalendertagen in Schweizer Zeit', () => {
    expect(lastOnlineText('2026-12-24T23:30:00Z', now)).toBe('heute');
    expect(lastOnlineText('2026-12-24T22:30:00Z', now)).toBe('gestern');
    expect(lastOnlineText('2026-12-20T10:00:00Z', now)).toBe('vor 5 Tagen');
    expect(lastOnlineText('2026-11-02T10:00:00Z', now)).toBe('am 2.11.2026');
    expect(lastOnlineText(null, now)).toBe('unbekannt');
  });

  it('zeigt das Datum in Schweizer Zeit', () => {
    expect(formatDay('2026-12-09T23:30:00Z')).toBe('10.12.2026');
  });
});
