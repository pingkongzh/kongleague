// NUR TESTVERSION: «?simulation=1-januar» zeigt die App, wie sie am 1. Januar 2027 um 09:00 aussieht, «20-januar» mitten
// im laufenden Monat, beides mit erfundenen Leuten. Uhr, Speicher und Datenbank sind nur in diesem Fenster ersetzt: Nichts geht an die Testdatenbank, und die
// Anmeldung der Testversion bleibt, wie sie ist. Neu laden beginnt von vorne.
import { backendConfig } from '../backend/config';
import { createWorld, drawnAvatar, selectRows } from './world';

const MONTH_START = Date.parse('2027-01-01T09:00:00+01:00');
const DAYS = {
  '1-januar': { label: '1. Januar', start: MONTH_START },
  '20-januar': { label: '20. Januar', start: Date.parse('2027-01-20T09:00:00+01:00'), running: true },
};
const DAY = new URLSearchParams(window.location.search).get('simulation');
const { start: START, running } = DAYS[DAY] || DAYS['1-januar'];
const ME = 'sim-0';

function moveClock() {
  const RealDate = Date;
  const offset = START - RealDate.now();
  const now = () => RealDate.now() + offset;
  window.Date = new Proxy(RealDate, {
    construct: (target, args) => (args.length ? new target(...args) : new target(now())),
    get: (target, key) => (key === 'now' ? now : Reflect.get(target, key)),
  });
}

/** Eigener Speicher statt dem des Browsers, damit die echte Anmeldung unberührt bleibt. */
function replaceStorage() {
  const stores = new Map();
  const storeOf = (storage) => stores.get(storage) || stores.set(storage, new Map()).get(storage);
  Object.assign(Storage.prototype, {
    getItem(key) {
      return storeOf(this).get(String(key)) ?? null;
    },
    setItem(key, value) {
      storeOf(this).set(String(key), String(value));
    },
    removeItem(key) {
      storeOf(this).delete(String(key));
    },
  });
  window.BroadcastChannel = undefined; // sonst erfahren andere Fenster der App von der Anmeldung hier
  delete window.PushManager; // Abmelden würde sonst die echten Benachrichtigungen ausschalten
}

const encode = (value) => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

function sessionFor(id) {
  const user = { id, aud: 'authenticated', role: 'authenticated', email: 'simulation@example.invalid' };
  const expires_at = Math.floor(START / 1000) + 30 * 86400;
  const access_token = [encode({ alg: 'HS256', typ: 'JWT' }), encode({ sub: id, exp: expires_at }), 'AAAA'].join('.');
  return { access_token, refresh_token: id, token_type: 'bearer', expires_in: 30 * 86400, expires_at, user };
}

function userOf(headers) {
  try {
    return JSON.parse(atob(headers.get('Authorization').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub;
  } catch {
    return ME;
  }
}

function replaceServer() {
  let monthCreated = !running;
  const world = createWorld(() => new Date(monthCreated ? Date.now() : MONTH_START));
  if (running) {
    world.startMonth();
    monthCreated = true;
    world.playGames(MONTH_START, ME, 1);
  }
  const uploads = new Map();
  const realFetch = window.fetch.bind(window);

  const functions = {
    'test-login': ({ profileId }) => ({ session: sessionFor(profileId) }),
    login: () => ({ session: sessionFor(ME), mustChangePin: false }),
    rollover: () => world.startMonth(),
  };

  const answer = async (request, url) => {
    const [area, , ...rest] = url.pathname.slice(1).split('/');
    const name = rest.at(-1);
    const me = userOf(request.headers);
    if (area === 'auth') return name === 'user' ? sessionFor(me).user : sessionFor(me);
    if (area === 'storage') {
      if (request.method === 'POST') {
        const file = [...(await request.formData()).values()].find((value) => value instanceof Blob);
        if (file) uploads.set(rest.slice(-2).join('/'), URL.createObjectURL(file));
      }
      return { Key: name, Id: name };
    }
    const body = ['POST', 'PATCH'].includes(request.method) ? await request.json().catch(() => ({})) : {};
    if (area === 'functions') {
      const run = functions[url.pathname.split('/').pop()];
      if (!run) throw new Error('Das geht in der Simulation nicht');
      return run(body);
    }
    if (rest[0] === 'rpc') return world.rpc[name] ? world.rpc[name](me, body) : null;
    const rows = selectRows(world.db, name, url.searchParams);
    if (request.method === 'PATCH') rows.forEach((row) => Object.assign(row, body));
    if (!(request.headers.get('Accept') || '').includes('vnd.pgrst.object')) return rows;
    return rows[0] ?? null;
  };

  const opened = new Promise((resolve) => setTimeout(resolve, 3000));
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, window.location.href);
    if (url.origin !== backendConfig.url) return realFetch(input, init);
    // Beim Öffnen kurz warten, damit man das Ladefenster sieht
    await opened;
    try {
      return Response.json(await answer(new Request(input, init), url));
    } catch (error) {
      return Response.json({ error: error.message, message: error.message }, { status: 400 });
    }
  };

  // Profilbilder: gezeichnet oder das eben hochgeladene
  const shown = (value) => {
    const path = String(value).split('/public/avatars/')[1];
    return (path && (path.startsWith('sim/') ? drawnAvatar(path) : uploads.get(path))) || value;
  };
  const { setAttribute } = Element.prototype;
  HTMLImageElement.prototype.setAttribute = function set(name, value) {
    return setAttribute.call(this, name, name === 'src' ? shown(value) : value);
  };
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    ...src,
    set(value) {
      src.set.call(this, shown(value));
    },
  });
}

function showBar() {
  const bar = document.createElement('div');
  bar.style.cssText =
    'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 16px;background:#181A1E;' +
    'border-bottom:1px solid #2B2F37;color:#F4ECC2;font:700 12px/16px system-ui,sans-serif';
  const text = document.createElement('span');
  text.textContent = 'Simulation, alles erfunden';
  const days = document.createElement('span');
  days.style.cssText = 'display:flex;gap:6px;flex-shrink:0';
  // Ein Tipp auf den gezeigten Tag beginnt ihn von vorne
  Object.entries(DAYS).forEach(([key, { label, start }]) => {
    const link = document.createElement('a');
    link.href = `/?simulation=${key}`;
    link.textContent = label;
    const shown = start === START;
    link.style.cssText = `padding:4px 8px;border:1px solid #2B2F37;border-radius:8px;${shown ? 'background:#2B2F37' : 'color:#8E95A2'}`;
    days.append(link);
  });
  bar.append(text, days);
  document.body.prepend(bar);
}

export function startSimulation() {
  moveClock();
  replaceStorage();
  replaceServer();
  window.localStorage.setItem('kongleague-auth', JSON.stringify(sessionFor(ME)));
  if (running) window.localStorage.setItem('kongleague_results_seen_v1', new Date(START - 2 * 864e5).toISOString());
  showBar();
}
