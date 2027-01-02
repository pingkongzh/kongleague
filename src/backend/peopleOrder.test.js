import { describe, expect, it } from 'vitest';
import { fitsLevel, withoutLeague, levelFilters, myLeague, groupByLevel, outsideTag, sortByLevel } from './peopleOrder';

const person = (nickname, sttClass, avatarUrl = null) => ({ id: nickname, nickname, sttClass, avatarUrl });
const people = [
  person('Ada', 'B12'),
  person('Ben', 'C7'),
  person('Cleo', 'C9'),
  person('Dan', 'C9', 'dan.jpg'),
  person('Eva', 'D3'),
  person('Flo', 'Hobby'),
];
const labels = (list, sttClass) => levelFilters(list, { sttClass }).map((f) => f.label);

describe('Filter der Suche', () => {
  it('alle, eigenes Niveau, dann die nächsten Niveaus', () => {
    expect(labels(people, 'C9')).toEqual(['Alle', 'Mein Niveau', 'A/B', 'D', 'Hobby']);
    expect(labels(people, 'D2')).toEqual(['Alle', 'Mein Niveau', 'C', 'Hobby', 'A/B']);
    expect(labels(people, 'B11')).toEqual(['Alle', 'Mein Niveau', 'C', 'D', 'Hobby']);
  });

  it('ohne Klassierung wie Hobby', () => {
    expect(labels(people, null)).toEqual(['Alle', 'Mein Niveau', 'D', 'C', 'A/B']);
  });

  it('immer alle Filter, leere sind markiert', () => {
    const empty = (list, sttClass) => levelFilters(list, { sttClass }).flatMap((f) => (f.empty ? [f.label] : []));
    expect(labels([], 'C9')).toEqual(['Alle', 'Mein Niveau', 'A/B', 'D', 'Hobby']);
    expect(empty(people, 'C9')).toEqual([]);
    expect(empty(people.slice(0, 4), 'D2')).toEqual(['Mein Niveau', 'Hobby']);
    expect(empty([], 'C9')).toEqual(['Mein Niveau', 'A/B', 'D', 'Hobby']);
  });
});

it('mein Niveau zuerst, darin nach Klassierung und dann nach Name', () => {
  const more = [person('Zoe', 'C10'), person('Gil', 'B13'), ...[...people].reverse()];
  const order = (sttClass) => sortByLevel(more, { sttClass }).map((p) => p.nickname);
  expect(order('C7')).toEqual(['Zoe', 'Cleo', 'Dan', 'Ben', 'Gil', 'Ada', 'Eva', 'Flo']);
  expect(order(null)).toEqual(['Flo', 'Eva', 'Zoe', 'Cleo', 'Dan', 'Ben', 'Gil', 'Ada']);
});

it('geschätzte am Schluss ihres Niveaus, auch hinter schwächeren Klassierungen', () => {
  const list = [person('Ava', '≈ C-Niveau'), person('Bo', 'D5'), person('Cem', 'C6'), person('Dea', 'C10')];
  expect(sortByLevel(list, { sttClass: 'C9' }).map((p) => p.nickname)).toEqual(['Dea', 'Cem', 'Ava', 'Bo']);
});

it('je Niveau ein Titel, leere fehlen', () => {
  const groups = groupByLevel(people.slice(0, 5), { sttClass: 'D2' });
  expect(groups.map((g) => [g.title, ...g.people.map((p) => p.nickname)])).toEqual([
    ['Mein Niveau', 'Eva'],
    ['C', 'Cleo', 'Dan', 'Ben'],
    ['A/B', 'Ada'],
  ]);
});

describe('gemischte Gruppe', () => {
  const me = { id: 'ich', sttClass: 'C9' };
  const season = { leagues: [{ playerIds: ['Ada'] }, { name: 'Liga 2', playerIds: ['ich', 'Eva', 'Flo'] }] };
  const league = myLeague(season, me);
  const names = (level) => people.filter((p) => fitsLevel(p, level, me, league)).map((p) => p.nickname);

  it('„Mein Niveau“ zeigt auch die eigene Gruppe, die anderen Filter nur ihr Niveau', () => {
    expect(names('C')).toEqual(['Ben', 'Cleo', 'Dan', 'Eva', 'Flo']);
    expect(names('D')).toEqual(['Eva']);
    expect(names('league')).toEqual(['Eva', 'Flo']);
  });
  it('meine Liga mit Nummer; „Mein Niveau“ ist nicht leer, wenn nur die Gruppe passt', () => {
    const filters = (list) => levelFilters(list, me, league).map((f) => (f.empty ? `(${f.label})` : f.label));
    expect(filters([people[4]])).toEqual(['Alle', 'Liga 2', 'Mein Niveau', '(A/B)', 'D', '(Hobby)']);
    expect(filters([people[0]])).toEqual(['Alle', '(Liga 2)', '(Mein Niveau)', 'A/B', '(D)', '(Hobby)']);
  });
  it('ohne Liga', () => expect(myLeague(season, { id: 'neu' })).toBeNull());
});

it('ohne Liga: Neue, Pausierte und Gesperrte, aber keine Ausgeschlossenen', () => {
  const season = { leagues: [{ playerIds: ['a', 'b'] }] };
  const players = [
    { id: 'a', status: 'active' },
    { id: 'b', status: 'paused' },
    { id: 'neu', status: 'active' },
    { id: 'pause', status: 'paused' },
    { id: 'gesperrt', status: 'blocked' },
    { id: 'weg', status: 'excluded' },
  ];
  expect(withoutLeague(season, players).map((p) => p.id)).toEqual(['neu', 'pause', 'gesperrt']);
});

describe('Tags ohne Liga', () => {
  const outside = new Set(['neu', 'zurück', 'pause', 'gesperrt']);
  const tag = (id, status) => outsideTag({ id, status }, outside, new Set(['neu']));
  it('Neu, Zurück oder Pausiert, in einer Liga keiner', () => {
    expect(tag('neu', 'active')).toBe('Neu');
    expect(tag('zurück', 'active')).toBe('Zurück');
    expect(tag('pause', 'paused')).toBe('Pausiert');
    expect(tag('gesperrt', 'blocked')).toBe('Pausiert');
    expect(tag('liga', 'paused')).toBeNull();
  });
});
