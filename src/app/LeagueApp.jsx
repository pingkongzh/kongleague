import { useEffect, useState } from 'react';
import { supabase } from '../backend/client';
import { logout } from '../backend/auth';
import { useLeagueData } from '../backend/useLeagueData';
import { ChangePinForm } from './ChangePinForm';
import { MainScreen } from './MainScreen';
import { SignInScreen } from './SignInScreen';
import { Button, Card, Notice } from './ui';

function Loading() {
  return <div className="py-20 text-center text-sm text-[#8E95A2]">Lädt …</div>;
}

function SignedIn({ userId }) {
  const data = useLeagueData(userId);

  if (data.loading) return <Loading />;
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
      <div className="mx-auto max-w-md space-y-4 px-4 py-10">
        <Card className="space-y-3">
          <h1 className="text-sm font-black text-[#F4ECC2]">Neuen PIN wählen</h1>
          <p className="text-xs text-[#E5E7EB]">
            Du hast dich mit einem temporären PIN angemeldet. Bitte wähle jetzt deinen eigenen 6-stelligen PIN.
          </p>
          <ChangePinForm userId={userId} onDone={data.reload} submitLabel="PIN speichern und weiter" />
        </Card>
      </div>
    );
  }

  return <MainScreen data={data} />;
}

/** Neue Version der App mit Login über Telefonnummer und PIN. */
export default function LeagueApp() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-[#060708] text-[#F3F4F6] antialiased">
      {session === undefined ? (
        <Loading />
      ) : session ? (
        <SignedIn key={session.user.id} userId={session.user.id} />
      ) : (
        <SignInScreen />
      )}
    </div>
  );
}
