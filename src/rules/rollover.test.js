import { describe, expect, it } from 'vitest';
import { balance, planNextMonth } from './rollover.js';

/**
 * Baut eine Liga, deren Tabelle genau der angegebenen Reihenfolge entspricht:
 * Jeder schlägt alle, die hinter ihm stehen, 3:0. Spieler in `skip` haben
 * gar nicht gespielt, Paare in `skipPairs` haben ihre Partie nicht gespielt.
 */
function league(id, playerIds, { skip = [], skipPairs = [] } = {}) {
  const matches = [];
  for (let i = 0; i < playerIds.length; i += 1) {
    for (let j = i + 1; j < playerIds.length; j += 1) {
      const a = playerIds[i];
      const b = playerIds[j];
      const skipped =
        skip.includes(a) ||
        skip.includes(b) ||
        skipPairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
      matches.push({ player1Id: a, player2Id: b, score1: skipped ? null : 3, score2: skipped ? null : 0 });
    }
  }
  return { league: { id, playerIds }, matches };
}

function plan(defs, extra = {}) {
  return planNextMonth({
    leagues: defs.map((d) => d.league),
    matches: defs.flatMap((d) => d.matches),
    seed: 'test',
    ...extra,
  });
}

describe('Auf- und Abstieg', () => {
  it('Erster der unteren Liga tauscht mit dem Letzten der oberen (1 gegen 1)', () => {
    const result = plan([
      league('l1', ['a1', 'a2', 'a3', 'a4']),
      league('l2', ['b1', 'b2', 'b3', 'b4']),
    ]);
    expect(result.leagues).toEqual([
      ['a1', 'a2', 'a3', 'b1'],
      ['a4', 'b2', 'b3', 'b4'],
    ]);
    expect(result.promoted).toEqual(['b1']);
    expect(result.relegated).toEqual(['a4']);
  });

  it('funktioniert an jeder Ligagrenze gleichzeitig', () => {
    const result = plan([
      league('l1', ['a1', 'a2', 'a3', 'a4']),
      league('l2', ['b1', 'b2', 'b3', 'b4']),
      league('l3', ['c1', 'c2', 'c3', 'c4']),
    ]);
    expect(result.leagues).toEqual([
      ['a1', 'a2', 'a3', 'b1'],
      ['a4', 'b2', 'b3', 'c1'],
      ['b4', 'c2', 'c3', 'c4'],
    ]);
  });

  it('wer die Pflichtspiele nicht erfüllt, steigt nicht auf; der Nächstplatzierte steigt auf', () => {
    // Liga mit 5 Spielern → 3 Pflichtspiele
    // b1: 2 Siege in 2 Spielen (4 Punkte, Erster, aber nur 2 Spiele)
    // b2: 1 Sieg in 3 Spielen (2 Punkte, Zweiter, Pflichtspiele erfüllt)
    const r = (player1Id, player2Id) => ({ player1Id, player2Id, score1: 3, score2: 1 });
    const lower = {
      league: { id: 'l2', playerIds: ['b1', 'b2', 'b3', 'b4', 'b5'] },
      matches: [r('b1', 'b3'), r('b1', 'b4'), r('b2', 'b5'), r('b3', 'b2'), r('b4', 'b2')],
    };
    const result = plan([league('l1', ['a1', 'a2', 'a3', 'a4']), lower]);
    expect(result.standings[1].map((x) => x.playerId).slice(0, 2)).toEqual(['b1', 'b2']);
    expect(result.standings[1][0].meetsRequired).toBe(false);
    expect(result.promoted).toEqual(['b2']);
    // Neue Regel: wer die Pflichtspiele nicht erreicht, ist gesperrt (b1, b3, b4, b5).
    // Liga 2 hätte dann nur noch den Absteiger a4 → zu klein, wird mit Liga 1 zusammengelegt.
    expect([...result.autoPaused].sort()).toEqual(['b1', 'b3', 'b4', 'b5']);
    expect(result.leagues).toEqual([['a1', 'a2', 'a3', 'b2', 'a4']]);
  });

  it('der Letzte der oberen Liga steigt auch ab, wenn niemand aufsteigen darf', () => {
    // In Liga 2 hat niemand die Pflichtspiele (je 1 von 2) → alle gesperrt, keiner steigt auf
    const noOneQualifies = league('l2', ['b1', 'b2', 'b3', 'b4'], {
      skipPairs: [
        ['b1', 'b3'],
        ['b1', 'b4'],
        ['b2', 'b3'],
        ['b2', 'b4'],
      ],
    });
    const result = plan([league('l1', ['a1', 'a2', 'a3', 'a4', 'a5']), noOneQualifies]);
    expect(result.promoted).toEqual([]);
    expect(result.relegated).toEqual(['a5']);
    expect(result.autoPaused).toHaveLength(4);
    // a5 steigt ab; da Liga 2 sonst leer wäre, bleiben alle fünf in einer Liga
    expect(result.leagues).toEqual([['a1', 'a2', 'a3', 'a4', 'a5']]);
  });
});

describe('Pausieren', () => {
  it('wer 0 Spiele hat, wird gesperrt und steigt nicht auf', () => {
    const result = plan([
      league('l1', ['a1', 'a2', 'a3', 'a4']),
      league('l2', ['b1', 'b2', 'b3', 'b4', 'b5'], { skip: ['b5'] }),
    ]);
    expect(result.autoPaused).toEqual(['b5']);
    expect(result.leagues.flat()).not.toContain('b5');
  });

  it('wer seine Pflichtspiele nicht erreicht, wird gesperrt (4er-Liga: 1 von 2 reicht nicht)', () => {
    const result = plan([
      league('l1', ['a1', 'a2', 'a3', 'a4'], {
        skipPairs: [
          ['a4', 'a1'],
          ['a4', 'a2'],
        ],
      }),
    ]);
    // a4 hat nur gegen a3 gespielt: 1 von 3 möglichen, Pflicht wären 2
    expect(result.autoPaused).toEqual(['a4']);
    expect(result.leagues.flat()).not.toContain('a4');
  });

  it('genau die Pflichtspiele reichen (4er-Liga: 2 von 3)', () => {
    const result = plan([
      league('l1', ['a1', 'a2', 'a3', 'a4'], { skipPairs: [['a4', 'a1']] }),
    ]);
    expect(result.autoPaused).toEqual([]);
    expect(result.leagues.flat()).toContain('a4');
  });

  it('Pflichtspiele hängen von der Ligagrösse ab: 3er 1, 5er 3', () => {
    const three = plan([league('l1', ['a1', 'a2', 'a3'], { skipPairs: [['a1', 'a3'], ['a2', 'a3']] })]);
    expect(three.autoPaused).toEqual(['a3']);
    const five = plan([
      league('l1', ['a1', 'a2', 'a3', 'a4', 'a5'], { skipPairs: [['a5', 'a1'], ['a5', 'a2']] }),
    ]);
    expect(five.autoPaused).toEqual(['a5']); // 2 von 4, Pflicht wären 3
  });

  it('wer sich abmeldet, fällt für den Folgemonat weg', () => {
    const result = plan(
      [league('l1', ['a1', 'a2', 'a3', 'a4']), league('l2', ['b1', 'b2', 'b3', 'b4'])],
      { pausedIds: ['a2'] }
    );
    expect(result.leagues.flat()).not.toContain('a2');
    expect(result.autoPaused).toEqual([]);
  });

  it('meldet sich der Letzte der oberen Liga ab, steigt der Vorletzte ab', () => {
    const result = plan(
      [league('l1', ['a1', 'a2', 'a3', 'a4', 'a5']), league('l2', ['b1', 'b2', 'b3', 'b4'])],
      { pausedIds: ['a5'] }
    );
    expect(result.relegated).toEqual(['a4']);
  });
});

describe('Neue Spieler', () => {
  const base = () => [
    league('l1', ['a1', 'a2', 'a3', 'a4']),
    league('l2', ['b1', 'b2', 'b3', 'b4']),
    league('l3', ['c1', 'c2', 'c3', 'c4']),
  ];

  it('C, B, A und Selbsteinschätzung ≈ C/≈ B kommen als Letzte in Liga 2', () => {
    const result = plan(base(), { newPlayers: [{ id: 'n1', sttClass: 'C7' }] });
    expect(result.leagues[1].at(-1)).toBe('n1');
  });

  it('Hobby, ≈ D und D1–D5 kommen als Letzte in die unterste Liga', () => {
    const result = plan(base(), { newPlayers: [{ id: 'n1', sttClass: 'D2' }] });
    expect(result.leagues[2].at(-1)).toBe('n1');
  });

  it('Liga zu voll: Überzählige rutschen tiefer, tiefste Klassierung zuerst', () => {
    const result = plan(base(), {
      newPlayers: [
        { id: 'nC6', sttClass: 'C6' },
        { id: 'nB13', sttClass: 'B13' },
      ],
    });
    // Liga 2: 4 + 2 Neue = 6 → der mit der tieferen Klassierung (C6) rutscht nach Liga 3
    expect(result.leagues[1]).toHaveLength(5);
    expect(result.leagues[1]).toContain('nB13');
    expect(result.leagues[2][0]).toBe('nC6');
  });

  it('unten entsteht eine neue Liga, wenn die unterste zu voll wird', () => {
    const newPlayers = ['n1', 'n2', 'n3'].map((id) => ({ id, sttClass: 'Hobby' }));
    const result = plan(base(), { newPlayers });
    // Liga 3: 4 + 3 = 7 → aufgeteilt in 4/3
    expect(result.leagues.map((l) => l.length)).toEqual([4, 4, 4, 3]);
  });

  it('Startmonat ohne Ligen: alle nach Klassierung von oben nach unten', () => {
    const newPlayers = ['A16+', 'D1', 'B11', 'C8', 'Hobby'].map((sttClass, i) => ({ id: `p${i}`, sttClass }));
    const result = planNextMonth({ leagues: [], matches: [], newPlayers, seed: 's' });
    expect(result.leagues).toEqual([['p0', 'p2', 'p3', 'p1', 'p4']]);
  });

  it('wer sich als Neuer gleich wieder abmeldet, wird nicht eingeteilt', () => {
    const result = plan(base(), {
      newPlayers: [{ id: 'n1', sttClass: 'C7' }],
      pausedIds: ['n1'],
    });
    expect(result.leagues.flat()).not.toContain('n1');
  });
});

describe('Rückkehr nach Pause oder Sperre (#8)', () => {
  const base = () => [
    league('l1', ['a1', 'a2', 'a3', 'a4']),
    league('l2', ['b1', 'b2', 'b3', 'b4']),
    league('l3', ['c1', 'c2', 'c3', 'c4']),
  ];

  it('startet in der letzten Liga, als Letzter (Spony: Juni Liga 1, Juli Pause, August Liga 1)', () => {
    const result = plan(base(), { newPlayers: [{ id: 'spony', sttClass: 'A16+', lastTier: 1 }] });
    expect(result.leagues[0]).toEqual(['a1', 'a2', 'a3', 'b1', 'spony']);
  });

  it('gilt auch nach unten: wer zuletzt in Liga 3 spielte, startet dort, nicht nach Level in Liga 2', () => {
    const result = plan(base(), { newPlayers: [{ id: 'r', sttClass: 'B15', lastTier: 3 }] });
    expect(result.leagues[2].at(-1)).toBe('r');
  });

  it('gibt es die Liga nicht mehr, wird nach Level eingeteilt', () => {
    const result = plan(base(), { newPlayers: [{ id: 'r', sttClass: 'C8', lastTier: 7 }] });
    expect(result.leagues[1].at(-1)).toBe('r');
  });

  it('ist die letzte Liga zu voll, rutscht der Rückkehrer eine Liga tiefer', () => {
    const full = [league('l1', ['a1', 'a2', 'a3', 'a4', 'a5']), league('l2', ['b1', 'b2', 'b3', 'b4'])];
    // Liga 1 nach dem Wechsel: a1–a4 + Aufsteiger b1 = 5 → Rückkehrer wäre der 6.
    const result = plan(full, { newPlayers: [{ id: 'r', sttClass: 'A16+', lastTier: 1 }] });
    expect(result.leagues[0]).toHaveLength(5);
    expect(result.leagues[0]).not.toContain('r');
    expect(result.leagues[1][0]).toBe('r');
  });
});

describe('Ausgleich', () => {
  it('fällt eine Liga unter 3, rückt der Nächstplatzierte der Liga darunter nach', () => {
    const result = plan(
      [league('l1', ['a1', 'a2', 'a3', 'a4']), league('l2', ['b1', 'b2', 'b3', 'b4', 'b5'])],
      { pausedIds: ['a1', 'a2'] }
    );
    // Liga 1: a3, b1 (Aufsteiger); a4 steigt ab → nur 2 → b2 rückt nach
    expect(result.leagues[0]).toEqual(['a3', 'b1', 'b2']);
    expect(result.leagues[1]).toEqual(['a4', 'b3', 'b4', 'b5']);
  });

  it('ein frisch Abgestiegener rückt nicht gleich wieder nach', () => {
    expect(balance([['x', 'y'], ['down', 'b2', 'b3', 'b4']], new Set(['down']))).toEqual([
      ['x', 'y', 'b2'],
      ['down', 'b3', 'b4'],
    ]);
  });

  it('Liga 1 wird nicht über 3 hinaus aufgefüllt, nur über Aufstieg', () => {
    const result = plan(
      [league('l1', ['a1', 'a2', 'a3', 'a4']), league('l2', ['b1', 'b2', 'b3', 'b4'])],
      { pausedIds: ['a1'] }
    );
    expect(result.leagues[0]).toEqual(['a2', 'a3', 'b1']);
  });

  it('eine zu kleine unterste Liga wird mit der darüber zusammengelegt oder neu verteilt', () => {
    expect(balance([['a', 'b', 'c', 'd'], ['e', 'f', 'g'], ['h']])).toEqual([
      ['a', 'b', 'c', 'd'],
      ['e', 'f', 'g', 'h'],
    ]);
    expect(balance([['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'h', 'i'], ['j', 'k']])).toEqual([
      ['a', 'b', 'c', 'd'],
      ['e', 'f', 'g', 'h'],
      ['i', 'j', 'k'],
    ]);
  });

  it('unter 3 Spielern insgesamt gibt es keine Liga, niemand wird deswegen pausiert', () => {
    const result = plan([league('l1', ['a1', 'a2', 'a3'], { skip: ['a3'] })], { pausedIds: ['a2'] });
    // a1 bleibt als Einziger übrig: keine Ein-Personen-Liga
    expect(result.leagues).toEqual([]);
    expect(result.autoPaused).toEqual(['a3']);
  });

  it('ein Monat ohne Liga: die Angemeldeten starten im Folgemonat nach Klassierung', () => {
    const newPlayers = ['A16+', 'D1', 'C8'].map((sttClass, i) => ({ id: `p${i}`, sttClass }));
    expect(planNextMonth({ leagues: [], matches: [], newPlayers: newPlayers.slice(0, 2) }).leagues).toEqual([]);
    expect(planNextMonth({ leagues: [], matches: [], newPlayers }).leagues).toEqual([['p0', 'p2', 'p1']]);
  });

  it('leere Ligen fallen weg', () => {
    expect(balance([['a', 'b', 'c'], [], ['d', 'e', 'f']])).toEqual([
      ['a', 'b', 'c'],
      ['d', 'e', 'f'],
    ]);
  });

  it('hält für viele Zufallsfälle immer 3–5 Spieler pro Liga ein', () => {
    let seed = 7;
    const rnd = (n) => {
      seed = (seed * 16807) % 2147483647;
      return seed % n;
    };
    for (let run = 0; run < 300; run += 1) {
      const leagueCount = 1 + rnd(5);
      const defs = [];
      let counter = 0;
      for (let l = 0; l < leagueCount; l += 1) {
        const size = 3 + rnd(3);
        const ids = Array.from({ length: size }, () => `p${(counter += 1)}`);
        defs.push(league(`l${l}`, ids, { skip: rnd(4) === 0 ? [ids[size - 1]] : [] }));
      }
      const all = defs.flatMap((d) => d.league.playerIds);
      const pausedIds = all.filter(() => rnd(8) === 0);
      const newPlayers = Array.from({ length: rnd(6) }, (_, i) => ({
        id: `new${run}-${i}`,
        sttClass: ['Hobby', 'D3', 'C8', 'B12', 'A16+'][rnd(5)],
      }));
      const result = plan(defs, { pausedIds, newPlayers });
      const placed = result.leagues.flat();

      expect(new Set(placed).size).toBe(placed.length); // niemand doppelt
      const expected = all.length - new Set([...pausedIds, ...result.autoPaused]).size + newPlayers.length -
        newPlayers.filter((p) => pausedIds.includes(p.id)).length;
      expect(placed).toHaveLength(expected >= 3 ? expected : 0); // niemand verloren
      if (placed.length >= 3) {
        result.leagues.forEach((l) => {
          expect(l.length).toBeGreaterThanOrEqual(3);
          expect(l.length).toBeLessThanOrEqual(5);
        });
      }
    }
  });
});
