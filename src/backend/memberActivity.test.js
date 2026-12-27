import { describe, expect, it } from 'vitest';
import { monthDeadlines } from '../rules/deadlines';
import { formatDay, lastOnlineText, notOnlineSince, showNotOnline, sortMembers } from './memberActivity';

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

describe('Noch nicht online', () => {
  const start = new Date('2027-02-01T00:05:00+01:00');

  it('zeigt, wer seit dem Start nie online war, am längsten Abwesende zuerst', () => {
    const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, nickname: id }));
    const lastOnline = { a: '2027-01-31T20:00:00Z', b: '2027-02-01T08:00:00Z', c: '2027-01-10T08:00:00Z', d: null };
    expect(notOnlineSince(players, start, lastOnline).map((p) => p.id)).toEqual(['d', 'c', 'a']);
  });

  it('steht von der zweiten Woche bis zum 20. da', () => {
    const season = { createdAt: start, deadlines: monthDeadlines(2027, 2) };
    const shown = (iso) => showNotOnline(season, new Date(iso));
    expect(shown('2027-02-07T12:00:00+01:00')).toBe(false);
    expect(shown('2027-02-08T12:00:00+01:00')).toBe(true);
    expect(shown('2027-02-19T12:00:00+01:00')).toBe(true);
    expect(shown('2027-02-20T12:00:00+01:00')).toBe(false);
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
