import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './client';
import { errorText, isConnectionError } from './errors';
import { leagueMoves, previousSeason } from './leagueMoves';
import { leagueOneWinner } from './leagueWinner';
import { monthLabel, toActiveLeagues, toMatch, toPlayer, toSeason } from './mapping';
import { possibleNewcomers } from './nextMonthPreview';

const RELOAD_EVERY_MS = 60 * 1000;
const WINNER_SHOWN_MS = 7 * 86_400_000; // so lange nach dem Monatswechsel steht, wer Liga 1 gewonnen hat

/**
 * Wer noch nie in einer Liga war. Wer nach einer Pause zurückkommt, ist nicht neu, wer von Anfang an
 * pausiert hat und zum ersten Mal mitspielt, schon. Bei einem Ladefehler gilt niemand als neu.
 */
async function loadNewMemberIds(profiles, activeMemberIds, userId) {
  const ids = possibleNewcomers(profiles, activeMemberIds, userId);
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('league_members').select('profile_id').in('profile_id', ids);
  if (error) return [];
  const played = new Set(data.map((m) => m.profile_id));
  return ids.filter((id) => !played.has(id));
}

const failed = (error) => ({ loading: false, error: errorText(error), offline: isConnectionError(error) });

/**
 * Lädt Mitglieder, die Liste der Monate und einen Monat mit Ligen und Partien
 * (standardmässig den laufenden). Lädt neu, wenn das Fenster wieder in den
 * Vordergrund kommt, wenn die Verbindung zurück ist, und jede Minute.
 */
export function useLeagueData(userId) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    offline: false,
    profiles: [],
    seasons: [],
    season: null,
    activeMemberIds: new Set(),
    newMemberIds: new Set(),
    activeLeagues: [],
    disputedMatches: [],
  });
  // null = laufender Monat (oder der neueste, falls keiner läuft)
  const [selectedSeasonId, setSelectedSeasonId] = useState(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    const [profiles, seasons] = await Promise.all([
      supabase.from('profiles').select('*').order('display_name'),
      supabase.from('seasons').select('*').order('month', { ascending: false }),
    ]);
    const firstError = profiles.error || seasons.error;
    if (firstError) {
      setState((s) => ({ ...s, ...failed(firstError) }));
      return;
    }

    const active = seasons.data.find((s) => s.status === 'active');
    // Offene Anfechtungen aus allen Monaten (auch nach dem Monatswechsel noch zu entscheiden)
    const disputedRes = await supabase.from('matches').select('*').eq('status', 'disputed');
    const seasonLabelById = Object.fromEntries(seasons.data.map((x) => [x.id, monthLabel(x.month)]));
    const disputedMatches = (disputedRes.data || []).map((m) => ({
      ...toMatch(m),
      seasonId: m.season_id,
      seasonLabel: seasonLabelById[m.season_id] || '',
      seasonActive: m.season_id === active?.id,
    }));

    let activeMemberIds = [];
    let newMemberIds = [];
    let activeLeagues = [];
    if (active) {
      const am = await supabase
        .from('league_members')
        .select('league_id, profile_id, leagues(name)')
        .eq('season_id', active.id);
      if (!am.error) {
        activeMemberIds = am.data.map((m) => m.profile_id);
        activeLeagues = toActiveLeagues(am.data);
        newMemberIds = await loadNewMemberIds(profiles.data, activeMemberIds, userId);
      }
    }
    const season = seasons.data.find((s) => s.id === selectedSeasonId) || active || seasons.data[0] || null;

    let leagues = [];
    let members = [];
    let matches = [];
    let previousMembers = [];
    let lastWinner = null;
    if (season) {
      const previous = previousSeason(seasons.data, season);
      const showWinner = previous && season === active && Date.now() - new Date(season.created_at) < WINNER_SHOWN_MS;
      const [l, m, x, p, px] = await Promise.all([
        supabase.from('leagues').select('*').eq('season_id', season.id),
        supabase.from('league_members').select('*').eq('season_id', season.id),
        supabase.from('matches').select('*').eq('season_id', season.id),
        previous && supabase.from('league_members').select('profile_id, leagues(tier)').eq('season_id', previous.id),
        showWinner && supabase.from('matches').select('*').eq('season_id', previous.id),
      ]);
      const error = l.error || m.error || x.error;
      if (error) {
        setState((s) => ({ ...s, ...failed(error) }));
        return;
      }
      leagues = l.data;
      members = m.data;
      matches = x.data;
      // Bei einem Ladefehler fehlen nur die Zeichen für Auf- und Absteiger und der Sieg in Liga 1
      previousMembers = p?.data || [];
      const winnerId = leagueOneWinner(previousMembers, (px?.data || []).map(toMatch));
      lastWinner = winnerId && { playerId: winnerId, month: previous.month };
    }
    const shown = toSeason(season, leagues, members, matches, profiles.data);

    setState({
      loading: false,
      error: '',
      offline: false,
      profiles: profiles.data,
      seasons: seasons.data.map((s) => ({ id: s.id, month: s.month, status: s.status, label: monthLabel(s.month) })),
      // Laufender Monat (nur Kopfdaten und Fristen), unabhängig vom angezeigten Monat
      activeSeason: active ? toSeason(active, [], [], [], profiles.data) : null,
      // Wer im laufenden Monat in einer Liga spielt (für den Status „dabei“/„neu“)
      activeMemberIds: new Set(activeMemberIds),
      // Wer noch nie in einer Liga war (für „Neu“ in der Monatsvorschau); vor dem ersten Monat leer
      newMemberIds: new Set(newMemberIds),
      // Ligen des laufenden Monats mit ihren Leuten (für Player Card und Profil)
      activeLeagues,
      disputedMatches,
      season: shown && { ...shown, lastWinner, moves: leagueMoves(shown.leagues, previousMembers) },
    });
  }, [userId, selectedSeasonId]);

  useEffect(() => {
    reload();
    const onFocus = () => reload();
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    const timer = setInterval(reload, RELOAD_EVERY_MS);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      clearInterval(timer);
    };
  }, [reload]);

  const players = useMemo(() => state.profiles.map(toPlayer), [state.profiles]);
  const playersById = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p])), [players]);
  const me = playersById[userId] || null;

  return { ...state, players, playersById, me, reload, selectSeason: setSelectedSeasonId };
}
