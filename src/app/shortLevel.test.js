import { expect, it } from 'vitest';
import { shortLevel } from './shortLevel';

it.each([
  ['≈ B-Niveau', '≈ B'],
  ['≈ C-Niveau', '≈ C'],
  ['≈ D-Niveau', '≈ D'],
  ['C8', 'C8'],
  ['Hobby', 'Hobby'],
  [undefined, undefined],
])('%s wird als %s gezeigt', (value, text) => expect(shortLevel(value)).toBe(text));
