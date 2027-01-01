import { describe, expect, it } from 'vitest';
import { levelFilters, sortByCloseness } from './peopleOrder';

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
