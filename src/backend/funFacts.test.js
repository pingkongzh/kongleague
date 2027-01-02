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
const facts = (matches, earlier) => {
  const map = funFacts({ leagues: [league], matches }, (id) => id, earlier);
  return matches.map((m) => map.get(m.id) ?? null);
};

describe('Fun Facts', () => {
  it('ohne Spiele keine', () => expect(facts([open('Ada', 'Ben')])).toEqual([null]));

  it('Eröffnung und Halbzeit, ohne Forfaits', () => {
    const played = Array.from({ length: 4 }, (_, i) =>
      game(`x${i}`, `y${i}`, 3, 1, i === 0 ? { forfeitBy: 'y0' } : {}),
    );
    const rest = (n) => Array.from({ length: n }, (_, i) => open('Ada', `z${i}`));
    expect(facts([...played, ...rest(2)]).slice(0, 4)).toEqual([
      null,
      'Eröffnungsspiel',
      null,
      'Halbzeit in der KONGLeague',
    ]);
    expect(facts([...played, ...rest(3)])).not.toContain('Halbzeit in der KONGLeague');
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
    expect(facts(done)).toEqual(['Eröffnungsspiel', 'Ada als Erstes fertig', 'Als erste Liga fertig']);
    expect(facts([...done.slice(0, 2), { ...done[2], forfeitBy: 'Cleo' }])[2]).toBeNull();
  });

  describe('Revanche geglückt', () => {
    const rest = Array.from({ length: 9 }, (_, i) => open('Dan', `z${i}`));
    const label = (now, ...earlier) =>
      facts(
        [
          game('Dan', 'Eva', 3, 1, { enteredAt: '2027-01-01T08:00:00Z' }),
          now,
          ...rest,
          open('Ada', 'Dan'),
          open('Ben', 'Dan'),
        ],
        earlier,
      )[1];
    it('wer das letzte gemeinsame Spiel eines früheren Monats verloren hat und jetzt gewinnt', () => {
      expect(label(game('Ada', 'Ben'), game('Ben', 'Ada'))).toBe('Revanche geglückt');
      expect(label(game('Ben', 'Ada', 1, 3), game('Ada', 'Ben', 0, 3))).toBe('Revanche geglückt');
    });
    it('es zählt nur das letzte Mal, kein Forfait und niemand anderes', () => {
      expect(label(game('Ada', 'Ben'), game('Ada', 'Ben'), game('Ben', 'Ada'))).toBeNull();
      expect(label(game('Ada', 'Ben'), game('Ben', 'Ada', 3, 0, { forfeitBy: 'Ada' }))).toBeNull();
      expect(label(game('Ada', 'Ben', 3, 0, { forfeitBy: 'Ben' }), game('Ben', 'Ada'))).toBeNull();
      expect(label(game('Ada', 'Ben'), game('Cleo', 'Ada'))).toBeNull();
      expect(label(game('Ada', 'Ben'))).toBeNull();
    });
  });
});
