import { GERMAN_MONTH_NAMES } from '../lib/constants';
import { backendConfig } from './config';

/** Öffentliche Adresse eines Profilbilds im Storage-Bucket „avatars“. */
export function avatarUrl(path) {
  return path && backendConfig ? `${backendConfig.url}/storage/v1/object/public/avatars/${path}` : null;
}

// Übersetzt die Datenbankzeilen in die Form, mit der die Liga-Ansichten
// (src/features/league) arbeiten. So bleiben diese Ansichten unverändert.

export function monthLabel(month) {
  const [year, m] = String(month).split('-').map(Number);
  return `${GERMAN_MONTH_NAMES[m - 1]} ${year}`;
}

export function toPlayer(profile) {
  return {
    id: profile.id,
    nickname: profile.display_name,
    displayName: profile.display_name,
    phone: profile.phone,
    sttClass: profile.stt_class,
    role: profile.role,
    status: profile.status,
    mustChangePin: profile.must_change_pin,
    avatarPath: profile.avatar_path,
    avatarUrl: avatarUrl(profile.avatar_path),
    createdAt: profile.created_at,
  };
}

export function toMatch(row) {
  return {
    id: row.id,
    leagueId: row.league_id,
    player1Id: row.player1_id,
    player2Id: row.player2_id,
    score1: row.score1,
    score2: row.score2,
    status: row.status,
    enteredBy: row.entered_by,
    enteredAt: row.entered_at,
    correctionUntil: row.correction_until,
    disputedBy: row.disputed_by,
    confirmedAt: row.confirmed_at ?? null,
    // Resultat, mit dem das Gegenüber nicht einverstanden war
    previousScore1: row.previous_score1 ?? null,
    previousScore2: row.previous_score2 ?? null,
    forfeitBy: row.forfeit_by ?? null,
  };
}

/** Ligen aus den Zeilen von `league_members` (mit `leagues(name)`): [{ id, name, playerIds }]. */
export function toActiveLeagues(rows) {
  const byId = new Map();
  rows.forEach((row) => {
    if (!byId.has(row.league_id)) byId.set(row.league_id, { id: row.league_id, name: row.leagues.name, playerIds: [] });
    byId.get(row.league_id).playerIds.push(row.profile_id);
  });
  return [...byId.values()];
}

export function toSeason(season, leagues, members, matches, profiles) {
  if (!season) return null;
  const label = monthLabel(season.month);
  return {
    id: season.id,
    month: season.month,
    label,
    shortLabel: `${label.slice(0, 3)} ${label.slice(-2)}`,
    status: season.status,
    createdAt: new Date(season.created_at),
    deadlines: {
      planningFrom: new Date(season.planning_from),
      rosterFreeze: new Date(season.roster_freeze_at),
      resultLock: new Date(season.result_lock_at),
    },
    leagues: leagues
      .filter((l) => l.season_id === season.id)
      .sort((a, b) => a.tier - b.tier)
      .map((l) => ({
        id: l.id,
        name: l.name,
        tier: l.tier,
        playerIds: members.filter((m) => m.league_id === l.id).map((m) => m.profile_id),
      })),
    matches: matches.filter((m) => m.season_id === season.id).map(toMatch),
    // Für die bestehenden Ansichten: wer sich für den Folgemonat abgemeldet hat
    pausedPlayerIds: profiles.filter((p) => p.status !== 'active').map((p) => p.id),
  };
}
