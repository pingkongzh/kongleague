import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './client';
import { toPlayer, toSeason } from './mapping';

const RELOAD_EVERY_MS = 60 * 1000;

/**
 * Lädt Mitglieder und den laufenden Liga-Monat aus der Datenbank. Lädt neu,
 * wenn das Fenster wieder in den Vordergrund kommt, und jede Minute.
 */
export function useLeagueData(userId) {
  const [state, setState] = useState({ loading: true, error: '', profiles: [], season: null });

  const reload = useCallback(async () => {
    if (!userId) return;
    const [profiles, seasons] = await Promise.all([
      supabase.from('profiles').select('*').order('display_name'),
      supabase.from('seasons').select('*').eq('status', 'active').limit(1),
    ]);
    const firstError = profiles.error || seasons.error;
    if (firstError) {
      setState((s) => ({ ...s, loading: false, error: firstError.message }));
      return;
    }

    const season = seasons.data[0] || null;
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
      season: toSeason(season, leagues, members, matches, profiles.data),
    });
  }, [userId]);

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

  return { ...state, players, playersById, me, reload };
}
