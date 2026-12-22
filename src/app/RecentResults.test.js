import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RecentResults, recentResults } from './RecentResults.jsx';

const match = (id, day, score1 = 3, score2 = 1) => ({
  id,
  leagueId: 'l1',
  player1Id: 'a',
  player2Id: 'b',
  score1,
  score2,
  enteredAt: day && `2027-01-${day}T12:00:00Z`,
});
const season = (matches) => ({ month: '2027-01-01', leagues: [{ id: 'l1', name: 'Liga 1' }], matches });
const render = (matches) =>
  renderToStaticMarkup(
    createElement(RecentResults, { season: season(matches), playersById: { a: { id: 'a', nickname: 'Mika' } } }),
  );

describe('Vergangene Spiele aus allen Ligen', () => {
  it('nur Partien mit Resultat, die neuste zuerst', () =>
    expect(
      recentResults(season([match('alt', '05'), match('offen', null, null, null), match('neu', '15')])).map(
        (m) => m.id,
      ),
    ).toEqual(['neu', 'alt']));
  it('zuerst fünf, der Rest über „Mehr anzeigen“', () => {
    const many = ['01', '02', '03', '04', '05', '06'].map((d) => match(d, d));
    expect(render(many).match(/3 : 1/g)).toHaveLength(5);
    expect(render(many)).toContain('Mehr anzeigen');
    expect(render(many.slice(1))).not.toContain('Mehr anzeigen');
  });
  it('noch keine Resultate', () => expect(render([])).toContain('Im Januar gibt es noch keine Resultate.'));
  it('unbekanntes Mitglied', () => expect(render([match('x', '05')])).toContain('Ehemaliges Mitglied'));
});
