import { describe, expect, it } from 'vitest';
import { funFacts } from './funFacts';

let hour = 0;
const game = (player1Id, player2Id, score1 = 3, score2 = 1, more = {}) => ({
  id: `m${++hour}`,
  leagueId: 'l1',
  player1Id,
  player2Id,
  score1,
  score2,
  status: 'entered',
  enteredAt: score1 === null ? null : new Date(Date.UTC(2027, 0, 2, hour)).toISOString(),
  ...more,
});
const open = (a, b) => game(a, b, null, null, { status: 'open' });
const league = { id: 'l1', tier: 1, playerIds: ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva'] };
const facts = (matches, more = {}) => {
  const map = funFacts({ leagues: [league], matches, ...more }, 'Januar', (id) => id);
  return matches.map((m) => map.get(m.id) ?? null);
};

describe('Fun Facts', () => {
  it('ohne Spiele keine', () => expect(facts([open('Ada', 'Ben')])).toEqual([null]));

  it('erstes und jedes 25. Spiel, ohne Forfaits', () => {
    const many = Array.from({ length: 26 }, (_, i) => game(`x${i}`, `y${i}`));
    const list = facts([game('Ada', 'Ben', 3, 0, { forfeitBy: 'Ben' }), ...many]);
    expect(list[0]).toBeNull();
    expect(list[1]).toBe('Erstes Spiel im Januar');
    expect(list[25]).toBe('25. Spiel im Januar');
    expect(list.filter(Boolean)).toHaveLength(2);
  });

  it('3 Siege in Folge, eine Niederlage beginnt neu', () => {
    const rest = open('Ada', 'Zoe');
    const row = [game('Ada', 'Ben'), game('Ada', 'Cleo'), game('Ada', 'Dan')];
    expect(facts([...row, rest])[2]).toBe('3 Siege in Folge');
    expect(facts([row[0], { ...row[1], score1: 1, score2: 3 }, row[2], rest])).not.toContain('3 Siege in Folge');
  });

  it('dritter Krimi derselben Person', () => {
    const list = [game('Ada', 'Ben', 3, 2), game('Cleo', 'Ada', 3, 2), game('Ada', 'Dan', 2, 3), open('Ada', 'Eva')];
    expect(facts(list)[2]).toBe('3. Krimi von Ada');
  });

  it('erster Sieg nach dem Aufstieg, nicht nach einem Abstieg', () => {
    const list = [game('Dan', 'Eva'), game('Ada', 'Ben', 1, 3), game('Ada', 'Cleo'), open('Ada', 'Dan')];
    expect(facts(list, { moves: { Ada: 2 } })[2]).toBe('Erster Sieg nach dem Aufstieg');
    expect(facts(list, { moves: { Ada: 1 } })[2]).toBeNull();
  });

  it('wer und welche Liga zuerst alles gespielt hat, nicht mit einem Forfait', () => {
    const list = [game('Ben', 'Ada'), game('Cleo', 'Ada'), open('Ben', 'Cleo')];
    expect(facts(list)[1]).toBe('Ada als Erstes fertig');
    const pair = [
      game('Ben', 'Ada'),
      game('Cleo', 'Dan'),
      game('Ada', 'Cleo'),
      game('Ben', 'Dan'),
      game('Ben', 'Cleo'),
    ];
    expect(facts([...pair, open('Ben', 'Eva'), open('Cleo', 'Eva'), open('Dan', 'Eva')])[2]).toBe(
      'Ada als Erstes fertig',
    );
    expect(facts([game('Dan', 'Eva'), ...list.slice(0, 1), open('Ben', 'Cleo'), game('Ada', 'Dan')])[3]).toBe(
      'Beide als Erstes fertig',
    );
    const done = [...list.slice(0, 2), game('Ben', 'Cleo')];
    expect(facts(done)).toEqual(['Erstes Spiel im Januar', 'Ada als Erstes fertig', 'Als erste Liga fertig']);
    expect(facts([...done.slice(0, 2), { ...done[2], forfeitBy: 'Cleo' }])[2]).toBeNull();
  });
});
