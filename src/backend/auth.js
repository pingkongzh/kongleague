import { callFunction, supabase } from './client';

export async function login(phone, pin) {
  const { session, mustChangePin } = await callFunction('login', { phone, pin });
  const { error } = await supabase.auth.setSession(session);
  if (error) throw error;
  return { mustChangePin };
}

export async function register({ displayName, phone, sttClass, pin, clubCode }) {
  const { session } = await callFunction('register', { displayName, phone, sttClass, pin, clubCode });
  const { error } = await supabase.auth.setSession(session);
  if (error) throw error;
}

export async function logout() {
  await supabase.auth.signOut();
}

/** Eigenen PIN ändern; hebt die PIN-Pflicht nach einem Reset auf. */
export async function changePin(userId, newPin) {
  if (!/^\d{6}$/.test(newPin)) throw new Error('Der PIN muss genau 6 Ziffern haben');
  const { error } = await supabase.auth.updateUser({ password: newPin });
  if (error) {
    if (/different from the old/i.test(error.message)) {
      throw new Error('Bitte einen anderen PIN als den bisherigen wählen');
    }
    throw error;
  }
  const { error: flagError } = await supabase
    .from('profiles')
    .update({ must_change_pin: false })
    .eq('id', userId);
  if (flagError) throw flagError;
}

/** Admin: temporären PIN für ein Mitglied setzen. */
export async function resetPin(profileId) {
  return callFunction('admin-reset-pin', { profileId });
}

/** NUR TESTVERSION: als anderes Mitglied anmelden, ohne PIN (Serverfunktion „test-login“). */
export async function testSwitchTo(profileId) {
  const { session } = await callFunction('test-login', { profileId });
  const { error } = await supabase.auth.setSession(session);
  if (error) throw error;
}
