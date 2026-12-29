// Stand der Benachrichtigungen auf diesem Gerät, für den Schalter im Profil und den Hinweis in „Meine Spiele“.

import { useCallback, useEffect, useState } from 'react';
import { backendConfig } from '../backend/config';
import { hasPush, isPushOn, pushSupport, registerWorker, turnPushOff, turnPushOn } from '../backend/push';
import { currentInstallGuide, isStandalone, mayShowHint, readHint, dismissHint } from './appInstall';

const HINT_KEY = 'kongleague-push-hint';

function support() {
  return pushSupport({
    publicKey: backendConfig.vapidPublicKey,
    hasPush: hasPush(),
    isIphoneBrowser: Boolean(currentInstallGuide()?.startsWith('iphone')),
    permission: window.Notification?.permission,
  });
}

/** Tab aus einer angetippten Meldung, z. B. /?tab=admin. Nur bekannte, sonst null. */
export function tabFromUrl(search, isAdmin) {
  const tab = new URLSearchParams(search).get('tab');
  return tab === 'matches' || (tab === 'admin' && isAdmin) ? tab : null;
}

export function useNotifications(meId) {
  const [state, setState] = useState(support);
  const [on, setOn] = useState(null); // null: noch nicht bekannt
  const [busy, setBusy] = useState(false);
  const [hintAllowed, setHintAllowed] = useState(() => mayShowHint(readHint(HINT_KEY)));

  const refresh = useCallback(async () => {
    const next = support();
    setState(next);
    if (next !== 'ready') return;
    try {
      setOn(await isPushOn());
    } catch {
      // Keine Verbindung: den bisherigen Stand behalten
    }
  }, []);

  useEffect(() => {
    // Schon jetzt bereitlegen, damit das Einschalten nicht darauf warten muss
    if (support() === 'ready') registerWorker().catch(() => {});
    refresh();
    // Zurück aus den Einstellungen des Handys kann die Erlaubnis geändert sein
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refresh, meId]);

  /** Ein- oder ausschalten. Wirft bei Fehlern. Liefert, ob es danach an ist. */
  const change = async (next) => {
    setBusy(true);
    try {
      const result = next ? await turnPushOn() : (await turnPushOff(), false);
      setOn(result);
      return result;
    } finally {
      setState(support());
      setBusy(false);
    }
  };

  return {
    state,
    on: on === true,
    known: on !== null,
    busy,
    change,
    showHint: state === 'ready' && on === false && hintAllowed && isStandalone(),
    dismissHint: () => {
      dismissHint(HINT_KEY);
      setHintAllowed(false);
    },
  };
}
