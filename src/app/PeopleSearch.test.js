import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FindPeopleBanner, PeoplePicker, PeopleSearch } from './PeopleSearch.jsx';

const people = [
  { id: 'a', nickname: 'Anouk', sttClass: 'D2' },
  { id: 'b', nickname: 'Milo', sttClass: 'C7', avatarUrl: 'milo.jpg' },
  { id: 'c', nickname: 'Juna', sttClass: 'Hobby', avatarUrl: 'juna.jpg' },
];
const noop = () => {};
const names = (html) => html.match(/>(Anouk|Milo|Juna)</g)?.map((n) => n.slice(1, -1)) ?? [];
const search = (state) =>
  renderToStaticMarkup(
    createElement(PeopleSearch, {
      search: { query: '', typed: false, hits: people, found: null, type: noop, pick: noop, ...state },
    }),
  );

describe('Leute suchen', () => {
  it('Banner in „Meine Spiele“ mit Gesichtern aus den anderen Ligen, sonst keines', () => {
    const playersById = Object.fromEntries(people.map((p) => [p.id, p]));
    const row = (leagues) =>
      renderToStaticMarkup(
        createElement(FindPeopleBanner, { season: { leagues }, playersById, me: people[0], onOpen: noop }),
      );
    const own = { id: 'l1', playerIds: ['a', 'b'] };
    const html = row([own, { id: 'l2', playerIds: ['c'] }]);
    expect(html).toContain('Leute finden');
    expect(html).toContain('juna.jpg');
    expect(html).not.toContain('milo.jpg');
    expect(row([own])).toBe('');
  });

  it('zuerst die Leute mit Foto, nach Name', () => {
    const html = renderToStaticMarkup(createElement(PeoplePicker, { people, onPick: noop }));
    expect(names(html)).toEqual(['Juna', 'Milo', 'Anouk']);
  });

  it('vor dem Tippen alle Gesichter, mit Auswahl der Klassierung', () => {
    const html = search({});
    expect(names(html)).toHaveLength(3);
    expect(html).toContain('>Alle<');
    expect(html).not.toContain('>A/B<'); // hat hier niemand
  });

  it('beim Tippen nur die Treffer, mit der gefundenen Person keine Gesichter mehr', () => {
    expect(names(search({ query: 'u', typed: true, hits: [people[0], people[2]] }))).toEqual(['Juna', 'Anouk']);
    expect(names(search({ query: 'Milo', typed: true, hits: [people[1]], found: people[1] }))).toEqual([]);
    expect(search({ query: 'xyz', typed: true, hits: [] })).toContain('Niemand mit diesem Namen');
  });
});
