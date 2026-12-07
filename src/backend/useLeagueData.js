import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './client';
import { monthLabel, toPlayer, toSeason } from './mapping';

const RELOAD_EVERY_MS = 60 * 1000;

/**
 * Lädt Mitglieder, die Liste der Monate und einen Monat mit Ligen und Partien
 * (standardmässig den laufenden). Lädt neu, wenn das Fenster wieder in den
 * Vordergrund kommt, und jede Minute.
 */
export function useLeagueData(userId) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    profiles: [],
    seasons: [],
    season: null,
    activeMemberIds: new Set(),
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
      setState((s) => ({ ...s, loading: false, error: firstError.message }));
      return;
    }

    const active = seasons.data.find((s) => s.status === 'active');
    let activeMemberIds = [];
    if (active) {
      const am = await supabase.from('league_members').select('profile_id').eq('season_id', active.id);
      if (!am.error) activeMemberIds = am.data.map((m) => m.profile_id);
    }
    const season =
      seasons.data.find((s) => s.id === selectedSeasonId) || active || seasons.data[0] || null;

    let leagues = [];
    let members = [];
    let matches = [];
    if (season) {
      const [l, m, x] = await Promise.all([
        supabase.from('leagues').select('*').eq('season_id', season.id),
        supabase.from('league_members').select('*').eq('season_id', season.id),
        supabase.from('matches').select('*').eq('season_id', season.id),
      ]);
      const error = l.error || m.error || x.error;
      if (error) {
        setState((s) => ({ ...s, loading: false, error: error.message }));
        return;
      }
      leagues = l.data;
      members = m.data;
      matches = x.data;
    }

    setState({
      loading: false,
      error: '',
      profiles: profiles.data,
      seasons: seasons.data.map((s) => ({ id: s.id, month: s.month, status: s.status, label: monthLabel(s.month) })),
      // Laufender Monat (nur Kopfdaten und Fristen), unabhängig vom angezeigten Monat
      activeSeason: active ? toSeason(active, [], [], [], profiles.data) : null,
      // Wer im laufenden Monat in einer Liga spielt (für den Status „dabei“/„offen“)
      activeMemberIds: new Set(activeMemberIds),
      season: toSeason(season, leagues, members, matches, profiles.data),
    });
  }, [userId, selectedSeasonId]);

  useEffect(() => {
    reload();
    const onFocus = () => reload();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(reload, RELOAD_EVERY_MS);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [reload]);

  const players = useMemo(() => state.profiles.map(toPlayer), [state.profiles]);
  const playersById = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p])), [players]);
  const me = playersById[userId] || null;

  return { ...state, players, playersById, me, reload, selectSeason: setSelectedSeasonId };
}
