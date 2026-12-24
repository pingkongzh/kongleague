// Einladungstext für „Club-Freunde einladen“. Der Club-Code steht absichtlich nie darin.
import { zurichTime } from '../rules/deadlines';
import { FIRST_MONTH } from '../backend/groupPreview';

const APP_URL = 'https://app.pingkong.club';

const dayFormatter = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long' });
const timeFormatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Fertiger Text für WhatsApp, immer mit dem kommenden Monat und seinem Anmeldeschluss.
 * season: laufender Monat oder null vor dem ersten Monat. Ist die Anmeldung schon zu, nennt der Text keinen Monat.
 */
export function inviteText({ registered, season, nextMonth, now = new Date() }) {
  const close = season?.deadlines.rosterFreeze ?? zurichTime(FIRST_MONTH.year, FIRST_MONTH.month, 1);
  const open = now < close;
  // Vor dem ersten Monat ist bis Mitternacht offen: letzter Tag ohne Uhrzeit
  const until = season
    ? `${dayFormatter.format(close)}, ${timeFormatter.format(close)}`
    : dayFormatter.format(new Date(close.getTime() - 1));

  let hello = 'Hoi! Kennst du schon die KONGLeague, die Monatsliga nur für PINGKONG-Mitglieder? 🏓';
  if (registered) {
    const when = open ? `${season ? 'im' : 'ab'} ${nextMonth} ` : '';
    hello = `Hoi! Ich spiele ${when}in der KONGLeague mit, der Monatsliga nur für PINGKONG-Mitglieder 🏓`;
  }
  return [
    `${hello} Du spielst gegen Leute auf deinem Niveau, auch wenn du gerade erst anfängst. Es sind nur wenige Spiele im Monat, und die Termine machst du selber ab. ${registered ? 'Bist du auch dabei?' : 'Wäre das etwas für dich?'}`,
    `${open ? `Anmelden für den ${nextMonth} geht bis ${until}` : 'Anmelden kannst du dich jederzeit'}: ${APP_URL}`,
    'Falls du den Club-Code für die Registrierung nicht weisst, gebe ich ihn dir.',
  ].join('\n\n');
}
