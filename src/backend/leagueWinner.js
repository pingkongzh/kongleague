import { POINTS_PER_WIN, isValidResult, rankLeague } from '../rules/ranking';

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

/** Wer die Liga sicher gewinnt, egal wie die offenen Partien ausgehen; null, solange es noch jemand anderes sein kann. */
function certainWinner(league, decided) {
  const rows = rankLeague(league.playerIds, decided, { seed: league.id });
  const [first, ...others] = rows;
  const games = league.playerIds.length - 1;
  if (decided.length === (league.playerIds.length * games) / 2) return first.playerId;
  const best = (r) => r.points + (games - r.won - r.lost) * POINTS_PER_WIN;
  return others.every((r) => best(r) < first.points) ? first.playerId : null;
}

/**
 * Gruppensiege, die im laufenden Monat schon feststehen: Map von der Partie, mit der es entschieden war, zur Profil-Id.
 * Uneinige Resultate gelten noch als offen.
 */
export function groupWins({ leagues, matches }) {
  const wins = new Map();
  leagues.forEach((league) => {
    if (league.playerIds.length < 2) return;
    const decided = matches
      .filter((m) => m.leagueId === league.id && m.status !== 'disputed' && isValidResult(m.score1, m.score2))
      .sort((a, b) => new Date(a.enteredAt) - new Date(b.enteredAt));
    for (let n = 1; n <= decided.length; n += 1) {
      const winner = certainWinner(league, decided.slice(0, n));
      if (winner) {
        wins.set(decided[n - 1].id, winner);
        return;
      }
    }
  });
  return wins;
}
