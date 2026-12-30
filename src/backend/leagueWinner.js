import { rankLeague } from '../rules/ranking';

/**
 * Wer im Vormonat Liga 1 gewonnen hat (Profil-Id), oder null ohne gespielte Partien.
 * @param previousRows  Zeilen aus league_members des Vormonats, mit leagues(tier)
 * @param matches       Partien des Vormonats
 */
export function leagueOneWinner(previousRows, matches) {
  const ids = previousRows.filter((r) => r.leagues.tier === 1).map((r) => r.profile_id);
  const own = matches.filter((m) => ids.includes(m.player1Id) && ids.includes(m.player2Id));
  if (own.length === 0) return null;
  // Gleiche Reihenfolge wie beim Monatswechsel, auch beim Los
  const [first] = rankLeague(ids, own, { seed: own[0].leagueId });
  return first.played > 0 ? first.playerId : null;
}
