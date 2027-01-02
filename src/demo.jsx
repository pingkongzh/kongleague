// NUR TESTVERSION, vor dem Pull Request wieder entfernen: die App mit erfundenen Leuten, ohne Anmeldung (/demo.html).
import ReactDOM from 'react-dom/client';
import './index.css';
import { MainScreen } from './app/MainScreen';
import { supabase } from './backend/client';
import { backendConfig } from './backend/config';
import { monthDeadlines } from './rules/deadlines';
backendConfig.isDevProject = false;
// Partien für die Player Card ohne Datenbank
supabase.from = () => {
  let rows = matches;
  const query = {
    select: () => query,
    or: (text) => {
      const id = text.split(',')[0].split('.').pop();
      rows = rows.filter((m) => m.player1Id === id || m.player2Id === id);
      return query;
    },
    eq: (column, id) => {
      if (column === 'league_id') rows = rows.filter((m) => m.leagueId === id);
      return query;
    },
    // frühere Monate: Topspin Toni hat gegen Kantenball verloren, Kantenball gegen Milo
    in: () => {
      rows = [{ ...matches[0], player1Id: 'p11', player2Id: 'p10', score1: 3, score2: 1, status: 'entered' }];
      return query;
    },
    not: () => query,
    order: () => query,
    limit: () => query,
    then: (done) =>
      done({
        data: rows.map((m) => ({
          id: m.id,
          season_id: 's1',
          league_id: m.leagueId,
          player1_id: m.player1Id,
          player2_id: m.player2Id,
          score1: m.score1,
          score2: m.score2,
          status: m.status,
          entered_at: m.enteredAt,
        })),
      }),
  };
  return query;
};
const names =
  `Schupfi,Vera,Aufschlag-Ali,Nori|Rückhand-Rolf,Spin Doctor,Yuki,Lobbert|Topspin Toni,Rosa,Kantenball,Milo|Netzkante,Paddy,Block & Roll,Jasmin|Zoe,Konter-Kim,Dario,Schnibbel|Tamara,Flipperli,Lu,Gegenläufer|Sidespin Sue,Kellenheld,Nando,Mira|Pingu,Smash Sam,Ella,Doppelnetz|Beni,Flatterball,Ivo,Noppe|Juna,Tischkante,Reto R.,Pong-Paula,Wanda|Lio,Zelluloid,Anouk`
    .split('|')
    .map((l) => l.split(','));
const levels = ['B13', 'B12', 'B11', 'C10', 'C9', 'C8', 'C7', 'C6', 'D5', 'D2', 'Hobby'];
const bg = ['#c98a5b', '#b8567a', '#5b7fd0', '#8f78c4', '#cfa647', '#6bb39f'],
  skin = ['#f0c39a', '#8a5a3a', '#d99a6c', '#f3d3b5'],
  hair = ['#2a1a12', '#d9a441', '#7a3b1d', '#9a9a9a', '#111'];
const face = (i) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${bg[i % 6]}"/><circle cx="24" cy="18" r="11" fill="${hair[i % 5]}"/><circle cx="24" cy="22" r="8.5" fill="${skin[i % 4]}"/><path d="M8 48c0-20 32-20 32 0z" fill="${['#8a1030', '#22456b', '#1f6b45', '#eee'][(i * 3) % 4]}"/></svg>`,
  );
const players = [],
  leagues = [],
  matches = [];
const ago = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();
let n = 0;
names.forEach((l, t) => {
  const ids = l.map((nickname) => {
    const id = 'p' + n;
    players.push({
      id,
      nickname,
      displayName: nickname,
      // Dario und Schnibbel: gemischte Gruppe, um „Mein Niveau“ auszuprobieren
      sttClass: ['Dario', 'Schnibbel'].includes(nickname) ? 'D5' : levels[t],
      status: 'active',
      role: 'player',
      createdAt: '2026-12-10T10:00:00Z',
      phone: null,
      avatarUrl: n % 3 === 1 ? null : face(n),
    });
    n++;
    return id;
  });
  leagues.push({ id: 'l' + t, name: `Liga ${t + 1}`, tier: t + 1, playerIds: ids });
  let c = 0;
  const cnt = [4, 3, 2, 6, 3, 4, 4, 3, 3, 5, 1][t];
  for (const [a, b] of [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
    [1, 2],
    [4, 0],
    [4, 1],
    [4, 2],
    [4, 3],
  ]) {
    if (!ids[a] || !ids[b]) continue;
    // /demo.html?anfang=1: Monatsanfang, erst in Liga 1 und 2 ist gespielt
    const played = c++ < cnt && (t < 2 || !new URLSearchParams(window.location.search).has('anfang'));
    const up = (a + b + t) % 4 !== 0;
    matches.push({
      id: `m${t}${a}${b}`,
      leagueId: 'l' + t,
      player1Id: ids[a],
      player2Id: ids[b],
      score1: played ? (up ? 3 : 1) : null,
      score2: played ? (up ? (a + t) % 3 : 3) : null,
      status: played ? 'entered' : 'open',
      enteredBy: played ? ids[a] : null,
      enteredAt: played ? ago(3 + matches.length * 2.3) : null,
      correctionUntil: played ? ago(1) : null,
      confirmedAt: played ? ago(1) : null,
    });
  }
});
// Neu angemeldet, diesen Monat in keiner Liga
const inLeagueIds = players.map((p) => p.id);
[
  ['Neuling-Nina', 'C8'],
  ['Frischling', 'Hobby'],
  ['Pausen-Paul', 'D3', 'paused'],
].forEach(([nickname, sttClass, status = 'active'], i) =>
  players.push({
    ...players[0],
    id: `neu${i}`,
    nickname,
    displayName: nickname,
    sttClass,
    status,
    avatarUrl: i ? null : face(50),
  }),
);
// /demo.html?ich=Dario zeigt die App aus der Sicht einer anderen Person
const who = new URLSearchParams(window.location.search).get('ich');
const me = players.find((p) => p.nickname === who) || players.find((p) => p.nickname === 'Konter-Kim');
const season = {
  id: 's1',
  month: '2027-01',
  label: 'Januar 2027',
  status: 'active',
  deadlines: monthDeadlines(2027, 1),
  leagues,
  matches,
  pausedPlayerIds: [],
  // /demo.html?sieg=1: erste Woche eines Monats, mit dem Sieg in Liga 1 im Vormonat
  ...(new URLSearchParams(window.location.search).has('sieg') && {
    lastWinner: { playerId: 'p0', month: '2026-12-01' },
    createdAt: new Date('2027-01-01T00:00:00+01:00'),
  }),
};
const data = {
  me,
  players,
  playersById: Object.fromEntries(players.map((p) => [p.id, p])),
  season,
  activeSeason: season,
  seasons: season.lastWinner ? [season, { id: 's0', month: '2026-12', label: 'Dezember 2026' }] : [season],
  activeLeagues: leagues,
  newMemberIds: new Set(['neu0', 'neu1']),
  activeMemberIds: new Set(inLeagueIds),
  disputedMatches: [],
  error: '',
  selectSeason() {},
  reload() {},
};
// Beim ersten Öffnen 13 neue Resultate statt aller; /demo.html?neu=13 zeigt sie bei jedem Laden, ?neu=0 keine
const wanted = new URLSearchParams(window.location.search).get('neu');
if (wanted || !localStorage.getItem('kongleague_results_seen_v1')) {
  const times = matches
    .filter((m) => m.enteredAt && m.player1Id !== me.id && m.player2Id !== me.id)
    .map((m) => m.enteredAt)
    .sort()
    .reverse();
  localStorage.setItem(
    'kongleague_results_seen_v1',
    wanted === '0' ? ago(0) : (times[Number(wanted) || 13] ?? ago(9999)),
  );
}

// Umschalter oben: ?lupe=schwebend zeigt die Lupe im Tab „Ligen“ statt neben dem Menü, ?admin=1 das Menü der Admins
const params = new URLSearchParams(window.location.search);
const floating = params.get('lupe') === 'schwebend';
const asAdmin = params.get('admin') === '1';
if (asAdmin) me.role = 'admin';
const go = (key, value) => () => {
  if (value) params.set(key, value);
  else params.delete(key);
  window.location.href = `${window.location.pathname}?${params}`;
};
const choice = (on) => `rounded-full px-2.5 py-1 ${on ? 'bg-[#060708] text-[#F4ECC2]' : 'underline'}`;

ReactDOM.createRoot(document.getElementById('root')).render(
  <>
    <p className="bg-[#F4ECC2] px-4 py-1.5 text-center text-xs font-bold text-[#060708]">
      Testseite mit erfundenen Leuten.{' '}
      <button
        type="button"
        className="underline"
        onClick={() => {
          localStorage.removeItem('kongleague_neue_liga');
          localStorage.removeItem('kongleague_results_seen_v1');
          location.hash = 'kong';
          location.reload();
        }}
      >
        Kong nochmals zeigen
      </button>
    </p>
    <div className="flex justify-center gap-1 bg-[#F4ECC2] px-2 pb-1.5 text-xs font-bold text-[#060708]">
      <button type="button" className={choice(!floating)} onClick={go('lupe', '')}>
        A: im Menü
      </button>
      <button type="button" className={choice(floating)} onClick={go('lupe', 'schwebend')}>
        B: schwebend
      </button>
      <button type="button" className={choice(asAdmin)} onClick={go('admin', asAdmin ? '' : '1')}>
        als Admin
      </button>
    </div>
    <MainScreen data={data} searchInMenu={!floating} />
  </>,
);
// Gleich im Tab „Ligen“ starten, ausser für Kong
if (!location.hash)
  setTimeout(
    () => [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('Ligen'))?.click(),
    300,
  );
