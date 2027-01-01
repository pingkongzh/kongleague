import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ResultsRow, ResultsTab, highlightKind, highlights, newResults, newWinner } from './ResultsTab.jsx';

const players = {
  a: { id: 'a', nickname: 'Mika', sttClass: 'D1' },
  b: { id: 'b', nickname: 'Noa', sttClass: 'D2' },
  c: { id: 'c', nickname: 'Jona', sttClass: 'C9' },
  me: { id: 'me', nickname: 'Kim', sttClass: 'D2' },
};
const me = players.me;
const match = (id, day, [player1Id, player2Id], score1 = 3, score2 = 0, status = 'entered') => ({
  id,
  leagueId: 'l1',
  player1Id,
  player2Id,
  score1,
  score2,
  status,
  enteredAt: day && `2027-01-${day}T12:00:00Z`,
});
// Mit „x“ und „y“, die nie spielen, steht kein Gruppensieg fest
const season = (matches, playerIds = ['a', 'b', 'c', 'x', 'y']) => ({
  month: '2027-01-01',
  leagues: [{ id: 'l1', name: 'Liga 3', playerIds }],
  matches,
});
const now = new Date('2027-01-15T18:00:00Z');
const render = (matches, playersById = players, playerIds = undefined) => {
  vi.useFakeTimers({ now });
  try {
    return renderToStaticMarkup(createElement(ResultsTab, { season: season(matches, playerIds), me, playersById }));
  } finally {
    vi.useRealTimers();
  }
};

// Damit niemand als ungeschlagen gilt, haben alle noch eine Partie offen
const open = ['a', 'b', 'c'].map((id) => match(`offen-${id}`, null, [id, 'me'], null, null));

describe('Neue Resultate', () => {
  const s = season([
    match('alt', '10', ['a', 'b']),
    match('neu', '14', ['a', 'c']),
    match('eigen', '14', ['me', 'b']),
    match('offen', null, ['b', 'c'], null, null),
  ]);
  const ids = (seen) => newResults(s, me, seen).map((m) => m.id);
  it('seit dem letzten Blick, ohne die eigenen', () => expect(ids('2027-01-12T00:00:00Z')).toEqual(['neu']));
  it('beim ersten Mal sind alle neu', () => expect(ids(null)).toEqual(['neu', 'alt']));
  it('nach dem Blick auf das neuste ist nichts mehr neu', () => expect(ids('2027-01-14T12:00:00Z')).toEqual([]));
});

describe('Zeile zu den Resultaten', () => {
  const row = (results) =>
    renderToStaticMarkup(
      createElement(ResultsRow, { results, season: season([...results, ...open]), playersById: players }),
    ).replace(/<[^>]*>/g, '');
  it('ohne Neues: wie viel schon gespielt ist', () => {
    expect(row([])).toBe('Resultate  Noch kein Spiel gespielt→');
    const s = season([match('x', '14', ['a', 'b']), ...open]);
    const html = renderToStaticMarkup(createElement(ResultsRow, { results: [], season: s, playersById: players }));
    expect(html).toContain(`1 von ${open.length + 1} Spielen gespielt`);
  });
  it('ohne Höhepunkt das neuste, wer gewonnen hat zuerst', () =>
    expect(row([match('x', '14', ['a', 'b'], 1, 3), match('y', '13', ['a', 'b'])])).toBe(
      'Resultate 2 neu Noa D2 schlägt Mika D1 und 1 weiteres→',
    ));
  it('mit einem Highlight nur dieses, auch wenn es nicht das letzte Resultat ist', () =>
    expect(row([match('x', '14', ['a', 'b'], 1, 3), match('y', '13', ['a', 'b'], 3, 2)])).toBe(
      'Resultate 2 neu Highlight Mika D1 schlägt Noa D2 3:2 und 1 weiteres→',
    ));
  it('eine Überraschung geht vor einem Krimi', () =>
    expect(row([match('x', '14', ['a', 'b'], 3, 2), match('y', '13', ['c', 'a'], 0, 3)])).toBe(
      'Resultate 2 neu Highlight Mika D1 schlägt Jona C9 3:0 und 1 weiteres→',
    ));
  it('Forfait: niemand „schlägt“ jemanden', () =>
    expect(row([{ ...match('x', '14', ['a', 'b'], 0, 3), forfeitBy: 'a' }])).toBe(
      'Resultate 1 neu Noa D2 – Mika D1, Forfait→',
    ));
});

describe('Höhepunkte', () => {
  const kind = (...args) => highlightKind(match('x', '14', ...args), players, season(open));
  it('3:2 ist ein Krimi, egal wer gewonnen hat', () => {
    expect(kind(['a', 'b'], 3, 2)).toBe('Krimi');
    expect(kind(['a', 'b'], 2, 3)).toBe('Krimi');
  });
  it('Sieg gegen eine deutlich höhere Klassierung ist eine Überraschung, umgekehrt nicht', () => {
    expect(kind(['a', 'c'], 3, 1)).toBe('Überraschung');
    expect(kind(['c', 'a'], 1, 3)).toBe('Überraschung');
    expect(kind(['c', 'a'], 3, 1)).toBeNull();
    expect(kind(['a', 'b'], 3, 1)).toBeNull();
  });
  it('ein Forfait ist nie ein Höhepunkt', () =>
    expect(highlightKind({ ...match('x', '14', ['a', 'c'], 3, 0), forfeitBy: 'c' }, players, season(open))).toBeNull());
  it('angefochten zählt nicht, ehemalige Mitglieder stören nicht', () => {
    expect(kind(['a', 'c'], 3, 1, 'disputed')).toBeNull();
    expect(kind(['a', 'weg'], 3, 0)).toBeNull();
  });
  describe('ungeschlagen', () => {
    const one = match('eins', '12', ['a', 'b']);
    const two = match('zwei', '14', ['c', 'a'], 1, 3);
    const kinds = (...matches) => matches.map((m) => highlightKind(m, players, season(matches)));
    it('erst das letzte Spiel zählt, wenn alle gewonnen sind', () =>
      expect(kinds(one, two)).toEqual([null, 'Ungeschlagen']));
    it('alle 3:0 heisst ohne Satzverlust', () =>
      expect(kinds(one, { ...two, score1: 0 })).toEqual([null, 'Ohne Satzverlust']));
    it('nicht mit einer offenen Partie, einer Niederlage oder einem Forfait', () => {
      expect(kinds(two, open[0])[0]).not.toBe('Ungeschlagen');
      expect(kinds({ ...one, score1: 1, score2: 3 }, two)).not.toContain('Ungeschlagen');
      expect(kinds({ ...one, forfeitBy: 'b' }, two)).not.toContain('Ungeschlagen');
      expect(kinds({ ...one, status: 'disputed' }, two)).not.toContain('Ungeschlagen');
    });
    it('in der Liste und in der Zeile: gewinnt alle Spiele', () => {
      const text = (html) => html.replace(/<[^>]*>/g, '');
      expect(text(render([one, two]))).toContain('Ungeschlagen in Liga 3Mika D1 gewinnt alle 2 Spiele');
      const row = createElement(ResultsRow, { results: [two, one], season: season([one, two]), playersById: players });
      expect(text(renderToStaticMarkup(row))).toContain('Resultate 2 neu Highlight Mika D1 gewinnt alle 2 Spiele');
    });
  });
  describe('Gruppensieg', () => {
    // Jona verliert gegen Mika, gewinnt aber die Gruppe nach Sätzen: alle haben je einen Sieg
    const trio = ['a', 'b', 'c'];
    const games = [
      match('eins', '12', ['a', 'c'], 3, 2),
      match('zwei', '13', ['c', 'b'], 3, 0),
      match('drei', '14', ['b', 'a'], 3, 1),
    ];
    const text = (html) => html.replace(/<[^>]*>/g, '');
    it('in der Liste und in der Zeile, sobald er feststeht', () => {
      expect(text(render(games, players, trio))).toContain('Gruppensieg in Liga 3Jona C9 gewinnt die Gruppe');
      expect(text(render(games.slice(0, 2), players, trio))).not.toContain('Gruppensieg');
      const row = createElement(ResultsRow, {
        results: [...games].reverse(),
        season: season(games, trio),
        playersById: players,
      });
      expect(text(renderToStaticMarkup(row))).toBe('Resultate 3 neu Highlight Jona C9 gewinnt Liga 3 und 2 weitere→');
    });
    it('wer ungeschlagen ist, erscheint nicht zweimal', () => {
      const s = season([match('eins', '12', ['a', 'b'], 3, 1), match('zwei', '14', ['a', 'c'])], trio);
      expect(highlights(s, players, { now }).map((h) => h.kind)).toEqual(['Ungeschlagen']);
    });
  });
  it('verschiedene Arten zuerst, das wichtigste zuoberst', () => {
    const s = season([
      match('krimi', '14', ['c', 'b'], 3, 2),
      match('überraschung', '13', ['a', 'c']),
      match('perfekt', '12', ['d', 'e'], 3, 1),
      match('perfekt zuerst', '11', ['d', 'f']),
    ]);
    expect(highlights(s, players, { now }).map((h) => h.kind)).toEqual(['Ungeschlagen', 'Überraschung', 'Krimi']);
  });
  it('danach die neusten, höchstens zehn; drei stehen offen da', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      ...match(`k${i}`, '14', ['a', 'b'], 3, 2),
      enteredAt: `2027-01-14T${10 + i}:00:00Z`,
    }));
    const big = ['a', 'b', 'c', ...'defghijklmnopqrstuvwxyz']; // so gross, dass kein Gruppensieg feststeht
    const s = season([...many, match('überraschung', '12', ['a', 'c']), ...open], big);
    const ids = highlights(s, players, { now }).map((h) => h.match.id);
    expect(ids).toHaveLength(10);
    expect(ids.slice(0, 4)).toEqual(['überraschung', 'k11', 'k10', 'k9']);
    const html = render(s.matches, players, big);
    expect(html).toMatch(/>Highlights<.*>Alle Resultate</);
    expect(html).toContain('7 weitere anzeigen');
    expect(html.match(/(Krimi|Überraschung) in Liga 3/g)).toHaveLength(3);
    expect(render(many.slice(0, 3).concat(open), players, big)).not.toContain('weitere anzeigen');
  });
  it('nur aus den letzten sieben Tagen, das neuste zuerst', () => {
    const s = season([
      match('zu alt', '02', ['a', 'c']),
      match('krimi alt', '11', ['a', 'b'], 3, 2),
      match('krimi neu', '13', ['b', 'a'], 3, 2),
      ...open,
    ]);
    expect(highlights(s, players, { now }).map((h) => h.match.id)).toEqual(['krimi neu', 'krimi alt']);
  });
  it('sagt immer, wer gewonnen hat, die Sätze aus dieser Sicht', () => {
    const text = (html) => html.replace(/<[^>]*>/g, '');
    expect(text(render([match('x', '14', ['c', 'a'], 1, 3), ...open]))).toContain(
      'Überraschung in Liga 3Mika D1 gewinnt gegen Jona C93 : 1',
    );
    expect(text(render([match('x', '14', ['a', 'b'], 2, 3), ...open]))).toContain(
      'Krimi in Liga 3Noa D2 gewinnt gegen Mika D13 : 2',
    );
  });
});

describe('Filter nach Niveau', () => {
  const games = [match('x', '14', ['a', 'b']), match('y', '13', ['c', 'a'], 3, 2), match('z', '12', ['c', 'x'], 3, 2)];
  it('„Alle“ zuerst und gewählt, dann mein Niveau und die nächsten, nur mit Resultaten', () => {
    const html = render([...games, ...open]);
    const filter = html.match(/aria-label="Niveau".*?<\/div>/)[0];
    expect(filter.replace(/<[^>]*>/g, ' ').match(/Alle|Mein Niveau|A\/B|C|D|Hobby/g)).toEqual([
      'Alle',
      'Mein Niveau',
      'C',
    ]);
    expect(filter).toMatch(/aria-pressed="true"[^>]*>Alle</);
  });
  it('fehlt, wenn alle gleich stark sind', () =>
    expect(render([games[0], ...open])).not.toContain('aria-label="Niveau"'));
  it('grenzt auch die Highlights ein', () => {
    const keep = (m) => m.player2Id === 'a';
    expect(highlights(season([...games, ...open]), players, { now, keep }).map((h) => h.match.id)).toEqual(['y']);
  });
});

describe('Sieg in Liga 1 im Vormonat', () => {
  const createdAt = new Date('2027-02-01T00:00:00+01:00');
  const winner = { playerId: 'c', month: '2027-01-01' };
  const february = { ...season(open), createdAt, lastWinner: winner };
  const text = (component, props) =>
    renderToStaticMarkup(createElement(component, { season: february, playersById: players, me, ...props })).replace(
      /<[^>]*>/g,
      '',
    );
  it('neu, bis man seit dem Monatswechsel die Resultate angeschaut hat', () => {
    expect(newWinner(february, null)).toBe(winner);
    expect(newWinner(february, '2027-01-31T20:00:00Z')).toBe(winner);
    expect(newWinner(february, createdAt.toISOString())).toBeNull();
    expect(newWinner(season(open), null)).toBeNull();
    expect(newWinner(null, null)).toBeNull();
  });
  it('Zeile ohne und mit neuen Resultaten', () => {
    expect(text(ResultsRow, { results: [], winner })).toBe(
      'Resultate 1 neu Highlight Jona C9 gewinnt Liga 1 im Januar→',
    );
    expect(text(ResultsRow, { results: [match('x', '14', ['a', 'b'], 1, 3)], winner })).toBe(
      'Resultate 1 neu Highlight Jona C9 gewinnt Liga 1 im Januar und 1 neues Resultat→',
    );
  });
  it('zuoberst in der Liste, auch vor dem ersten Resultat', () =>
    expect(text(ResultsTab)).toContain('Sieg in Liga 1Jona C9 gewinnt den Januar'));
});

describe('Ansicht „Resultate“', () => {
  it('vor dem ersten Resultat', () => {
    const html = render([match('offen', null, ['a', 'b'], null, null)]);
    expect(html).toContain('Noch keine Resultate');
    expect(html).toContain('0 von 1 Spielen');
  });
  it('zuerst acht, der Rest über „Mehr anzeigen“', () => {
    const many = Array.from({ length: 9 }, (_, i) => match(`m${i}`, `0${i + 1}`, ['a', 'b']));
    expect(render(many).match(/3 : 0/g)).toHaveLength(8);
    expect(render(many)).toContain('Mehr anzeigen');
    expect(render(many.slice(1))).not.toContain('Mehr anzeigen');
  });
  it('Klassierung bei beiden Namen', () => {
    const row = render([match('x', '14', ['a', 'b'])]).replace(/<[^>]*>/g, '');
    expect(row).toContain('MikaD1–NoaD2');
    const estimated = { ...players, a: { ...players.a, sttClass: '≈ D-Niveau' } };
    expect(render([match('x', '14', ['a', 'b'])], estimated)).toContain('>≈ D<');
  });
  it('unbekanntes Mitglied', () => expect(render([match('x', '14', ['a', 'weg'])])).toContain('Ehemaliges Mitglied'));
});
