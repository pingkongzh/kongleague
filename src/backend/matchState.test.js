import { describe, expect, it } from 'vitest';
import { matchState } from './matchState.js';

const now = new Date('2027-01-10T12:00:00Z');
const season = {
  status: 'active',
  deadlines: { resultLock: new Date('2027-01-31T21:00:00Z') },
};
const me = { id: 'a', role: 'player' };
const b = { id: 'b', role: 'player' };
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
    expect(matchState(base, { me, season, now })).toMatchObject({ canRecord: true, recordLabel: 'Resultat' });
  });

  it('fremde offene Partie: nichts', () => {
    expect(matchState(base, { me: { id: 'c', role: 'player' }, season, now })).toMatchObject({ canRecord: false });
  });

  it('nach der Resultatsperre: nichts mehr für Spieler', () => {
    const late = new Date('2027-01-31T21:00:00Z');
    expect(matchState(base, { me, season, now: late })).toMatchObject({ canRecord: false, label: 'Nicht gespielt' });
  });

  it('eigenes Resultat, noch nicht bestätigt: ändern', () => {
    expect(matchState(entered(), { me, season, now })).toMatchObject({
      canRecord: true,
      recordLabel: 'Ändern',
      needsAnswer: false,
      note: expect.stringMatching(/^Noch nicht bestätigt/),
    });
  });

  it('Gegenüber: antworten, bei „Stimmt nicht“ selbst eintragen', () => {
    expect(matchState(entered(), { me: b, season, now })).toMatchObject({
      canRecord: false,
      needsAnswer: true,
      rejectToAdmin: false,
    });
  });

  it('Gegenüber hat ein anderes Resultat eingetragen: „Stimmt nicht“ geht an einen Admin', () => {
    const second = entered({ enteredBy: 'b', previousScore1: 3, previousScore2: 0 });
    expect(matchState(second, { me, season, now })).toMatchObject({ needsAnswer: true, rejectToAdmin: true });
    expect(matchState(second, { me: b, season, now })).toMatchObject({ needsAnswer: false, canRecord: true });
  });

  it('bestätigt oder Frist vorbei: beide nichts mehr, nur noch ein Admin', () => {
    const confirmed = [entered({ confirmedAt: '2027-01-10T11:00:00Z' }), now];
    const expired = [entered(), new Date('2027-01-11T10:00:00Z')];
    for (const [match, at] of [confirmed, expired]) {
      for (const person of [me, b]) {
        expect(matchState(match, { me: person, season, now: at })).toMatchObject({
          canRecord: false,
          needsAnswer: false,
          note: '',
        });
      }
      expect(matchState(match, { me: admin, season, now: at })).toMatchObject({ recordLabel: 'Als Admin ändern' });
    }
  });

  it('letzter Tag nach 22:00: noch antworten, aber nichts mehr eintragen', () => {
    const late = entered({ correctionUntil: '2027-01-31T23:00:00Z' });
    const t = new Date('2027-01-31T21:30:00Z');
    expect(matchState(late, { me: b, season, now: t })).toMatchObject({ needsAnswer: true, rejectToAdmin: true });
    expect(matchState(late, { me, season, now: t })).toMatchObject({ canRecord: false });
  });

  it('nicht einig: die beiden warten, ein Admin entscheidet', () => {
    const m = entered({ status: 'disputed' });
    expect(matchState(m, { me, season, now })).toMatchObject({ canRecord: false, label: 'Ein Admin entscheidet' });
    expect(matchState(m, { me: admin, season, now })).toMatchObject({ canRecord: true, recordLabel: 'Entscheiden' });
  });

  it('Admin bei eigenen Partien: wie alle anderen (#19)', () => {
    const playing = { id: 'b', role: 'admin' };
    expect(matchState(base, { me: playing, season, now })).toMatchObject({ recordLabel: 'Resultat', canForfeit: true });
    expect(matchState(entered(), { me: playing, season, now })).toMatchObject({ needsAnswer: true, canRecord: false });
    for (const status of ['disputed', 'decided']) {
      expect(matchState(entered({ status }), { me: playing, season, now })).toMatchObject({ canRecord: false });
    }
  });

  it('Forfait: nur bei eigenen offenen Partien vor der Resultatsperre', () => {
    const late = new Date('2027-01-31T21:00:00Z');
    expect(matchState(base, { me, season, now }).canForfeit).toBe(true);
    expect(matchState(base, { me, season, now: late }).canForfeit).toBe(false);
    expect(matchState(base, { me: admin, season, now }).canForfeit).toBe(false);
  });

  it('Forfait gegeben: zurücknehmen kann nur, wer es gegeben hat, und nur in der Frist', () => {
    const forfeit = entered({ score1: 0, score2: 3, forfeitBy: 'a' });
    expect(matchState(forfeit, { me, season, now })).toMatchObject({ canRevoke: true, canRecord: false });
    expect(matchState(forfeit, { me: b, season, now })).toMatchObject({ canRevoke: false, needsAnswer: false });
    const later = new Date('2027-01-11T10:00:00Z');
    expect(matchState(forfeit, { me, season, now: later })).toMatchObject({ canRevoke: false, label: 'Forfait' });
  });

  it('vom Admin entschieden: abgeschlossen für die Spieler, erkennbar (#1)', () => {
    expect(matchState(entered({ status: 'decided' }), { me: b, season, now })).toMatchObject({
      canRecord: false,
      needsAnswer: false,
      label: '🔒 Vom Admin entschieden',
    });
  });

  it('nicht einig im abgeschlossenen Monat: Admin kann noch entscheiden', () => {
    const done = { ...season, status: 'completed' };
    expect(matchState(entered({ status: 'disputed' }), { me: admin, season: done, now })).toMatchObject({
      canRecord: true,
      recordLabel: 'Entscheiden',
    });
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
