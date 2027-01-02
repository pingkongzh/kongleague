import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getContextWhatsAppMessage } from '../lib/whatsapp';
import { PeoplePicker, PeopleSearch, cardWhatsApp, nextMonthPlace } from './PeopleSearch.jsx';

const people = [
  { id: 'a', nickname: 'Anouk', sttClass: 'D2' },
  { id: 'b', nickname: 'Milo', sttClass: 'C7', avatarUrl: 'milo.jpg' },
  { id: 'c', nickname: 'Juna', sttClass: 'Hobby', avatarUrl: 'juna.jpg' },
];
const me = { id: 'me', nickname: 'Kim', sttClass: 'C9' };
const noop = () => {};
const names = (html) => html.match(/>(Anouk|Milo|Juna)</g)?.map((n) => n.slice(1, -1)) ?? [];
const search = (state) =>
  renderToStaticMarkup(
    createElement(PeopleSearch, {
      me,
      nextMonth: 'Februar',
      search: {
        query: '',
        typed: false,
        hits: people,
        found: null,
        type: noop,
        pick: noop,
        leagueOf: () => null,
        outsideIds: new Set(),
        ...state,
      },
    }),
  );

describe('Leute suchen', () => {
  it('zuerst, wer mir am nächsten ist', () => {
    const html = renderToStaticMarkup(createElement(PeoplePicker, { people, me, onPick: noop }));
    expect(names(html)).toEqual(['Milo', 'Anouk', 'Juna']);
  });

  it('vor dem Tippen alle ohne mich selbst, „Alle“ steht zuerst und ist gewählt', () => {
    const html = search({ hits: [...people, me] });
    expect(names(html)).toEqual(['Milo', 'Anouk', 'Juna']);
    expect(html).not.toContain('>Kim<');
    expect([...html.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].slice(0, 2).map((m) => m[1])).toEqual([
      'Alle',
      'Mein Niveau',
    ]);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Alle</);
  });

  it('kein Filter für die eigene Liga', () => {
    const html = search({ leagueOf: () => ({ name: 'Liga 5', playerIds: ['me', 'a'] }) });
    expect(html).not.toContain('Liga 5');
  });

  it('im nächsten Monat steht, wer mitspielt, neu ist oder pausiert', () => {
    const text = (player) => {
      const { tag, place, note } = nextMonthPlace(player, { nextMonth: 'Februar', newMemberIds: new Set(['c']) });
      return [tag, `${place} ${note}`];
    };
    expect(text({ id: 'a', status: 'active' })).toEqual([null, 'Dabei im Februar']);
    expect(text({ id: 'c', status: 'active' })).toEqual(['Neu', 'Neu im Februar dabei']);
    expect(text({ id: 'b', status: 'blocked' })).toEqual(['Pausiert', 'Pausiert im Februar']);
    const found = { ...people[0], status: 'active' };
    const html = renderToStaticMarkup(
      createElement(PeopleSearch, {
        me,
        placeOf: (p) => nextMonthPlace(p, { nextMonth: 'Februar' }),
        search: { query: 'Anouk', typed: true, hits: [found], found, type: noop, pick: noop, leagueOf: () => null },
      }),
    );
    expect(html).toContain('Dabei</span> im Februar');
  });

  it('beim Tippen nur die Treffer, mit der gefundenen Person keine Gesichter mehr', () => {
    expect(names(search({ query: 'u', typed: true, hits: [people[0], people[2]] }))).toEqual(['Anouk', 'Juna']);
    expect(names(search({ query: 'Milo', typed: true, hits: [people[1]], found: people[1] }))).toEqual(['Milo']);
    expect(search({ query: 'xyz', typed: true, hits: [] })).toContain('Niemand mit diesem Namen');
  });

  it('von der gefundenen Person nur eine Vorschau, mit Knöpfen zur Player Card und zu WhatsApp', () => {
    const html = search({ typed: true, hits: [people[1]], found: people[1], leagueOf: () => ({ name: 'Liga 3' }) });
    for (const text of ['Milo', 'C7', 'Liga 3', 'WhatsApp']) expect(html).toContain(`>${text}<`);
    expect(html).toContain('>Player Card<');
    const own = search({ typed: true, hits: [me], found: me });
    expect(own).toContain('>Player Card<');
    expect(own).not.toContain('WhatsApp');
  });

  it('WhatsApp mit dem Text zu unserem Spiel, solange es offen ist', () => {
    const link = (status) =>
      cardWhatsApp({ label: 'Januar 2027', leagues: [], matches: [{ player1Id: 'b', player2Id: 'me', status }] }, me, {
        ...people[1],
        phone: '+41790000000',
      });
    const text = (kind) =>
      encodeURIComponent(getContextWhatsAppMessage(kind, me, people[1], { leagueName: undefined, month: 'Januar' }));
    expect(link('open')).toContain(text('card_match'));
    expect(link('entered')).toContain(text('card_casual'));
  });

  it('ohne Liga: Neue mit dem nächsten Monat, Pausierte und Gesperrte mit demselben Hinweis', () => {
    const found = (status) => {
      const player = { ...people[1], status };
      return search({ outsideIds: new Set(['b']), typed: true, hits: [player], found: player });
    };
    expect(found('active')).toContain('Resultate erst ab Februar');
    expect(found('paused')).toContain('Diesen Monat in keiner Liga');
    expect(found('blocked')).toBe(found('paused'));
    expect(search({ typed: true, found: people[1] })).not.toContain('Februar');
  });

  it('Übersicht mit Tag für Leute ohne Liga', () => {
    const hits = [people[1], { ...people[0], status: 'active' }, { ...people[2], status: 'blocked' }];
    const tag = (name) =>
      createElement(PeoplePicker, {
        people: hits,
        me,
        onPick: noop,
        tagOf: (p) => (p.nickname === name ? 'Neu' : null),
      });
    expect(renderToStaticMarkup(tag('Anouk')).match(/>Neu</g)).toHaveLength(1);
  });
});
