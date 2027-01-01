import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { initiallyOpenLeague } from '../lib/league';
import { LeagueGames, StandingsTab, currentMoves } from './StandingsTab.jsx';

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
const playersById = Object.fromEntries([...ids, 'x'].map((id) => [id, { id, nickname: `Nick-${id}` }]));
const leagues = [
  { id: 'l2', name: 'Liga 2', tier: 2, playerIds: ['d', 'e', 'f'] },
  { id: 'l1', name: 'Liga 1', tier: 1, playerIds: ['a', 'b', 'c'] },
  { id: 'l3', name: 'Liga 3', tier: 3, playerIds: ['g', 'h', 'i'] },
];
const match = (id, leagueId, player1Id, player2Id, score1 = null, score2 = null) => ({
  id,
  leagueId,
  player1Id,
  player2Id,
  score1,
  score2,
});
const noop = () => {};

const render = (meId, matches = [], season = {}, query = '') =>
  renderToStaticMarkup(
    createElement(StandingsTab, {
      season: { id: 's', status: 'active', leagues, matches, ...season },
      playersById,
      me: playersById[meId],
      canRecord: () => false,
      onRecord: noop,
      onSelectMember: noop,
      query,
    }),
  );
const names = (html) => [...html.matchAll(/Nick-(\w)/g)].map((m) => m[1]).join('');

describe('Tab „Ligen“', () => {
  it('offen ist die eigene Liga, ohne Liga die oberste', () => {
    expect(initiallyOpenLeague(leagues, 'e').id).toBe('l2');
    expect(initiallyOpenLeague(leagues, 'x').id).toBe('l1');
    expect(initiallyOpenLeague([], 'x')).toBeNull();
  });

  it('eigene Liga zuoberst, die anderen der Reihe nach', () => {
    const order = (html) => html.match(/Liga \d|Andere Ligen|3 Ligen/g).join(', ');
    expect(order(render('e'))).toBe('Liga 2, Andere Ligen, Liga 1, Liga 3');
    expect(order(render('g'))).toBe('Liga 3, Andere Ligen, Liga 1, Liga 2');
    expect(order(render('x'))).toBe('3 Ligen, Liga 1, Liga 2, Liga 3');
  });

  it('nur die eigene Liga ist offen, ohne eigene Liga die oberste', () => {
    expect([...names(render('e'))].sort().join('')).toBe('def');
    expect([...names(render('x'))].sort().join('')).toBe('abc');
  });

  it('Suche zeigt nur die Ligen mit einem Treffer, offen und die Person markiert', () => {
    const html = render('e', [], {}, 'nick-G');
    expect(names(html)).toBe('ghi');
    expect(html).not.toContain('Liga 2');
    expect(html.match(/outline-\[#F4ECC2\]/g)).toHaveLength(1);
    expect(html).toMatch(/outline-\[#F4ECC2\](?:(?!<\/button>).)*Nick-g/);
  });

  it('Suche in der eigenen Liga, ohne Treffer und mit leerem Feld', () => {
    expect([...names(render('e', [], {}, 'nick-d'))].sort().join('')).toBe('def');
    expect(render('e', [], {}, 'xyz')).toContain('Niemand mit diesem Namen');
    expect(render('e', [], {}, '  ')).toBe(render('e'));
  });

  it('zugeklappte Ligen zeigen die offenen Partien, nach dem Monat nicht mehr', () => {
    const matches = [match('1', 'l1', 'a', 'b', 3, 0), match('2', 'l1', 'a', 'c'), match('3', 'l3', 'g', 'h', 3, 0)];
    const html = render('e', matches);
    expect(html).toMatch(/Nick-a(?:(?!Liga).)*>1 offen</);
    expect(html).toMatch(/Nick-g(?:(?!Liga).)*>fertig</);
    expect(render('e', matches, { status: 'completed' })).not.toMatch(/>1 offen<|>fertig</);
  });

  it('Klassierung hinter dem Namen, ohne Lizenz nur der Buchstabe', () => {
    const html = renderToStaticMarkup(
      createElement(StandingsTab, {
        season: { id: 's', status: 'active', leagues: [leagues[1]], matches: [] },
        playersById: {
          a: { id: 'a', nickname: 'Nick-a', sttClass: 'B13' },
          b: { id: 'b', nickname: 'Nick-b', sttClass: 'C-Niveau' },
        },
        me: playersById.a,
        canRecord: () => false,
        onRecord: noop,
        onSelectMember: noop,
      }),
    );
    expect(html).toMatch(/Nick-a<\/span><span[^>]*>B13</);
    expect(html).toMatch(/Nick-b<\/span><span[^>]*>C</);
  });

  it('Schildchen, aus welcher Liga jemand letzten Monat kam', () => {
    const html = render('e', [], { moves: { e: 3, d: 1 } });
    expect(html).toMatch(/Nick-e(?:(?!Nick-).)*aus Liga 3/);
    expect(html).toMatch(/Nick-d(?:(?!Nick-).)*aus Liga 1/);
    expect(render('e')).not.toContain('aus Liga');
  });

  it('erklärt die Farben, sobald es welche gibt', () => {
    const played = (league, p, q) => [match('1', league, p, q, 3, 0)];
    expect(render('e')).not.toContain('steigt');
    expect(render('e', played('l2', 'd', 'e'))).toMatch(/steigt auf.*steigt ab/);
    expect(render('a', played('l1', 'a', 'b'))).not.toContain('steigt auf');
  });

  it('im Moment: ab dem ersten Resultat immer jemand für Auf- und Abstieg, nie dieselbe Person', () => {
    const row = (played, meetsRequired) => ({ played, meetsRequired });
    const league = { hasUpper: true, hasLower: true, played: 1, final: false };
    const early = [row(1, false), row(0, false), row(1, false)];
    expect(currentMoves(early, league)).toEqual({ up: 0, down: 2 });
    expect(currentMoves(early, { ...league, played: 0 })).toEqual({ up: -1, down: -1 });
    // Am Schluss zählen nur erreichte Pflichtspiele
    expect(currentMoves(early, { ...league, final: true })).toEqual({ up: -1, down: 2 });
    expect(currentMoves([row(1, false), row(1, false), row(2, true)], league)).toEqual({ up: 2, down: 1 });
    expect(currentMoves(early, { ...league, hasUpper: false })).toEqual({ up: -1, down: 2 });
    expect(currentMoves(early, { ...league, hasLower: false })).toEqual({ up: 0, down: -1 });
  });

  it('jede Zeile ist ein Knopf, der die Player Card öffnet', () => {
    const rows = render('e').match(/<button[^>]*>(?:(?!<\/button>).)*Nick-\w/g);
    expect(rows).toHaveLength(3);
    rows.forEach((row) => expect(row).not.toContain('disabled=""'));
  });

  it('Auf- und Abstieg erst nach dem ersten Resultat und nur, wo es eine Liga darüber oder darunter gibt', () => {
    const markers = (html) => (html.match(/Aufstieg|Abstieg/g) || []).join(', ');
    const all = (league, [p, q, r]) => [
      match('1', league, p, q, 3, 0),
      match('2', league, p, r, 3, 0),
      match('3', league, q, r, 3, 0),
    ];
    expect(markers(render('e'))).toBe('');
    expect(markers(render('a', all('l1', ['a', 'b', 'c'])))).toBe('Abstieg');
    expect(markers(render('e', all('l2', ['d', 'e', 'f'])))).toBe('Aufstieg, Abstieg');
    expect(markers(render('g', all('l3', ['g', 'h', 'i'])))).toBe('Aufstieg');
  });

  it('bei nur einer Liga gibt es nichts aufzuklappen', () => {
    const html = render('d', [], { leagues: [leagues[0]] });
    expect(html).toContain('Deine Liga');
    expect(html).not.toContain('Andere Ligen');
  });
});

it('„DU“ steht einmal, bei der eigenen Zeile und ohne Orange', () => {
  const html = render('b');
  expect(html.match(/>DU</g)).toHaveLength(1);
  expect(html).toMatch(/text-\[#F4ECC2\]">Nick-b<.*?>DU<.*?Nick-c/);
  expect(render('x')).not.toContain('>DU<');
});

describe('Partien einer Liga', () => {
  const games = (props) =>
    renderToStaticMarkup(
      createElement(LeagueGames, {
        open: [match('1', 'l1', 'a', 'b'), match('2', 'l1', 'a', 'c'), match('3', 'l1', 'b', 'c')],
        played: [],
        playersById,
        me: playersById.c,
        canRecord: () => true,
        onRecord: noop,
        onSelectMember: noop,
        ...props,
      }),
    );

  it('eigene offene Partien zuerst', () => expect(names(games())).toBe('acbcab'));

  it('alle Namen sind Knöpfe, ehemalige Mitglieder ohne Player Card', () => {
    expect(games().match(/<button[^>]*>Nick-/g)).toHaveLength(6);
    expect(games({ open: [match('1', 'l1', 'a', 'weg')] })).toMatch(/disabled=""[^>]*>Ehemaliges Mitglied/);
  });

  it('„Ändern“ bei gespielten Partien nur für Admins und nur, wo es erlaubt ist', () => {
    const played = { open: [], played: [match('1', 'l1', 'a', 'b', 1, 3)] };
    expect(games({ ...played, isAdmin: true })).toContain('Ändern');
    expect(games({ ...played, isAdmin: true, canRecord: () => false })).not.toContain('Ändern');
    expect(games(played)).not.toContain('Ändern');
  });
  it('Forfait ist gekennzeichnet', () => {
    const m = match('1', 'l1', 'a', 'b', 0, 3);
    expect(games({ open: [], played: [{ ...m, forfeitBy: 'a' }] })).toContain('Forfait');
    expect(games({ open: [], played: [{ ...m, forfeitBy: 'a' }] })).not.toContain(`${m.score1} : ${m.score2}`);
    expect(games({ open: [], played: [m] })).not.toContain('Forfait');
  });
});
