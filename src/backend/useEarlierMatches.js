import { useEffect, useState } from 'react';
import { supabase } from './client';
import { toMatch } from './mapping';

const NONE = [];

/**
 * Gespielte Partien früherer Monate, die neusten zuerst, für „Revanche geglückt“. Im ersten Monat gibt es keine, dann wird
 * nichts geladen. Bei einem Ladefehler fehlt nur der Hinweis. Die neusten 1000 genügen, mehr liefert die Datenbank nicht
 * auf einmal. wanted: erst laden, wenn man die Resultate ansehen kann.
 */
export function useEarlierMatches(season, seasons, wanted) {
  const [loaded, setLoaded] = useState(null);
  const ids = season ? seasons.filter((s) => s.month < season.month).map((s) => s.id) : [];
  const key = ids.join();
  useEffect(() => {
    if (!wanted || !key) return undefined;
    let current = true;
    supabase
      .from('matches')
      .select('*')
      .in('season_id', key.split(','))
      .not('score1', 'is', null)
      .order('entered_at', { ascending: false })
      .limit(1000)
      .then(({ data }) => current && data && setLoaded({ key, matches: data.map(toMatch) }));
    return () => {
      current = false;
    };
  }, [key, wanted]);
  return loaded?.key === key ? loaded.matches : NONE;
}
