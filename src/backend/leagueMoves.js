// Wer gegenüber dem Vormonat die Liga gewechselt hat, für die kleinen Zeichen in der Tabelle.

/** Der Monat direkt vor dem gezeigten, oder null beim ersten. */
export function previousSeason(seasons, season) {
  if (!season) return null;
  return seasons.filter((s) => s.month < season.month).sort((a, b) => b.month.localeCompare(a.month))[0] || null;
}

/**
 * Auf- und Absteiger: { [profil-id]: 'up' | 'down' }. Es zählt die Liga, nicht der Grund: Auch wer nur wegen der
 * Gruppengrösse verschoben wurde, erscheint. Wer im Vormonat nicht dabei war (neu, Pause, Sperre), fehlt.
 * @param leagues       Ligen des gezeigten Monats
 * @param previousRows  Zeilen aus league_members des Vormonats, mit leagues(tier)
 */
export function leagueMoves(leagues, previousRows) {
  const before = new Map(previousRows.map((r) => [r.profile_id, r.leagues.tier]));
  const moves = {};
  leagues.forEach((league) =>
    league.playerIds.forEach((id) => {
      const tier = before.get(id);
      if (tier !== undefined && tier !== league.tier) moves[id] = league.tier < tier ? 'up' : 'down';
    }),
  );
  return moves;
}
