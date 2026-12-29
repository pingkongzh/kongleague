import { describe, expect, it } from 'vitest';
import { getContextWhatsAppMessage } from '../lib/whatsapp';
import { duelText, ourMatchText } from './PlayerCard';

describe('ourMatchText', () => {
  const match = { player1Id: 'a', player2Id: 'me', score1: 1, score2: 3, status: 'entered' };

  it('zeigt das Resultat aus Sicht des Betrachters', () => {
    expect(ourMatchText(match, 'me')).toBe('3:1 gewonnen');
    expect(ourMatchText(match, 'a')).toBe('1:3 verloren');
  });

  it('unterscheidet offen, nicht gespielt und angefochten', () => {
    const empty = { ...match, score1: null, score2: null };
    expect(ourMatchText({ ...empty, status: 'open' }, 'me')).toBe('noch offen');
    expect(ourMatchText({ ...empty, status: 'locked' }, 'me')).toBe('nicht gespielt');
    expect(ourMatchText({ ...match, status: 'disputed' }, 'me')).toBe('3:1, ein Admin entscheidet');
    expect(ourMatchText({ ...match, forfeitBy: 'a' }, 'me')).toBe('Forfait, gewonnen');
  });
});

describe('duelText', () => {
  it('nennt, wer führt, das Resultat aus Sicht der führenden Person', () => {
    expect(duelText({ viewerWins: 2, viewerLosses: 1 }, 'Mika')).toBe('du führst 2:1');
    expect(duelText({ viewerWins: 1, viewerLosses: 2 }, 'Mika')).toBe('Mika führt 2:1');
    expect(duelText({ viewerWins: 1, viewerLosses: 1 }, 'Mika')).toBe('1:1');
  });
});

describe('WhatsApp-Text der Spielerkarte', () => {
  const me = { nickname: 'Pärkli' };
  const other = { nickname: 'Mika' };

  it('fragt bei offener Partie nach dem Spiel des Monats', () => {
    expect(getContextWhatsAppMessage('card_match', me, other, { month: 'Januar' })).toBe(
      'Hoi Mika, ich bin Pärkli. Wann passt dir unser Januar-Spiel?',
    );
  });

  it('nennt sonst die eigene Liga, ohne Liga den Club', () => {
    expect(getContextWhatsAppMessage('card_casual', me, other, { leagueName: 'Liga 3' })).toContain(
      'ich bin Pärkli aus Liga 3. Hast',
    );
    expect(getContextWhatsAppMessage('card_casual', me, other, { leagueName: null })).toContain('aus dem Club. Hast');
  });
});
