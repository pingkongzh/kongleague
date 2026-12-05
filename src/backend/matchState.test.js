import { describe, expect, it } from 'vitest';
import { matchState } from './matchState.js';

const now = new Date('2027-01-10T12:00:00Z');
const season = {
  status: 'active',
  deadlines: { resultLock: new Date('2027-01-31T21:00:00Z') },
};
const me = { id: 'a', role: 'player' };
const admin = { id: 'x', role: 'admin' };
const base = { player1Id: 'a', player2Id: 'b', score1: null, score2: null, status: 'open' };
const entered = (extra = {}) => ({
  ...base,
  score1: 3,
  score2: 1,
  status: 'entered',
  enteredBy: 'a',
  correctionUntil: '2027-01-11T10:00:00Z',
  ...extra,
});

describe('Was ein Mitglied mit einer Partie tun darf', () => {
  it('offene eigene Partie: eintragen', () => {
    expect(matchState(base, { me, season, now })).toMatchObject({ canRecord: true, recordLabel: 'Resultat eintragen' });
  });

  it('fremde offene Partie: nichts', () => {
    expect(matchState(base, { me: { id: 'c', role: 'player' }, season, now })).toMatchObject({ canRecord: false });
  });

  it('nach der Resultatsperre: nichts mehr für Spieler', () => {
    const late = new Date('2027-01-31T21:00:00Z');
    expect(matchState(base, { me, season, now: late })).toMatchObject({ canRecord: false, label: 'Nicht gespielt' });
  });

  it('eigenes Resultat in der Korrekturfrist: korrigieren, aber nicht anfechten', () => {
    expect(matchState(entered(), { me, season, now })).toMatchObject({
      canRecord: true,
      recordLabel: 'Korrigieren',
      canDispute: false,
    });
  });

  it('Gegner in der Korrekturfrist: korrigieren oder anfechten', () => {
    expect(matchState(entered(), { me: { id: 'b', role: 'player' }, season, now })).toMatchObject({
      canRecord: true,
      canDispute: true,
    });
  });

  it('nach der Korrekturfrist: nichts mehr', () => {
    const later = new Date('2027-01-11T10:00:00Z');
    expect(matchState(entered(), { me, season, now: later })).toMatchObject({ canRecord: false, canDispute: false });
  });

  it('angefochten: Spieler warten, Admin entscheidet', () => {
    const m = entered({ status: 'disputed' });
    expect(matchState(m, { me, season, now })).toMatchObject({ canRecord: false, label: 'Angefochten' });
    expect(matchState(m, { me: admin, season, now })).toMatchObject({ canRecord: true, recordLabel: 'Entscheiden' });
  });

  it('abgeschlossener Monat: für alle gesperrt', () => {
    const done = { ...season, status: 'completed' };
    expect(matchState(entered(), { me: admin, season: done, now })).toMatchObject({ canRecord: false, tone: 'locked' });
  });

  it('Admin kann im laufenden Monat jede Partie ändern', () => {
    const later = new Date('2027-01-31T22:30:00Z');
    expect(matchState(entered(), { me: admin, season, now: later })).toMatchObject({ canRecord: true });
  });
});
