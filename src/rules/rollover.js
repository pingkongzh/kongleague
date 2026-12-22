import { rankLeague } from './ranking.js';
import {
  MAX_LEAGUE_SIZE,
  MIN_LEAGUE_SIZE,
  entryTier,
  initialLeagues,
  leagueSizes,
  sortByStt,
} from './placement.js';

/**
 * Plant die Ligen des Folgemonats. Reine Funktion ohne Seiteneffekte, damit sie
 * in der App, in Tests und später im Monatswechsel-Job auf dem Server läuft.
 *
 * Ablauf:
 * 1. Tabelle jeder Liga berechnen.
 * 2. Wer pausieren will oder seine Pflichtspiele (mögliche Spiele − 1) nicht
 *    erreicht hat, fällt für den Folgemonat weg (gesperrt).
 * 3. An jeder Ligagrenze: Der Erste der unteren Liga mit erfüllten Pflichtspielen
 *    steigt auf. Der Letzte der oberen Liga steigt immer ab.
 * 4. Neue Spieler nach Klassierung als Letzte ihrer Ziel-Liga einordnen;
 *    Rückkehrer nach Pause oder Sperre in ihre letzte Liga, sonst nach Level.
 * 5. Ausgleich von oben nach unten: unter 3 → der Nächstplatzierte der Liga
 *    darunter rückt nach; über 5 → die Letzten rutschen eine Liga tiefer.
 *    Unten entsteht bei Bedarf eine neue Liga, leere Ligen fallen weg.
 *    Sind insgesamt weniger als 3 Spieler übrig, gibt es keine Liga.
 *
 * @param {object} input
 * @param {{ id: string, playerIds: string[] }[]} input.leagues  Ligen des
 *        laufenden Monats, oberste zuerst
 * @param {object[]} input.matches  alle Partien des laufenden Monats
 * @param {string[]} [input.pausedIds]  wer sich für den Folgemonat abgemeldet hat
 * @param {{ id: string, sttClass?: string, lastTier?: number }[]} [input.newPlayers]
 *        Neueinsteiger und Rückkehrer; lastTier = Liga, in der ein Rückkehrer
 *        zuletzt gespielt hat (1 = oberste)
 * @param {string} [input.seed]  Startwert fürs Los, z. B. die Saison-ID
 * @param {boolean} [input.assumeRequired]  nur für die Vorschau im laufenden Monat: Wer
 *        seine Pflichtspiele noch nicht hat, steht in autoPaused, bleibt aber eingeteilt
 * @returns {{
 *   leagues: string[][],
 *   standings: object[][],
 *   promoted: string[],
 *   relegated: string[],
 *   autoPaused: string[],
 * }}
 */
export function planNextMonth({ leagues, matches, pausedIds = [], newPlayers = [], seed = '', assumeRequired = false }) {
  const paused = new Set(pausedIds);
  const newcomers = newPlayers.filter((p) => !paused.has(p.id));

  // Startmonat (oder Monat ohne Liga): alle nach Klassierung verteilen
  if (leagues.length === 0) {
    return {
      leagues: newcomers.length >= MIN_LEAGUE_SIZE ? initialLeagues(newcomers, seed) : [],
      standings: [],
      promoted: [],
      relegated: [],
      autoPaused: [],
    };
  }

  // 1. Tabellen
  const standings = leagues.map((l) => rankLeague(l.playerIds, matches, { seed: l.id }));

  // 2. Wer weitermacht
  const autoPaused = [];
  const continuing = standings.map((rows) =>
    rows
      .filter((r) => {
        if (paused.has(r.playerId)) return false;
        // Pflichtspiele (mögliche Spiele − 1) nicht erreicht → für den Folgemonat gesperrt
        if (!r.meetsRequired) {
          autoPaused.push(r.playerId);
          return assumeRequired;
        }
        return true;
      })
      .map((r) => r.playerId)
  );

  // 3. Auf- und Abstieg, alle Grenzen gleichzeitig auf Basis der Endtabellen
  const promoted = [];
  const relegated = [];
  const promotedFrom = new Map(); // Liga-Index → aufsteigender Spieler
  for (let i = 1; i < leagues.length; i += 1) {
    const stillIn = new Set(continuing[i]);
    const up = standings[i].find((r) => stillIn.has(r.playerId) && (r.meetsRequired || assumeRequired));
    if (up) promotedFrom.set(i, up.playerId);
  }
  const relegatedFrom = new Map();
  for (let i = 0; i < leagues.length - 1; i += 1) {
    const candidates = continuing[i].filter((id) => id !== promotedFrom.get(i));
    if (candidates.length > 0) relegatedFrom.set(i, candidates[candidates.length - 1]);
  }

  const rosters = continuing.map((ids, i) => {
    const up = promotedFrom.get(i);
    const down = relegatedFrom.get(i);
    return ids.filter((id) => id !== up && id !== down);
  });
  promotedFrom.forEach((id, i) => {
    rosters[i - 1].push(id); // als Letzter der oberen Liga
    promoted.push(id);
  });
  relegatedFrom.forEach((id, i) => {
    rosters[i + 1].unshift(id); // als Erster der unteren Liga
    relegated.push(id);
  });

  // 4. Neue Spieler und Rückkehrer als Letzte ihrer Ziel-Liga, schwächste
  //    Klassierung zuletzt. Rückkehrer nach Pause oder Sperre starten in ihrer
  //    letzten Liga (lastTier), sofern es sie noch gibt; sonst nach Level.
  const alreadyIn = new Set(rosters.flat());
  sortByStt(
    newcomers.filter((p) => !alreadyIn.has(p.id)),
    seed
  ).forEach((p) => {
    rosters[targetTier(p, rosters.length) - 1].push(p.id);
  });

  // 5. Ausgleich. Unter 3 Spielern insgesamt gibt es keine Liga; wer angemeldet
  //    ist, bleibt angemeldet und wird im nächsten Monat eingeteilt.
  const justRelegated = new Set(relegated);
  const balanced = balance(rosters, justRelegated);
  return {
    leagues: balanced.flat().length >= MIN_LEAGUE_SIZE ? balanced : [],
    standings,
    promoted,
    relegated,
    autoPaused,
  };
}

/** Ziel-Liga: letzte Liga eines Rückkehrers, wenn es sie noch gibt; sonst nach Level. */
export function targetTier(player, leagueCount) {
  if (Number.isInteger(player.lastTier) && player.lastTier >= 1 && player.lastTier <= leagueCount) {
    return player.lastTier;
  }
  return entryTier(player.sttClass, leagueCount);
}

/**
 * Bringt alle Ligen auf 3–5 Spieler, von oben nach unten.
 * @param {string[][]} rosters  oberste Liga zuerst, je in Rangfolge
 * @param {Set<string>} justRelegated  frisch Abgestiegene rücken nicht gleich wieder nach
 */
export function balance(rosters, justRelegated = new Set()) {
  const result = rosters.map((r) => [...r]).filter((r) => r.length > 0);

  for (let i = 0; i < result.length; i += 1) {
    // Zu klein: der Nächstplatzierte der Liga darunter rückt nach
    while (result[i].length < MIN_LEAGUE_SIZE) {
      const below = result.slice(i + 1).find((r) => r.length > 0);
      if (!below) break;
      const idx = below.findIndex((id) => !justRelegated.has(id));
      result[i].push(below.splice(idx === -1 ? 0 : idx, 1)[0]);
    }
    // Zu gross: die Letzten rutschen eine Liga tiefer, unten entsteht bei Bedarf eine neue
    if (result[i].length > MAX_LEAGUE_SIZE) {
      const extra = result[i].splice(MAX_LEAGUE_SIZE);
      if (i + 1 < result.length) {
        result[i + 1].unshift(...extra);
      } else {
        // Unterste Liga: in Ligen nach Zielgrösse aufteilen
        const all = [...result[i], ...extra];
        result.splice(i, 1);
        let start = 0;
        leagueSizes(all.length).forEach((size) => {
          result.push(all.slice(start, start + size));
          start += size;
        });
      }
    }
  }

  const nonEmpty = result.filter((r) => r.length > 0);

  // Unterste Liga zu klein: mit der Liga darüber neu aufteilen
  if (nonEmpty.length >= 2 && nonEmpty[nonEmpty.length - 1].length < MIN_LEAGUE_SIZE) {
    const merged = [...nonEmpty[nonEmpty.length - 2], ...nonEmpty[nonEmpty.length - 1]];
    nonEmpty.splice(nonEmpty.length - 2, 2);
    let start = 0;
    leagueSizes(merged.length).forEach((size) => {
      nonEmpty.push(merged.slice(start, start + size));
      start += size;
    });
  }

  return nonEmpty;
}
