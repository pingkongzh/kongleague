// Vorschau der Ligen des kommenden Monats für Admins. Rechnet mit denselben Regeln und demselben
// Startwert fürs Los wie der Monatswechsel (supabase/functions/rollover), schreibt aber nie etwas.
import { leagueMonthOf, monthPhase } from '../rules/deadlines';
import { planNextMonth } from '../rules/rollover';
import { supabase } from './client';
import { errorText } from './errors';
import { toMatch } from './mapping';

/** Erste Runde der Liga. */
export const FIRST_MONTH = { year: 2027, month: 1 };

const monthKey = ({ year, month }) => `${year}-${String(month).padStart(2, '0')}-01`;

/** Monat, den die Vorschau zeigt: der Folgemonat, ohne laufenden Monat der Startmonat (frühestens die erste Runde). */
export function previewMonth(activeSeason, now = new Date()) {
  if (activeSeason) {
    const [year, month] = activeSeason.month.split('-').map(Number);
    return monthKey(month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 });
  }
  const current = monthKey(leagueMonthOf(now));
  const first = monthKey(FIRST_MONTH);
  return current > first ? current : first;
}

/** Hat der Startmonat begonnen? Vorher gäbe es sonst eine Runde für den falschen Monat. */
export const startReached = (now = new Date()) => monthKey(leagueMonthOf(now)) >= monthKey(FIRST_MONTH);

/** Letzte Liga (Stufe) je Mitglied aus den bisherigen Monaten. */
export function lastTiers(history) {
  const latest = {};
  history.forEach(({ profileId, tier, month }) => {
    if (!latest[profileId] || month > latest[profileId].month) latest[profileId] = { month, tier };
  });
  return Object.fromEntries(Object.entries(latest).map(([id, { tier }]) => [id, tier]));
}

/**
 * @param players       alle Mitglieder
 * @param activeSeason  laufender Monat oder null
 * @param running       { leagues: [{ id, playerIds }], matches, history } des laufenden Monats, siehe loadRunningMonth
 * @returns month, leagues (IDs je Liga, oberste zuerst), promoted und relegated (Sets), paused (Mitglieder),
 *          missingGames (Mitglieder ohne erfüllte Pflichtspiele) und final (Resultate stehen fest).
 *          Bis zur Resultatsperre bleiben die Leute aus missingGames eingeteilt, denn sie können noch spielen.
 */
export function groupPreview({ players, activeSeason, running = {}, now = new Date() }) {
  const { leagues = [], matches = [], history = [] } = running;
  const month = previewMonth(activeSeason, now);
  const final = Boolean(activeSeason) && monthPhase(now, activeSeason.deadlines) === 'resultsLocked';
  const tiers = lastTiers(history);
  const inSeason = new Set(leagues.flatMap((l) => l.playerIds));
  const plan = planNextMonth({
    leagues,
    matches,
    pausedIds: players.filter((p) => inSeason.has(p.id) && p.status !== 'active').map((p) => p.id),
    newPlayers: players
      .filter((p) => p.status === 'active' && !inSeason.has(p.id))
      .map((p) => ({ id: p.id, sttClass: p.sttClass, lastTier: tiers[p.id] })),
    seed: activeSeason ? activeSeason.id : month,
    assumeRequired: !final,
  });
  const missing = new Set(plan.autoPaused);
  return {
    month,
    final,
    leagues: plan.leagues,
    promoted: new Set(plan.promoted),
    relegated: new Set(plan.relegated),
    paused: players.filter((p) => ['paused', 'blocked'].includes(p.status)),
    missingGames: players.filter((p) => missing.has(p.id)),
  };
}

function unwrap({ data, error }) {
  if (error) throw new Error(errorText(error));
  return data;
}

/** Ligen, Partien und frühere Ligen der Rückkehrer zum laufenden Monat (nur lesend). */
export async function loadRunningMonth(seasonId, players) {
  const [leagues, members, matches] = (
    await Promise.all([
      supabase.from('leagues').select('id, tier').eq('season_id', seasonId).order('tier'),
      supabase.from('league_members').select('league_id, profile_id').eq('season_id', seasonId),
      supabase.from('matches').select('*').eq('season_id', seasonId),
    ])
  ).map(unwrap);
  const inSeason = new Set(members.map((m) => m.profile_id));
  const returnerIds = players.filter((p) => p.status === 'active' && !inSeason.has(p.id)).map((p) => p.id);
  const history = returnerIds.length
    ? unwrap(
        await supabase
          .from('league_members')
          .select('profile_id, leagues(tier, seasons(month))')
          .in('profile_id', returnerIds),
      )
    : [];
  return {
    leagues: leagues.map((l) => ({
      id: l.id,
      playerIds: members.filter((m) => m.league_id === l.id).map((m) => m.profile_id),
    })),
    matches: matches.map(toMatch),
    history: history.map((h) => ({ profileId: h.profile_id, tier: h.leagues.tier, month: h.leagues.seasons.month })),
  };
}
