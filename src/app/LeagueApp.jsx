import { useCallback, useEffect, useState } from 'react';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { supabase } from '../backend/client';
import { RESET_NOTICE, endExpiredSession, logout } from '../backend/auth';
import { useLeagueData } from '../backend/useLeagueData';
import { backendConfig } from '../backend/config';
import { AvatarPicker } from './AvatarPicker';
import { ChangePinForm } from './ChangePinForm';
import { LoadingKong } from './LoadingKong';
import { MainScreen } from './MainScreen';
import { SignInScreen } from './SignInScreen';
import { StartAtTop } from './StartAtTop';
import { UpdateHint } from './UpdateHint';
import { Button, Card, Notice } from './ui';

function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return (
    // Kong steht genau in der Mitte des Bildschirms, der Satz darunter verschiebt ihn nicht
    <div className="fixed inset-0 flex items-center justify-center">
      <div className="relative">
        <LoadingKong />
        {slow && (
          <p className="absolute top-full left-1/2 mt-6 w-72 -translate-x-1/2 text-center text-xs text-[#8E95A2]">
            Das dauert länger als sonst. Hast du Empfang?
          </p>
        )}
      </div>
    </div>
  );
}

/** Ohne Empfang geöffnet: Man bleibt angemeldet, es fehlt nur die Verbindung. */
function NoConnection({ onRetry }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await onRetry();
    setBusy(false);
  };
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="space-y-3">
        <h1 className="text-sm font-black text-[#F4ECC2]">Keine Verbindung</h1>
        <p className="text-sm text-[#E5E7EB]">Sobald du wieder Empfang hast, geht es hier weiter.</p>
        <Button className="w-full" onClick={retry} disabled={busy}>
          {busy ? 'Verbinden …' : 'Nochmal versuchen'}
        </Button>
      </Card>
    </div>
  );
}

const SKIP_KEY = 'kongleague-test-skip-avatar';

function readSkip() {
  try {
    return window.sessionStorage.getItem(SKIP_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Nach einem PIN-Reset durch einen Admin. War das Gerät schon vorher angemeldet,
 * gilt diese Anmeldung nicht mehr: dann direkt zur Anmeldung mit dem temporären PIN.
 */
function NewPinScreen({ userId, onDone }) {
  useEffect(() => {
    supabase.auth.refreshSession().then(({ error }) => {
      if (error) endExpiredSession(RESET_NOTICE);
    });
  }, []);

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-10">
      <Card className="space-y-3">
        <h1 className="text-sm font-black text-[#F4ECC2]">Neuen PIN wählen</h1>
        <p className="text-xs text-[#E5E7EB]">
          Ein Admin hat deinen PIN zurückgesetzt. Bitte wähle jetzt deinen eigenen 6-stelligen PIN.
        </p>
        <ChangePinForm userId={userId} onDone={onDone} submitLabel="PIN speichern und weiter" />
      </Card>
      <button type="button" onClick={logout} className="w-full text-center text-xs text-[#8E95A2] underline">
        Abmelden
      </button>
    </div>
  );
}

function SignedIn({ userId }) {
  const data = useLeagueData(userId);
  // Nur Testversion: Profilbild-Pflicht für diese Sitzung überspringen
  const [skipAvatar, setSkipAvatar] = useState(readSkip);

  if (data.loading) return <Loading />;
  if (!data.me && data.offline) return <NoConnection onRetry={data.reload} />;
  if (!data.me) {
    return (
      <div className="mx-auto max-w-md space-y-3 px-4 py-10">
        <Notice tone="error">
          {data.error || 'Zu diesem Login gibt es kein Profil. Bitte bei einem Club-Admin melden.'}
        </Notice>
        <Button variant="secondary" onClick={logout}>
          Abmelden
        </Button>
      </div>
    );
  }

  if (data.me.mustChangePin) {
    return (
      <StartAtTop key="pin">
        <NewPinScreen userId={userId} onDone={data.reload} />
      </StartAtTop>
    );
  }

  if (!data.me.avatarUrl && !(backendConfig.isDevProject && skipAvatar)) {
    return (
      <StartAtTop key="photo">
        <div className="mx-auto max-w-md space-y-4 px-4 py-10">
          <Card className="space-y-6 text-center">
            <div className="space-y-2 pt-4">
              <h1 className="text-[26px] leading-8 font-black text-[#F4ECC2]">Zeig dich!</h1>
              <p className="text-[15px] leading-normal text-[#E5E7EB]">
                Bitte lade ein Foto hoch, auf dem man dich klar erkennt.
              </p>
            </div>
            <AvatarPicker me={data.me} label="Foto auswählen" large onDone={data.reload} />
            <p className="pb-2 text-[13px] leading-normal text-balance text-[#8E95A2]">
              Nur du, Gesicht gut sichtbar. Kein Logo, Tier oder Gruppenbild.
            </p>
          </Card>
          {backendConfig.isDevProject && (
            <button
              type="button"
              onClick={() => {
                try {
                  window.sessionStorage.setItem(SKIP_KEY, '1');
                } catch {
                  // Ohne Speicher gilt das Überspringen nur bis zum Neuladen
                }
                setSkipAvatar(true);
              }}
              className="w-full rounded-xl border border-dashed border-amber-300/70 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-200"
            >
              🧪 Überspringen (nur Testversion)
            </button>
          )}
        </div>
      </StartAtTop>
    );
  }

  return (
    <StartAtTop key="main">
      <MainScreen data={data} />
    </StartAtTop>
  );
}

/** Neue Version der App mit Login über Telefonnummer und PIN. */
export default function LeagueApp() {
  const [session, setSession] = useState(undefined);
  // Die Anmeldung ist gespeichert, liess sich aber ohne Verbindung nicht verlängern
  const [offline, setOffline] = useState(false);

  const loadSession = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession();
    const noConnection = !data.session && isAuthRetryableFetchError(error);
    setOffline(noConnection);
    // Wer schon drin ist, bleibt auch ohne Verbindung drin
    setSession((current) => (noConnection && current) || data.session);
  }, []);

  useEffect(() => {
    loadSession();
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Den Anfang macht loadSession: Hier hiesse «keine Verbindung» dasselbe wie «nicht angemeldet»
      if (event === 'INITIAL_SESSION') return;
      setOffline(false);
      setSession(next);
    });
    window.addEventListener('online', loadSession);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener('online', loadSession);
    };
  }, [loadSession]);

  // Keine Mindesthöhe von einem Bildschirm: In der App vom iPhone-Startbildschirm zählt dort die Leiste mit der Uhrzeit
  // mit. Die Seite liess sich dadurch um diese Höhe verschieben, und nach dem Anmelden war das Menü abgeschnitten.
  // Der dunkle Hintergrund kommt vom body.
  return (
    <div className="text-[#F3F4F6] antialiased">
      {session === undefined ? (
        <Loading />
      ) : session ? (
        <SignedIn key={session.user.id} userId={session.user.id} />
      ) : offline ? (
        <NoConnection onRetry={loadSession} />
      ) : (
        <SignInScreen />
      )}
      <UpdateHint />
    </div>
  );
}
