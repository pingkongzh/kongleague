// NUR TESTVERSION: erfundene Mitglieder und eine kleine Datenbank im Browser für die Simulation (start.js).
// Die Regeln für Resultate sind vereinfacht nachgebaut, die Einteilung in Ligen ist die echte (src/rules).
import { leagueMonthOf, monthDeadlines, planNextMonth } from '../rules/index.js';

const NAMES =
  'Mika,Robin,Sascha,Kim,Noa,Luca,Andrea,Jona,Toni,Alex,Dani,Chris,Sam,Nico,Jan,Lou,Maxi,Elia,Ben,Spin,Flip,Rico,Juno,Remo,Yuri,Pina,Milo,Tess,Gian,Fynn,Lea,Omar,Zoe,Beni,Rafa,Ines,Kai,Tom,Vera,Leo,Ada,Nils,Ruby,Finn,Mara,Paul,Rita,Joel'.split(
    ',',
  );
const LEVELS = 'C8,D2,C6,B12,D1,C9,Hobby,D4,C10,Hobby,B14,D5,C7,≈ D-Niveau,Hobby'.split(',');
const COLORS = [
  ['#5B7DB1', '#F0C8A0', '#4A2C1D', '#8E2A3A'],
  ['#C98A5A', '#8D5B3C', '#1E1512', '#2F6B4F'],
  ['#6BB09A', '#E8B48C', '#C9A24B', '#F3F4F6'],
  ['#8C6FB8', '#F3D2B3', '#777C85', '#24405E'],
];
const ACTIVE = 45; // die Übrigen sind pausiert
const DAY_MS = 864e5;

/** Gezeichnetes Profilbild zu „sim/<Nummer>“. */
export function drawnAvatar(path) {
  const [back, face, hair, shirt] = COLORS[Number(path.split('/')[1]) % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${back}"/><path d="M12 80c0-18 12-25 28-25s28 7 28 25z" fill="${shirt}"/><rect x="33" y="44" width="14" height="16" rx="6" fill="${face}"/><circle cx="40" cy="30" r="19" fill="${hair}"/><ellipse cx="40" cy="36" rx="14" ry="16" fill="${face}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const fail = (message) => {
  throw new Error(message);
};

export function createWorld(now = () => new Date()) {
  const iso = (ms) => new Date(ms).toISOString();
  const db = {
    profiles: NAMES.map((name, i) => ({
      id: `sim-${i}`,
      nickname: name,
      display_name: name,
      phone: '+41000000000',
      stt_class: i ? LEVELS[(i * 7 + Math.floor(i / 15)) % 15] : 'C8',
      role: i === 0 || i === 8 ? 'admin' : 'player',
      status: i < ACTIVE ? 'active' : 'paused',
      avatar_path: `sim/${(i * 5 + (i >> 2)) % 4}`,
      must_change_pin: false,
      created_at: iso(now() - (4 + (i % 9)) * DAY_MS),
    })),
    seasons: [],
    leagues: [],
    league_members: [],
    matches: [],
  };
  const starts = db.profiles.map((p, i) => ({
    profile_id: p.id,
    last_online_at: iso(now() - (i % 6) * DAY_MS - 36e5),
  }));
  const person = (id) => db.profiles.find((p) => p.id === id);
  const plays = (match, id) => match.player1_id === id || match.player2_id === id;

  function startMonth() {
    if (db.seasons.length) fail('In der Simulation gibt es nur den Januar');
    const { year, month } = leagueMonthOf(now());
    const key = `${year}-${String(month).padStart(2, '0')}-01`;
    const starters = db.profiles.filter((p) => p.status === 'active');
    const plan = planNextMonth({
      leagues: [],
      matches: [],
      newPlayers: starters.map((p) => ({ id: p.id, sttClass: p.stt_class })),
      seed: key,
    });
    const limits = monthDeadlines(year, month);
    db.seasons.push({
      id: 'sim-season',
      month: key,
      status: 'active',
      created_at: iso(now()),
      planning_from: limits.planningFrom.toISOString(),
      roster_freeze_at: limits.rosterFreeze.toISOString(),
      result_lock_at: limits.resultLock.toISOString(),
      rollover_at: limits.rollover.toISOString(),
    });
    plan.leagues.forEach((ids, n) => {
      const league_id = `sim-league-${n + 1}`;
      db.leagues.push({ id: league_id, season_id: 'sim-season', tier: n + 1, name: `Liga ${n + 1}` });
      ids.forEach((profile_id, i) => {
        db.league_members.push({ season_id: 'sim-season', league_id, profile_id });
        ids.slice(i + 1).forEach((other) => {
          db.matches.push({
            id: `sim-match-${db.matches.length}`,
            season_id: 'sim-season',
            league_id,
            player1_id: profile_id,
            player2_id: other,
            ...OPEN,
          });
        });
      });
    });
    return { status: 'done', kind: 'start', leagues: plan.leagues.length, players: starters.length };
  }

  const answerBy = () => iso(Math.min(+now() + DAY_MS, new Date(db.seasons[0].rollover_at)));

  /** Serverfunktionen der Datenbank, me: Kennung der angemeldeten Person. */
  const rpc = {
    league_numbers: () => ({
      people: db.profiles.filter((p) => p.status === 'active').length,
      leagues: db.leagues.length || null,
      month: db.seasons[0]?.month ?? null,
    }),
    member_activity: () => starts,
    submit_result(me, { p_match_id, p_score1, p_score2 }) {
      const m = db.matches.find((x) => x.id === p_match_id);
      const result = { score1: p_score1, score2: p_score2 };
      if (!plays(m, me)) {
        if (person(me).role !== 'admin') fail('Nur die beiden Spieler dieser Partie können das Resultat eintragen');
        return Object.assign(m, OPEN, result, {
          status: 'decided',
          entered_by: me,
          entered_at: iso(now()),
          correction_until: answerBy(),
        });
      }
      if (!['open', 'entered'].includes(m.status) || m.confirmed_at) {
        fail('Dieses Resultat gilt, nur noch ein Admin kann es ändern');
      }
      const same = m.score1 === p_score1 && m.score2 === p_score2;
      if (same) return m.entered_by === me ? m : Object.assign(m, { confirmed_at: iso(now()) });
      const before =
        m.status === 'entered' && m.entered_by !== me ? { previous_score1: m.score1, previous_score2: m.score2 } : {};
      return Object.assign(m, before, result, {
        status: 'entered',
        entered_by: me,
        entered_at: iso(now()),
        correction_until: answerBy(),
      });
    },
    confirm_result: (me, { p_match_id }) =>
      Object.assign(
        db.matches.find((x) => x.id === p_match_id),
        { confirmed_at: iso(now()) },
      ),
    dispute_result: (me, { p_match_id }) =>
      Object.assign(
        db.matches.find((x) => x.id === p_match_id),
        { status: 'disputed', disputed_by: me, disputed_at: iso(now()) },
      ),
    give_forfeit(me, { p_match_id, p_player_id }) {
      const m = db.matches.find((x) => x.id === p_match_id);
      const who = p_player_id || me;
      return Object.assign(m, {
        score1: m.player1_id === who ? 0 : 3,
        score2: m.player2_id === who ? 0 : 3,
        forfeit_by: who,
        status: who === me ? 'entered' : 'decided',
        entered_by: me,
        entered_at: iso(now()),
        correction_until: answerBy(),
      });
    },
    revoke_forfeit: (me, { p_match_id }) =>
      Object.assign(
        db.matches.find((x) => x.id === p_match_id),
        OPEN,
      ),
    reset_result: (me, { p_match_id }) =>
      Object.assign(
        db.matches.find((x) => x.id === p_match_id),
        OPEN,
      ),
    undo_last_rollover() {
      ['seasons', 'leagues', 'league_members', 'matches'].forEach((table) => (db[table].length = 0));
      return {};
    },
  };

  /** Resultate seit dem Monatsbeginn, jedes Mal dieselben. ownGames: so viele Partien hat `me` schon gespielt. */
  function playGames(from, me, ownGames) {
    const span = now() - from;
    let own = 0;
    db.matches.forEach((m, i) => {
      const mine = plays(m, me);
      if (mine ? own++ >= ownGames : (i * 37) % 100 >= 62) return;
      const lost = [0, 1, 2, 1, 0, 2, 2][(i * 5) % 7];
      const firstWins = (i * 13) % 5 < 3;
      const at = from + span * (0.08 + (((i * 53) % 90) / 100) * (mine ? 0.5 : 1));
      Object.assign(m, {
        score1: firstWins ? 3 : lost,
        score2: firstWins ? lost : 3,
        status: 'entered',
        entered_by: m.player1_id === me ? m.player2_id : m.player1_id,
        entered_at: iso(at),
        correction_until: iso(at + DAY_MS),
        confirmed_at: iso(Math.min(at + 36e5, +now())),
      });
    });
  }

  return { db, rpc, startMonth, playGames };
}

const OPEN = {
  score1: null,
  score2: null,
  status: 'open',
  entered_by: null,
  entered_at: null,
  correction_until: null,
  confirmed_at: null,
  forfeit_by: null,
  previous_score1: null,
  previous_score2: null,
  disputed_by: null,
  disputed_at: null,
};

/** Zeilen einer Tabelle, gefiltert wie in der Adresse einer Supabase-Abfrage (nur was die App braucht). */
export function selectRows(db, table, params) {
  const test = (row, column, condition) => {
    const [, op, value] = condition.match(/^(\w+)\.(.*)$/);
    const cell = String(row[column]);
    if (op === 'eq') return cell === value;
    if (op === 'neq') return cell !== value;
    if (op === 'in') return value.slice(1, -1).split(',').includes(cell);
    if (op === 'is') return cell === value;
    if (op === 'not') return !test(row, column, value);
    return true;
  };
  const rows = (db[table] || []).filter((row) =>
    [...params].every(([key, value]) => {
      if (['select', 'order', 'limit', 'columns'].includes(key)) return true;
      if (key !== 'or') return test(row, key, value);
      return value
        .slice(1, -1)
        .split(',')
        .some((part) => test(row, part.slice(0, part.indexOf('.')), part.slice(part.indexOf('.') + 1)));
    }),
  );
  if (table !== 'league_members') return rows;
  return rows.map((row) => {
    const league = db.leagues.find((l) => l.id === row.league_id);
    return { ...row, leagues: { ...league, seasons: db.seasons[0] } };
  });
}
