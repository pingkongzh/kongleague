// Einladungstext für „Wer fehlt noch?“. Der Club-Code steht absichtlich nie darin.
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

  let hello = 'Hoi! Kennst du schon die KONGLeague? Ich glaube, das wäre etwas für dich 🏓';
  if (registered) {
    const when = open ? `${season ? 'im' : 'ab'} ${nextMonth} ` : '';
    hello = `Hoi! Ich bin ${when}in der KONGLeague dabei und fände es cool, wenn du auch mitmachst 🏓`;
  }
  return [
    hello,
    'Das ist unsere Monatsliga, nur für PINGKONG-Mitglieder: ein paar Spiele im Monat gegen Leute auf deinem Niveau, und wann ihr spielt, macht ihr selber ab. Passt auch, wenn du gerade erst anfängst.',
    `${open ? `Anmelden für ${nextMonth} kannst du dich bis ${until}` : 'Anmelden kannst du dich jederzeit'}: ${APP_URL}`,
    'Hast du Interesse? Frag mich nach dem Club-Code für die Registrierung, falls du ihn nicht weisst 😉',
  ].join('\n\n');
}
