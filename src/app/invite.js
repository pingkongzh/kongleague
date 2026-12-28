// Einladungstext zum Einladen von Club-Mitgliedern. Der Club-Code steht absichtlich nie darin.
import { buildWhatsAppLink } from '../lib/whatsapp';
import { signUpDeadline } from '../backend/monthStart';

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
  const close = signUpDeadline(season);
  const open = now < close;
  const until = `${dayFormatter.format(close)}, ${timeFormatter.format(close)}`;

  return [
    `Hoi! Spiel doch ${open ? `im ${nextMonth} ` : ''}auch mit in der KONGLeague 🏓`,
    `Alle Infos und Anmeldung${open ? ` bis ${until}` : ''}: ${APP_URL}`,
    'Club-Code vergessen? Frag mich 😉',
  ].join('\n\n');
}

/** Link, der WhatsApp mit dem Einladungstext öffnet, ohne Empfänger. */
export const inviteLink = (month) => buildWhatsAppLink('', inviteText(month));
