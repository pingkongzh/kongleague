import { planNextMonth } from '../rules/rollover';
import { leagueMonthOf } from '../rules/deadlines';
import { supabase } from './client';

function unwrap({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

/** Resultat eintragen oder innerhalb der Korrekturfrist korrigieren (prüft die Datenbank). */
export async function submitResult(matchId, score1, score2) {
  return unwrap(
    await supabase.rpc('submit_result', { p_match_id: matchId, p_score1: score1, p_score2: score2 })
  );
}

/** Teilnahme am Folgemonat: 'active' oder 'paused'. */
export async function setParticipation(userId, status) {
  return unwrap(await supabase.from('profiles').update({ status }).eq('id', userId).select().single());
}

export async function updateOwnProfile(userId, { displayName, sttClass }) {
  return unwrap(
    await supabase
      .from('profiles')
      .update({ display_name: displayName, stt_class: sttClass })
      .eq('id', userId)
      .select()
      .single()
  );
}

/** Admin: beliebige Profilfelder ändern (Rolle, Telefonnummer, Status, Name, Klassierung). */
export async function adminUpdateProfile(profileId, fields) {
  return unwrap(await supabase.from('profiles').update(fields).eq('id', profileId).select().single());
}

/**
 * Admin: Startmonat anlegen, solange noch kein Monat läuft. Alle aktiven
 * Mitglieder werden nach Klassierung von oben nach unten in Ligen verteilt.
 *
 * Übergangslösung bis Phase 5: Danach legt der Monatswechsel auf dem Server
 * die Monate an, in einem Schritt (Transaktion). Hier laufen die Schritte
 * nacheinander; bricht einer ab, räumt die Funktion den Monat wieder weg.
 */
export async function startFirstMonth(players, now = new Date()) {
  const active = players.filter((p) => p.status === 'active');
  if (active.length < 3) throw new Error('Für den Start braucht es mindestens 3 aktive Mitglieder');

  const { year, month } = leagueMonthOf(now);
  const monthDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const plan = planNextMonth({
    leagues: [],
    matches: [],
    newPlayers: active.map((p) => ({ id: p.id, sttClass: p.sttClass })),
    seed: monthDate,
  });

  const season = unwrap(
    await supabase.from('seasons').insert({ month: monthDate }).select().single()
  );
  try {
    const leagues = unwrap(
      await supabase
        .from('leagues')
        .insert(plan.leagues.map((_, i) => ({ season_id: season.id, tier: i + 1, name: `Liga ${i + 1}` })))
        .select()
    ).sort((a, b) => a.tier - b.tier);

    unwrap(
      await supabase.from('league_members').insert(
        plan.leagues.flatMap((ids, i) =>
          ids.map((profileId) => ({ season_id: season.id, league_id: leagues[i].id, profile_id: profileId }))
        )
      )
    );

    const matches = [];
    plan.leagues.forEach((ids, i) => {
      for (let a = 0; a < ids.length; a += 1) {
        for (let b = a + 1; b < ids.length; b += 1) {
          matches.push({
            season_id: season.id,
            league_id: leagues[i].id,
            player1_id: ids[a],
            player2_id: ids[b],
          });
        }
      }
    });
    unwrap(await supabase.from('matches').insert(matches));
    return { season, leagueCount: leagues.length, playerCount: active.length };
  } catch (error) {
    await supabase.from('seasons').delete().eq('id', season.id);
    throw error;
  }
}
