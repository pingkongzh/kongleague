import { describe, expect, it } from 'vitest';
import { forfeitNote } from './ForfeitConfirm.jsx';
import { confirmTitle } from './ResultConfirm.jsx';

const playersById = Object.fromEntries(['Mika', 'Noa', 'Robin', 'Jona'].map((n) => [n, { id: n, nickname: n }]));

describe('Frage beim Bestätigen', () => {
  const match = { score1: 2, score2: 3, enteredBy: 'Noa', previousScore1: null, previousScore2: null };
  it('beim ersten Mal', () => expect(confirmTitle(match, playersById)).toBe('Stimmt das Resultat?'));
  it('nach „Stimmt nicht“ stehen beide Resultate da', () =>
    expect(confirmTitle({ ...match, previousScore1: 1, previousScore2: 3 }, playersById)).toBe(
      'Noa sagt 2:3 statt 1:3',
    ));
});

describe('Rückfrage vor dem Forfait', () => {
  // 4er-Liga: 3 Spiele, davon 2 Pflicht. results: null = offen, sonst wer Forfait gegeben hat ('' = gespielt)
  const note = (...results) => {
    const matches = ['Noa', 'Robin', 'Jona'].map((other, i) => ({
      id: other,
      player1Id: 'Mika',
      player2Id: other,
      score1: results[i] === null ? null : 0,
      forfeitBy: results[i] || null,
    }));
    const season = { month: '2027-02-01', leagues: [{ playerIds: Object.keys(playersById) }], matches };
    return forfeitNote({ match: matches[0], me: { id: 'Mika' }, season, playersById });
  };

  it('sagt, welche Spiele es noch braucht', () => {
    expect(note(null, null, null)).toBe(
      'Mit den Spielen gegen Robin und Jona erreichst du deine Pflichtspiele trotzdem.',
    );
    expect(note(null, null, '')).toBe('Mit dem Spiel gegen Robin erreichst du deine Pflichtspiele trotzdem.');
  });
  it('zählt in einer 5er-Liga drei Namen mit Komma auf', () => {
    const ids = ['Mika', 'Noa', 'Robin', 'Jona', 'Fynn'];
    const matches = ids.slice(1).map((other) => ({ id: other, player1Id: 'Mika', player2Id: other, score1: null }));
    const season = { month: '2027-02-01', leagues: [{ playerIds: ids }], matches };
    const people = { ...playersById, Fynn: { id: 'Fynn', nickname: 'Fynn' } };
    expect(forfeitNote({ match: matches[0], me: { id: 'Mika' }, season, playersById: people })).toBe(
      'Mit den Spielen gegen Robin, Jona und Fynn erreichst du deine Pflichtspiele trotzdem.',
    );
  });
  it('warnt vor der Sperre', () =>
    expect(note(null, null, 'Mika')).toBe('Damit erreichst du deine Pflichtspiele nicht und bist im März gesperrt.'));
  it('schweigt, wenn die Pflichtspiele geschafft sind', () => expect(note(null, '', '')).toBe(''));
});
