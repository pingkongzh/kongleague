import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { initiallyOpenLeague } from '../../lib/league';
import { LeagueStandingsTab } from './LeagueStandingsTab.jsx';

const player = (id) => ({ id, nickname: `Nick-${id}`, phone: '+41790000000' });
const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
const playersById = Object.fromEntries([...ids, 'x'].map((id) => [id, player(id)]));
const leagues = [
  { id: 'l2', name: 'Liga 2', tier: 2, playerIds: ['d', 'e', 'f'] },
  { id: 'l1', name: 'Liga 1', tier: 1, playerIds: ['a', 'b', 'c'] },
];
const match = { id: 'm1', leagueId: 'l1', player1Id: 'a', player2Id: 'b', score1: 1, score2: 3 };

const render = (meId, { matches = [], ...props } = {}) =>
  renderToStaticMarkup(
    createElement(LeagueStandingsTab, {
      season: { id: 's', status: 'active', leagues, matches },
      playersById,
      currentUser: playersById[meId],
      collapsibleMatches: true,
      collapsibleLeagues: true,
      showWhatsApp: false,
      ...props,
    }),
  );
const shown = (html) => ids.filter((id) => html.includes(`Nick-${id}`)).join('');

describe('Tabelle: nur die eigene Liga offen', () => {
  it('startet mit der eigenen Liga, ohne Liga mit der obersten', () => {
    expect(initiallyOpenLeague(leagues, 'e').id).toBe('l2');
    expect(initiallyOpenLeague(leagues, 'x').id).toBe('l1');
    expect(initiallyOpenLeague([], 'x')).toBeNull();
  });
  it('zugeklappte Liga zeigt vor dem ersten Resultat nur den Namen', () => {
    const html = render('e');
    expect(html).toContain('Liga 1');
    expect(shown(html)).toBe('def');
  });
  it('zugeklappte Liga zeigt nach dem ersten Resultat, wer führt', () => {
    expect(shown(render('e', { matches: [match] }))).toBe('bdef');
  });
  it('ohne WhatsApp in den Zeilen; ohne die neuen Props bleibt alles wie bisher', () => {
    expect(render('e')).not.toContain('per WhatsApp anschreiben');
    const old = render('e', { collapsibleLeagues: undefined, showWhatsApp: undefined });
    expect(shown(old)).toBe('abcdef');
    expect(old).toContain('per WhatsApp anschreiben');
  });
});

describe('Tabelle: Resultat ändern', () => {
  it('„Ändern“ bei gespielten Partien nur für Admins und nur, wo es erlaubt ist', () => {
    const open = { matches: [match], collapsibleMatches: false };
    expect(render('a', { ...open, canEditPlayed: true, canRecordMatch: () => true })).toContain('Ändern');
    expect(render('a', { ...open, canEditPlayed: true, canRecordMatch: () => false })).not.toContain('Ändern');
    expect(render('a', { ...open, canRecordMatch: () => true })).not.toContain('Ändern');
  });
});
