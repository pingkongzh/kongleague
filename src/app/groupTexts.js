// Fertige Texte für die WhatsApp-Gruppe der Liga. Der Club-Code steht absichtlich nie darin.
import { FIRST_MONTH } from '../backend/groupPreview';
import { signUpDeadline } from '../backend/monthStart';
import { zurichParts } from '../rules/deadlines';
import { monthName } from './MonthTab';

const APP_URL = 'app.pingkong.club';
const text = (...paragraphs) => paragraphs.join('\n\n');
const isFirst = ({ year, month }) => year === FIRST_MONTH.year && month === FIRST_MONTH.month;

/** Am Tag vor dem ersten Monat: die letzte Chance bis zum Anmeldeschluss um 22:00. */
function beforeFirstMonth(now) {
  const tomorrow = zurichParts(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  if (!isFirst(tomorrow) || tomorrow.day !== 1 || now >= signUpDeadline(null)) return null;
  const month = monthName(`${FIRST_MONTH.year}-${FIRST_MONTH.month}-01`);
  return {
    id: 'start:last',
    label: `Letzte Chance für ${month}`,
    text: text(
      `Letzte Chance für ${month} 🏓`,
      `Morgen startet die KONGLeague. Heute bis 22:00 kannst du dich an- oder abmelden, in der Monatsvorschau:\n${APP_URL}`,
      'Schon dabei? Dann musst du nichts tun.',
    ),
  };
}

/**
 * Welche Nachricht heute passt: { id, label, text } oder null. Die id bleibt gleich, solange dieselbe Nachricht dran
 * ist (auch wenn die Zahl der Tage mitzählt); daran merkt sich das Gerät, was weggeklickt ist.
 * Vom 1. bis 3. der Start, ab 7 Tagen vor Schluss drei Tage lang die Erinnerung, am letzten Tag bis zum
 * Anmeldeschluss die letzte Chance.
 * @param activeSeason  laufender Monat oder null vor dem ersten Monat
 */
export function groupMessage(activeSeason, now = new Date()) {
  if (!activeSeason) return beforeFirstMonth(now);

  const today = zurichParts(now);
  const [year, monthNumber] = activeSeason.month.split('-').map(Number);
  const { resultLock } = activeSeason.deadlines;
  if (today.year !== year || today.month !== monthNumber || now >= resultLock) return null;

  const month = monthName(activeSeason.month);
  const next = monthName(activeSeason.month, 1);
  const lastDay = zurichParts(resultLock).day;
  const left = lastDay - today.day;

  if (today.day <= 3) {
    const started = `${isFirst(today) ? 'Die KONGLeague' : `Der ${month}`} ist gestartet`;
    return {
      id: `${activeSeason.month}:started`,
      label: started,
      text: text(
        `${started} 🏓`,
        `Deine Liga und deine Spiele findest du hier:\n${APP_URL}`,
        'Schreib den anderen am besten gleich, wann es dir passt. Viel Spass!',
      ),
    };
  }
  if (left >= 5 && left <= 7) {
    return {
      id: `${activeSeason.month}:week`,
      label: `Noch ${left} Tage`,
      text: text(
        `Noch ${left} Tage im ${month} 🏓`,
        `Hast du noch offene Spiele? Bis ${lastDay}. ${month}, 22:00 kannst du sie spielen und eintragen:\n${APP_URL}`,
        `Mit allen Pflichtspielen bist du auch im ${next} dabei.`,
      ),
    };
  }
  if (left === 0) {
    return {
      id: `${activeSeason.month}:last`,
      label: `Letzte Chance für ${next}`,
      text: text(
        `Letzte Chance für ${next} 🏓`,
        `Heute bis 22:00 kannst du dich an- oder abmelden, in der Monatsvorschau:\n${APP_URL}`,
        'Schon dabei? Dann musst du nichts tun.',
      ),
    };
  }
  return null;
}
