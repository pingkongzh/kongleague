import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OpenGames } from './OpenGames.jsx';

const match = (id, player1Id, player2Id, score1 = null, score2 = null) => ({
  id,
  player1Id,
  player2Id,
  score1,
  score2,
});
const season = {
  month: '2027-01-01',
  deadlines: { resultLock: new Date('2027-01-31T22:00:00+01:00') },
  leagues: [{ id: 'l1', name: 'Liga 4', playerIds: ['a', 'b', 'c', 'd'] }],
  matches: [match('1', 'a', 'b'), match('2', 'c', 'a'), match('3', 'd', 'a', 3, 1), match('4', 'b', 'c')],
};
const person = (id, nickname) => ({ id, nickname, sttClass: 'D2', phone: '+41790000000' });
const playersById = { a: person('a', 'Mika'), b: person('b', 'Noa'), c: person('c', 'Robin'), d: person('d', 'Jona') };
const render = (props) =>
  renderToStaticMarkup(
    createElement(OpenGames, {
      season,
      me: playersById.a,
      playersById,
      describeMatch: () => ({ label: 'Offen', canRecord: true, recordLabel: 'Resultat' }),
      canArrange: true,
      showDeadline: true,
      ...props,
    }),
  );

describe('Eigene offene Spiele', () => {
  it('nur das Gegenüber der eigenen offenen Partien', () => {
    const html = render();
    expect(html).toContain('>Noa<');
    expect(html).toContain('>Robin<');
    expect(html).not.toContain('>Mika<');
    expect(html).not.toContain('>Jona<');
    expect(html.match(/>Resultat</g)).toHaveLength(2);
  });
  it('Titel mit Monat, Liga und Frist', () => {
    expect(render()).toContain('Deine Spiele im Januar');
    expect(render()).toContain('Liga 4 · bis 31. Januar, 22:00');
    expect(render({ showDeadline: false })).not.toContain('22:00');
  });
  it('nach der Resultatsperre ohne WhatsApp, mit dem Stand statt dem Knopf', () => {
    const html = render({ canArrange: false, describeMatch: () => ({ label: 'Nicht gespielt', canRecord: false }) });
    expect(html).not.toContain('WhatsApp');
    expect(html).toContain('Nicht gespielt');
  });
  it('ehemaliges Mitglied', () =>
    expect(render({ playersById: { a: playersById.a } })).toContain('Ehemaliges Mitglied'));
});
