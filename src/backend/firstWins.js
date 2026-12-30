import { supabase } from './client';
import { FIRST_MONTH } from './groupPreview';

const WEEK = 7 * 86_400_000;
const MAX_ROWS = 1000; // so viele Zeilen liefert die Datenbank höchstens auf einmal
const wonBefore = new Set(); // wer sicher schon früher gewonnen hat, wird nicht nochmals gefragt

/** Wer eine Partie gewonnen hat; null ohne Resultat, bei einem Forfait oder solange man uneinig ist. */
export function realWinner(m) {
  if (m.score1 === null || m.score2 === null || m.status === 'disputed' || m.forfeitBy) return null;
  return m.score1 > m.score2 ? m.player1Id : m.player2Id;
}

/** Der erste Sieg jeder Person in diesem Monat, soweit er höchstens eine Woche alt ist: { Person: Partie }. */
export function monthFirstWins(season, now = new Date()) {
  const first = {};
  for (const m of season.matches) {
    const id = realWinner(m);
    if (id && (!first[id] || new Date(m.enteredAt) < new Date(first[id].enteredAt))) first[id] = m;
  }
  return Object.fromEntries(Object.entries(first).filter(([, m]) => now - new Date(m.enteredAt) < WEEK));
}

/**
 * Partien, die der allererste Sieg der Person in der Liga sind (Ids). Im ersten Monat der Liga leer, denn dort wäre
 * fast jeder Sieg ein erster. Bei einem Ladefehler gibt es ebenfalls keine.
 */
export async function loadFirstWinIds(season) {
  const [year, month] = season.month.split('-').map(Number);
  if (year === FIRST_MONTH.year && month === FIRST_MONTH.month) return new Set();
  const wins = monthFirstWins(season);
  const ids = Object.keys(wins).filter((id) => !wonBefore.has(id));
  if (ids.length === 0) return new Set();
  // Wer gewinnt, hat immer drei Sätze
  const list = `(${ids.join(',')})`;
  const { data, error } = await supabase
    .from('matches')
    .select('player1_id, player2_id, score1')
    .neq('season_id', season.id)
    .is('forfeit_by', null)
    .or(`and(score1.eq.3,player1_id.in.${list}),and(score2.eq.3,player2_id.in.${list})`)
    .limit(MAX_ROWS);
  if (error) return new Set();
  data.forEach((m) => wonBefore.add(m.score1 === 3 ? m.player1_id : m.player2_id));
  if (data.length === MAX_ROWS) return new Set(); // unvollständig; beim nächsten Laden sind es weniger
  return new Set(ids.filter((id) => !wonBefore.has(id)).map((id) => wins[id].id));
}
