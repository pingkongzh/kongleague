import { describe, expect, it } from 'vitest';
import { fitsLevel, withoutLeague, levelFilters, myGroup, outsideTag, sortByCloseness } from './peopleOrder';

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
  it('eigenes Niveau, alle, dann die nächsten Niveaus', () => {
    expect(labels(people, 'C9')).toEqual(['Mein Niveau', 'Alle', 'A/B', 'D', 'Hobby']);
    expect(labels(people, 'D2')).toEqual(['Mein Niveau', 'Alle', 'C', 'Hobby', 'A/B']);
    expect(labels(people, 'B11')).toEqual(['Mein Niveau', 'Alle', 'C', 'D', 'Hobby']);
  });

  it('ohne Klassierung wie Hobby', () => {
    expect(labels(people, null)).toEqual(['Mein Niveau', 'Alle', 'D', 'C', 'A/B']);
  });

  it('ohne andere auf meinem Niveau beginnt es mit allen, bei nur einem Niveau gibt es keine Filter', () => {
    expect(labels(people.slice(0, 4), 'D2')).toEqual(['Alle', 'C', 'A/B']);
    expect(labels(people.slice(1, 4), 'C9')).toEqual([]);
  });
});

it('ähnlichste Klassierung zuerst, bei gleicher zuerst mit Foto', () => {
  const order = (sttClass) => sortByCloseness(people, { sttClass }).map((p) => p.nickname);
  expect(order('C9').slice(0, 3)).toEqual(['Dan', 'Cleo', 'Ben']);
  expect(order(null)[0]).toBe('Flo');
});

describe('gemischte Gruppe', () => {
  const me = { id: 'ich', sttClass: 'C9' };
  const season = { leagues: [{ playerIds: ['Ada'] }, { playerIds: ['ich', 'Eva', 'Flo'] }] };
  const group = myGroup(season, me);
  const names = (level) => people.filter((p) => fitsLevel(p, level, me, group)).map((p) => p.nickname);

  it('„Mein Niveau“ zeigt auch die eigene Gruppe, die anderen Filter nur ihr Niveau', () => {
    expect(names('C')).toEqual(['Ben', 'Cleo', 'Dan', 'Eva', 'Flo']);
    expect(names('D')).toEqual(['Eva']);
    expect(names('group')).toEqual(['Eva', 'Flo']);
  });
  it('„Mein Niveau“ gibt es auch, wenn nur die Gruppe passt', () =>
    expect(levelFilters([people[4]], me, group).map((f) => f.label)).toEqual([
      'Mein Niveau',
      'Meine Liga',
      'Alle',
      'D',
    ]));
  it('alle gleich stark: nur „Alle“ und „Meine Liga“, und nichts, wenn alle in meiner Liga sind', () => {
    const same = [person('Eva', 'C9'), person('Ben', 'C7')];
    expect(levelFilters(same, me, group).map((f) => f.label)).toEqual(['Alle', 'Meine Liga']);
    expect(levelFilters(same.slice(0, 1), me, group)).toEqual([]);
  });
  it('ohne Liga ist die Gruppe leer', () => expect(myGroup(season, { id: 'neu' }).size).toBe(0));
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
  it('bei gleicher Nähe zuerst Leute in einer Liga, auch ohne Foto', () => {
    const tags = { Dan: 'Pausiert', Cleo: null };
    expect(sortByCloseness(people.slice(2, 4), { sttClass: 'C9' }, (p) => tags[p.nickname])[0].nickname).toBe('Cleo');
  });
});
