// Einladungstext zum Einladen von Club-Mitgliedern. Der Club-Code steht absichtlich nie darin.
import { buildWhatsAppLink } from '../lib/whatsapp';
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
export function inviteText({ season, nextMonth, now = new Date() }) {
  const close = season?.deadlines.rosterFreeze ?? zurichTime(FIRST_MONTH.year, FIRST_MONTH.month, 1);
  const open = now < close;
  // Vor dem ersten Monat ist bis Mitternacht offen: letzter Tag ohne Uhrzeit
  const until = season
    ? `${dayFormatter.format(close)}, ${timeFormatter.format(close)}`
    : dayFormatter.format(new Date(close.getTime() - 1));

  return [
    `Hoi! Spiel doch ${open ? `im ${nextMonth} ` : ''}auch mit in der KONGLeague 🏓`,
    `Alle Infos und Anmeldung${open ? ` bis ${until}` : ''}: ${APP_URL}`,
    'Club-Code vergessen? Frag mich 😉',
  ].join('\n\n');
}

/** Link, der WhatsApp mit dem Einladungstext öffnet, ohne Empfänger. */
export const inviteLink = (month) => buildWhatsAppLink('', inviteText(month));
