import { useEffect, useState } from 'react';
import { loadRunningMonth } from './groupPreview';

/**
 * Ligen und Partien des laufenden Monats für die eigene Aussicht, null bis sie geladen sind. Lädt mit jedem Neuladen
 * der App-Daten (players) neu. Bei einem Ladefehler bleibt der letzte Stand, sonst fehlt die Aussicht einfach.
 * Ohne seasonId wird nichts geladen.
 */
export function useRunningMonth(seasonId, players) {
  const [running, setRunning] = useState(null);
  useEffect(() => {
    if (!seasonId) return undefined;
    let current = true;
    loadRunningMonth(seasonId, players)
      .then((data) => current && setRunning({ seasonId, ...data }))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [seasonId, players]);
  return running?.seasonId === seasonId ? running : null;
}
