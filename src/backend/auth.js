import { callFunction, supabase } from './client';
import { errorText } from './errors';
import { forgetPushDevice } from './push';

export async function login(phone, pin) {
  const { session, mustChangePin } = await callFunction('login', { phone, pin });
  const { error } = await supabase.auth.setSession(session);
  if (error) throw new Error(errorText(error));
  return { mustChangePin };
}

/**
 * Prüft nur den Club-Code, legt nichts an: `register` prüft ihn als Erstes und meldet danach den fehlenden Namen.
 */
export async function checkClubCode(clubCode) {
  try {
    await callFunction('register', { clubCode });
  } catch (error) {
    if (error.field !== 'displayName') throw error;
  }
}

export async function register({ displayName, phone, sttClass, pin, clubCode }) {
  const { session } = await callFunction('register', { displayName, phone, sttClass, pin, clubCode });
  const { error } = await supabase.auth.setSession(session);
  if (error) throw new Error(errorText(error));
}

/** Nur dieses Gerät abmelden. Ohne «local» beendet Supabase die Anmeldung auf allen Geräten der Person. */
export async function logout() {
  await forgetPushDevice();
  await supabase.auth.signOut({ scope: 'local' });
}

const NOTICE_KEY = 'kongleague-login-notice';

/** Fehler, die heissen: Die Anmeldung auf diesem Gerät gilt nicht mehr (z. B. nach einem PIN-Reset). */
export function isSessionError(error) {
  return /session missing|refresh token|session not found|session_not_found|invalid jwt/i.test(error?.message || '');
}

/**
 * Abgelaufene Anmeldung beenden und auf der Anmeldeseite einen Hinweis zeigen.
 * Nur lokal abmelden: Auf dem Server gibt es die Sitzung schon nicht mehr.
 */
export async function endExpiredSession(notice) {
  try {
    window.sessionStorage.setItem(NOTICE_KEY, notice);
  } catch {
    // ohne Speicher erscheint nur die Anmeldeseite ohne Hinweis
  }
  await forgetPushDevice();
  await supabase.auth.signOut({ scope: 'local' });
}

/** Hinweis für die Anmeldeseite einmal abholen. */
export function takeLoginNotice() {
  try {
    const notice = window.sessionStorage.getItem(NOTICE_KEY);
    window.sessionStorage.removeItem(NOTICE_KEY);
    return notice || '';
  } catch {
    return '';
  }
}

export const RESET_NOTICE =
  'Ein Admin hat deinen PIN zurückgesetzt. Bitte melde dich mit deiner Nummer und dem temporären PIN an, den du bekommen hast.';

/** Eigenen PIN ändern; hebt die PIN-Pflicht nach einem Reset auf. */
export async function changePin(userId, newPin) {
  if (!/^\d{6}$/.test(newPin)) throw new Error('Der PIN muss genau 6 Ziffern haben');
  const { error } = await supabase.auth.updateUser({ password: newPin });
  if (error) {
    if (isSessionError(error)) {
      await endExpiredSession(RESET_NOTICE);
      throw new Error(RESET_NOTICE);
    }
    if (/different from the old/i.test(error.message)) {
      throw new Error('Bitte einen anderen PIN als den bisherigen wählen');
    }
    throw new Error(errorText(error));
  }
  const { error: flagError } = await supabase.from('profiles').update({ must_change_pin: false }).eq('id', userId);
  if (flagError) throw new Error(errorText(flagError));
}

/** Admin: temporären PIN für ein Mitglied setzen. */
export async function resetPin(profileId) {
  return callFunction('admin-reset-pin', { profileId });
}

/** NUR TESTVERSION: als anderes Mitglied anmelden, ohne PIN (Serverfunktion „test-login“). */
export async function testSwitchTo(profileId) {
  const { session } = await callFunction('test-login', { profileId });
  const { error } = await supabase.auth.setSession(session);
  if (error) throw new Error(errorText(error));
}
