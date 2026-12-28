import { createClient } from '@supabase/supabase-js';
import { backendConfig } from './config';
import { errorText } from './errors';

// Die Sitzung bleibt im Browser gespeichert und wird automatisch verlängert,
// man muss sich also selten neu anmelden.
export const supabase = backendConfig
  ? createClient(backendConfig.url, backendConfig.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'kongleague-auth' },
    })
  : null;

/** Ruft eine Serverfunktion auf. Wirft einen Fehler mit der Meldung des Servers. */
export async function callFunction(name, body) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`${backendConfig.url}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: backendConfig.publishableKey,
      ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
    },
    body: JSON.stringify(body),
  }).catch((error) => {
    throw new Error(errorText(error));
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(payload.error || 'Der Server ist gerade nicht erreichbar');
    error.status = res.status;
    error.field = payload.field;
    error.attemptsLeft = payload.attemptsLeft;
    throw error;
  }
  return payload;
}

/** Fehlermeldung der Datenbank lesbar machen. */
export function dbErrorMessage(error) {
  if (!error) return '';
  return error.message || 'Unbekannter Fehler';
}
