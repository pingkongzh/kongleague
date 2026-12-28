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

/** Resultat eintragen, ändern oder als Gegenüber ein anderes eintragen (prüft die Datenbank). */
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

/** Resultat bestätigen. Das gesehene Resultat kommt mit, falls es inzwischen geändert wurde. */
export async function confirmResult(match) {
  return unwrap(
    await supabase.rpc('confirm_result', { p_match_id: match.id, p_score1: match.score1, p_score2: match.score2 }),
  );
}

/** Selbst Forfait geben, oder als Admin für `playerId` eintragen. */
export async function giveForfeit(matchId, playerId = null) {
  return unwrap(await supabase.rpc('give_forfeit', { p_match_id: matchId, p_player_id: playerId }));
}

/** Eigenes Forfait zurücknehmen, die Partie ist dann wieder offen. */
export async function revokeForfeit(matchId) {
  return unwrap(await supabase.rpc('revoke_forfeit', { p_match_id: matchId }));
}

/** Nicht einig: Ein Admin entscheidet (nur das Gegenüber, innerhalb der Antwortfrist). */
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
