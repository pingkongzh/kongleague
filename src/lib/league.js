

export function computeStandings(league, matches, playersById) {
  const stats = {};
  league.playerIds.forEach((pid) => {
    stats[pid] = {
      playerId: pid,
      player: playersById[pid],
      played: 0,
      won: 0,
      lost: 0,
      setsWon: 0,
      setsLost: 0,
      points: 0,
    };
  });

  matches
    .filter((m) => m.leagueId === league.id && m.score1 !== null && m.score2 !== null)
    .forEach((m) => {
      const s1 = stats[m.player1Id];
      const s2 = stats[m.player2Id];
      if (!s1 || !s2) return;

      s1.played += 1;
      s2.played += 1;
      s1.setsWon += m.score1;
      s1.setsLost += m.score2;
      s2.setsWon += m.score2;
      s2.setsLost += m.score1;

      if (m.score1 > m.score2) {
        s1.won += 1;
        s2.lost += 1;
        s1.points += 2;
      } else {
        s2.won += 1;
        s1.lost += 1;
        s2.points += 2;
      }
    });

  return Object.values(stats).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const diffA = a.setsWon - a.setsLost;
    const diffB = b.setsWon - b.setsLost;
    if (diffB !== diffA) return diffB - diffA;
    return b.setsWon - a.setsWon;
  });
}
