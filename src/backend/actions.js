import { callFunction, supabase } from './client';
import { errorText } from './errors';

function unwrap({ data, error }) {
  if (error) {
    if (error.code === '23505' && /nickname/.test(error.message)) {
      throw new Error('Dieser Nickname ist bereits vergeben');
    }
    throw new Error(errorText(error));
  }
  return data;
}

/** Resultat eintragen oder innerhalb der Korrekturfrist korrigieren (prüft die Datenbank). */
export async function submitResult(matchId, score1, score2) {
  return unwrap(await supabase.rpc('submit_result', { p_match_id: matchId, p_score1: score1, p_score2: score2 }));
}

/** Teilnahme am Folgemonat: 'active' (anmelden, auch nach einer Sperre) oder 'paused' (abmelden). */
export async function setParticipation(userId, status) {
  return unwrap(await supabase.from('profiles').update({ status }).eq('id', userId).select().single());
}

/** Eigenen Nickname ändern. Level und Nummer ändert nur ein Admin (prüft die Datenbank). */
export async function updateOwnProfile(userId, { displayName }) {
  return unwrap(
    await supabase.from('profiles').update({ display_name: displayName }).eq('id', userId).select().single(),
  );
}

/** Admin: beliebige Profilfelder ändern (Rolle, Telefonnummer, Status, Name, Klassierung). */
export async function adminUpdateProfile(profileId, fields) {
  return unwrap(await supabase.from('profiles').update(fields).eq('id', profileId).select().single());
}

/** Resultat anfechten (nur der Gegner, innerhalb der Korrekturfrist). */
export async function disputeResult(matchId) {
  return unwrap(await supabase.rpc('dispute_result', { p_match_id: matchId }));
}

/** Admin: Resultat zurücksetzen. */
export async function resetResult(matchId) {
  return unwrap(await supabase.rpc('reset_result', { p_match_id: matchId }));
}

/**
 * Admin: Startmonat anlegen oder den laufenden Monat abschliessen. Läuft auf dem
 * Server (Funktion „rollover“) mit den Ligaregeln, in einem Datenbank-Schritt.
 * Mit force vor Monatsende – nur im Entwicklungsprojekt erlaubt.
 */
export async function triggerRollover({ force = false } = {}) {
  return callFunction('rollover', { force });
}

/**
 * Admin: letzten Monatswechsel rückgängig machen. Löscht den laufenden Monat mit
 * allen dort eingetragenen Resultaten und öffnet den vorherigen wieder.
 */
export async function undoLastRollover() {
  return unwrap(await supabase.rpc('undo_last_rollover'));
}

/**
 * Admin: Spieler dauerhaft ausschliessen (exclude = true) oder den Ausschluss aufheben.
 * Läuft auf dem Server (Funktion „admin-exclude“), weil dabei auch das Login gesperrt
 * bzw. wieder freigegeben wird. Nach dem Aufheben ist der Spieler pausiert.
 */
export async function setExcluded(profileId, exclude) {
  return callFunction('admin-exclude', { profileId, exclude });
}
