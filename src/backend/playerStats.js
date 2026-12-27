// Gesamtbilanz eines Spielers über alle Monate (reine Funktion, getestet).
import { rankLeague } from '../rules/ranking';

/**
 * @param {string} playerId
 * @param {string} viewerId  wer die Karte ansieht (für „Duell vs. dich“)
 * Ein Forfait zählt für beide weder als Sieg noch als Niederlage, steht aber gekennzeichnet bei den letzten Spielen.
 * @param {{ seasonId, player1Id, player2Id, score1, score2, forfeitBy, enteredAt }[]} matches  gespielte Partien
 * @param {Map<string, { month: string, label: string }>} seasonsById
 * @param {number} [recentCount]
 */
export function playerStats(playerId, viewerId, matches, seasonsById, recentCount = 10) {
  let wins = 0;
  let losses = 0;
  let duelWins = 0;
  let duelLosses = 0;
  const games = [];

  matches.forEach((m) => {
    if (m.score1 === null || m.score2 === null) return;
    const isP1 = m.player1Id === playerId;
    const isP2 = m.player2Id === playerId;
    if (!isP1 && !isP2) return;
    const won = isP1 ? m.score1 > m.score2 : m.score2 > m.score1;
    const opponentId = isP1 ? m.player2Id : m.player1Id;
    const forfeit = Boolean(m.forfeitBy);
    if (!forfeit) {
      if (won) wins += 1;
      else losses += 1;
    }
    if (!forfeit && opponentId === viewerId) {
      // aus Sicht des Betrachters
      if (won) duelLosses += 1;
      else duelWins += 1;
    }
    const season = seasonsById.get(m.seasonId);
    games.push({
      id: m.id,
      opponentId,
      won,
      forfeit,
      score: isP1 ? `${m.score1}:${m.score2}` : `${m.score2}:${m.score1}`,
      month: season?.month || '',
      seasonLabel: season?.label || '',
      enteredAt: m.enteredAt || '',
    });
  });

  games.sort((a, b) => (b.month + b.enteredAt).localeCompare(a.month + a.enteredAt));
  const total = wins + losses;
  return {
    wins,
    losses,
    total,
    winRate: total > 0 ? Math.round((wins / total) * 100) : null,
    duel: { viewerWins: duelWins, viewerLosses: duelLosses, total: duelWins + duelLosses },
    recent: games.slice(0, recentCount),
  };
}

/**
 * Stand eines Mitglieds in seiner Liga, gerechnet wie die Tabelle. Siege durch Forfait zählen nur für den Platz.
 * @param {{ id: string, playerIds: string[] }} league
 * @param matches  Partien dieser Liga
 * @returns { wins, rank, size } oder null, solange das Mitglied im Monat noch nicht gespielt hat
 */
export function monthStanding(league, matches, playerId) {
  const rows = rankLeague(league.playerIds, matches, { seed: league.id });
  const row = rows.find((r) => r.playerId === playerId);
  const forfeitWins = matches.filter(
    (m) => m.forfeitBy && m.forfeitBy !== playerId && [m.player1Id, m.player2Id].includes(playerId)
  ).length;
  return row?.played > 0 ? { wins: row.won - forfeitWins, rank: row.rank, size: rows.length } : null;
}
