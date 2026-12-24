// Einladungstext für „Leute einladen“. Der Club-Code steht nie im App-Code (Repo und App sind öffentlich): Wer ihn
// mitschicken will, tippt ihn einmal ein, und er bleibt nur im Speicher dieses Browsers.
import { zurichTime } from '../rules/deadlines';
import { FIRST_MONTH } from '../backend/groupPreview';

const APP_URL = 'https://app.pingkong.club';

const CODE_KEY = 'kongleague-invite-code';

export function loadInviteCode() {
  try {
    return window.localStorage.getItem(CODE_KEY) || '';
  } catch {
    return '';
  }
}

/** Leerer Code löscht den gespeicherten. */
export function saveInviteCode(code) {
  try {
    if (code) window.localStorage.setItem(CODE_KEY, code);
    else window.localStorage.removeItem(CODE_KEY);
  } catch {
    // ohne Speicher gilt der Code nur, bis die App geschlossen wird
  }
}

const dayFormatter = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long' });
const timeFormatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Fertiger Text für WhatsApp, immer mit dem kommenden Monat und seinem Anmeldeschluss.
 * clubCode: selbst eingetippt; fehlt er, verweist der Text aufs Nachfragen.
 * season: laufender Monat oder null vor dem ersten Monat. Ist die Anmeldung schon zu, nennt der Text keinen Monat.
 */
export function inviteText({ registered, season, nextMonth, clubCode, now = new Date() }) {
  const close = season?.deadlines.rosterFreeze ?? zurichTime(FIRST_MONTH.year, FIRST_MONTH.month, 1);
  const open = now < close;
  // Vor dem ersten Monat ist bis Mitternacht offen: letzter Tag ohne Uhrzeit
  const until = season
    ? `${dayFormatter.format(close)}, ${timeFormatter.format(close)}`
    : dayFormatter.format(new Date(close.getTime() - 1));

  let hello = 'Hoi! Kennst du schon die KONGLeague, die Monatsliga vom PINGKONG? 🏓';
  if (registered) {
    const when = open ? `${season ? 'im' : 'ab'} ${nextMonth} ` : '';
    hello = `Hoi! Ich spiele ${when}in der KONGLeague mit 🏓`;
  }
  return [
    `${hello} Du spielst gegen Leute auf deinem Niveau, auch wenn du gerade erst anfängst. Es sind nur wenige Pflichtspiele im Monat, und die Termine machst du selber ab. ${registered ? 'Bist du auch dabei?' : 'Wäre das etwas für dich?'}`,
    `${open ? `Anmelden für den ${nextMonth} geht bis ${until}` : 'Anmelden kannst du dich jederzeit'}: ${APP_URL}`,
    clubCode ? `Club-Code: ${clubCode}` : 'Den Club-Code hast du als Mitglied schon, sonst frag mich kurz.',
  ].join('\n\n');
}
