import { expect, it } from 'vitest';
import { toActiveLeagues } from './mapping';

it('fasst die Leute des laufenden Monats zu Ligen zusammen', () => {
  const row = (league_id, name, profile_id) => ({ league_id, profile_id, leagues: { name } });
  expect(toActiveLeagues([row('l1', 'Liga 1', 'a'), row('l2', 'Liga 2', 'b'), row('l1', 'Liga 1', 'c')])).toEqual([
    { id: 'l1', name: 'Liga 1', playerIds: ['a', 'c'] },
    { id: 'l2', name: 'Liga 2', playerIds: ['b'] },
  ]);
  expect(toActiveLeagues([])).toEqual([]);
});
