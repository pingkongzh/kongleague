// Monatswechsel. Berechnet mit den Ligaregeln aus src/rules (dieselben, die die
// App und die Tests verwenden) den Plan für den Folgemonat und speichert ihn mit
// apply_month_rollover in einem einzigen Datenbank-Schritt.
//
// Auslöser:
// - stündlicher Job der Datenbank (Authorization: Bearer ROLLOVER_SECRET):
//   wechselt nur, wenn der Monat vorbei ist (1. des Folgemonats, 00:00 Schweizer Zeit)
// - Admin aus der App: Startmonat anlegen, oder Monat abschliessen, wenn er vorbei
//   ist. Mit { force: true } auch vorher – nur wo ALLOW_EARLY_ROLLOVER=true gesetzt
//   ist (Entwicklungsprojekt zum Testen).
import { adminClient, env, error, json, readJson, safeEqual, serve } from '../_shared/common.ts';
// @ts-ignore: reines JavaScript aus der App
import { planNextMonth } from '../rules/rollover.js';
// @ts-ignore: reines JavaScript aus der App
import { leagueMonthOf, monthDeadlines } from '../rules/deadlines.js';

type Caller = { kind: 'cron' } | { kind: 'admin'; id: string };

async function identify(req: Request): Promise<Caller | null> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const secret = Deno.env.get('ROLLOVER_SECRET');
  if (secret && safeEqual(token, secret)) return { kind: 'cron' };

  const admin = adminClient();
  const { data } = await admin.auth.getUser(token);
  if (!data?.user) return null;
  const { data: profile } = await admin.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  return profile?.role === 'admin' ? { kind: 'admin', id: data.user.id } : null;
}

const monthString = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}-01`;

function nextMonthOf(month: string) {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? { year: y + 1, month: 1 } : { year: y, month: m + 1 };
}

function unwrap<T>({ data, error: e }: { data: T; error: unknown }): T {
  if (e) throw e;
  return data;
}

serve(async (req) => {
  const caller = await identify(req);
  if (!caller) return error('Nur für Admins', 403);

  const body = await readJson(req);
  const earlyAllowed = Deno.env.get('ALLOW_EARLY_ROLLOVER') === 'true';
  const force = caller.kind === 'admin' && body.force === true;
  if (force && !earlyAllowed) {
    return error('Ein Monat kann hier erst nach seinem Ende abgeschlossen werden', 400);
  }

  const admin = adminClient();
  const now = new Date();

  const profiles = unwrap(await admin.from('profiles').select('id, stt_class, status'));
  const active = unwrap(await admin.from('seasons').select('*').eq('status', 'active').maybeSingle());

  // ------------------------------------------------------------------
  // Startmonat: alle aktiven Mitglieder nach Klassierung verteilen
  // ------------------------------------------------------------------
  if (!active) {
    if (caller.kind === 'cron') return json({ status: 'idle', reason: 'Noch kein Monat gestartet' });
    const starters = profiles.filter((p) => p.status === 'active');
    if (starters.length < 3) return error('Für den Start braucht es mindestens 3 aktive Mitglieder', 400);
    const { year, month } = leagueMonthOf(now);
    const nextMonth = monthString(year, month);
    const plan = planNextMonth({
      leagues: [],
      matches: [],
      newPlayers: starters.map((p) => ({ id: p.id, sttClass: p.stt_class })),
      seed: nextMonth,
    });
    const result = unwrap(
      await admin.rpc('apply_month_rollover', {
        p_plan: { from_season_id: null, next_month: nextMonth, leagues: plan.leagues },
      })
    );
    return json({ ...result, kind: 'start' });
  }

  // ------------------------------------------------------------------
  // Monatswechsel
  // ------------------------------------------------------------------
  const [year, month] = active.month.split('-').map(Number);
  const rolloverAt: Date = monthDeadlines(year, month).rollover;
  if (now < rolloverAt && !force) {
    return json({ status: 'not_due', dueAt: rolloverAt.toISOString() });
  }

  const version = unwrap(await admin.rpc('season_results_version', { p_season_id: active.id }));
  const leagues = unwrap(
    await admin.from('leagues').select('id, tier').eq('season_id', active.id).order('tier')
  );
  const members = unwrap(
    await admin.from('league_members').select('league_id, profile_id').eq('season_id', active.id)
  );
  const matches = unwrap(
    await admin.from('matches').select('player1_id, player2_id, score1, score2, forfeit_by').eq('season_id', active.id)
  );

  const statusById = new Map(profiles.map((p) => [p.id, p.status]));
  const inSeason = new Set(members.map((m) => m.profile_id));

  // Rückkehrer: Liga (Stufe), in der sie zuletzt gespielt haben (#8)
  const returnerIds = profiles
    .filter((p) => p.status === 'active' && !inSeason.has(p.id))
    .map((p) => p.id);
  const lastTierById = new Map<string, number>();
  if (returnerIds.length > 0) {
    const history = unwrap(
      await admin
        .from('league_members')
        .select('profile_id, leagues(tier, seasons(month))')
        .in('profile_id', returnerIds)
    ) as { profile_id: string; leagues: { tier: number; seasons: { month: string } } }[];
    const latest = new Map<string, string>();
    history.forEach((h) => {
      const month = h.leagues?.seasons?.month || '';
      if (month > (latest.get(h.profile_id) || '')) {
        latest.set(h.profile_id, month);
        lastTierById.set(h.profile_id, h.leagues.tier);
      }
    });
  }

  const plan = planNextMonth({
    leagues: leagues.map((l) => ({
      id: l.id,
      playerIds: members.filter((m) => m.league_id === l.id).map((m) => m.profile_id),
    })),
    matches: matches.map((m) => ({
      player1Id: m.player1_id,
      player2Id: m.player2_id,
      score1: m.score1,
      score2: m.score2,
      forfeitBy: m.forfeit_by,
    })),
    // Abgemeldet (pausiert), gesperrt oder ausgeschlossen: im Folgemonat nicht dabei
    pausedIds: members
      .map((m) => m.profile_id)
      .filter((id) => ['paused', 'blocked', 'excluded'].includes(statusById.get(id))),
    // Neu registriert oder nach einer Pause/Sperre wieder angemeldet (Rückkehrer mit letzter Liga)
    newPlayers: profiles
      .filter((p) => p.status === 'active' && !inSeason.has(p.id))
      .map((p) => ({ id: p.id, sttClass: p.stt_class, lastTier: lastTierById.get(p.id) })),
    seed: active.id,
  });

  const next = nextMonthOf(active.month);
  const result = unwrap(
    await admin.rpc('apply_month_rollover', {
      p_plan: {
        from_season_id: active.id,
        expected_version: version,
        next_month: monthString(next.year, next.month),
        final_ranks: plan.standings.flatMap((rows: { playerId: string; rank: number }[], i: number) =>
          rows.map((r) => ({ profile_id: r.playerId, league_id: leagues[i].id, rank: r.rank }))
        ),
        auto_paused: plan.autoPaused,
        leagues: plan.leagues,
      },
    })
  );

  return json({
    ...result,
    kind: 'rollover',
    early: now < rolloverAt,
    promoted: plan.promoted.length,
    relegated: plan.relegated.length,
    autoPaused: plan.autoPaused.length,
  });
});
